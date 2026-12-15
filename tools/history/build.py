"""Generate a private, offline snapshot of local Claude Code and Codex logs."""
import json
import os
import subprocess
import tempfile
from collections import Counter
from datetime import datetime
from pathlib import Path

HOME = Path.home()
stats = Counter()


def records(path):
    proc = None
    if path.suffix == '.zst':
        proc = subprocess.Popen(['zstd', '-dc', str(path)], stdout=subprocess.PIPE)
    with proc.stdout if proc else path.open('rb') as stream:
        for line in stream:
            # Skip large tool outputs before parsing them.
            if b'"function_call_output"' in line[:200] or b'"api-request-blob"' in line[:100]:
                continue
            try:
                yield json.loads(line)
            except ValueError:
                stats['invalid lines'] += 1
    if proc and proc.wait():
        stats['partial archives'] += 1


def local(value):
    dt = datetime.fromisoformat(value) if isinstance(value, str) else datetime.fromtimestamp(value)
    return dt.astimezone().strftime('%Y-%m-%d %H:%M')


def body(content):
    if isinstance(content, str):
        return content.strip()
    return '\n'.join(x['text'] for x in content or [] if x.get('type') in
                     ('input_text', 'output_text', 'text')).strip()


def codex(path):
    messages, usage, legacy = [], [], []
    previous = 0
    session = None
    for row in records(path):
        kind, p = row['type'], row.get('payload') or {}
        date = local(row['timestamp'])
        if kind == 'session_meta':
            session = p['id']
            project = Path(p.get('cwd') or '').name
            agent = isinstance(p.get('source'), dict) and 'subagent' in p['source']
            start = date if agent or p.get('forked_from_id') else ''
        elif not session or date < start:
            continue
        elif kind == 'response_item' and p.get('type') == 'message' and not agent:
            role = p['role']
            if role not in ('user', 'assistant') or p.get('phase') == 'commentary':
                continue
            text = body(p['content'])
            if role == 'user' and text.startswith('<in-app-browser-context'):
                text = text.partition('</in-app-browser-context>')[2].strip()
            if role == 'user' and text.startswith(('# AGENTS.md instructions', '<environment_context',
                    '<realtime_delegation', '<external_codex_apps_', '<recommended_plugins',
                    '<send_user_message_', '<turn_aborted', '<skill>', '<codex_internal_', '<hc from=', '<user_action')):
                continue
            if text:
                messages.append([row['timestamp'], role == 'user', text])
        elif kind == 'token_usage_record':
            usage.append([row['timestamp'], p['usage']['total_tokens']])
        elif kind == 'event_msg' and p.get('type') == 'token_count' and p.get('info'):
            total = p['info']['total_token_usage']['total_tokens']
            if total > previous:
                legacy.append([row['timestamp'], total - previous])
            previous = total
    if session:
        return session, project, agent, messages, usage or legacy


def claude(path, seen):
    messages, usage = [], []
    agent = 'subagents' in path.parts
    project = ''
    for row in records(path):
        if row.get('type') not in ('user', 'assistant') or not row.get('timestamp'):
            continue
        project = project or Path(row.get('cwd') or '').name
        m = row['message']
        date = local(row['timestamp'])
        user = row['type'] == 'user'
        if user and (row.get('isMeta') or row.get('isCompactSummary') or
                     row.get('promptSource') == 'system' or row.get('toolUseResult')):
            continue
        text = body(m.get('content'))
        if user and text.startswith(('<local-command-', '<command-name>', '<task-notification>',
                                     '<system-reminder>', '<wake ', '<launch-selected-', '<ci-monitor-event', '<command-message', '[Request interrupted')):
            continue
        # Resumed Claude chats can replay messages from a different file.
        identity = (row['timestamp'], user, text)
        if text and not agent and identity not in seen:
            seen.add(identity)
            messages.append([date, user, text])
        key = m.get('id') or row['uuid']
        if not user and key not in seen and m.get('usage'):
            seen.add(key)
            usage.append([date[:10], sum(m['usage'].get(k) or 0 for k in
                ('input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'))])
    return path.stem, project, agent, messages, usage


def collect():
    sessions = {}
    seen = set()
    for name in ('Codex', 'Claude'):
        root = HOME / ('.' + name.lower())
        paths = (root.glob('projects/**/*.jsonl') if name == 'Claude' else
                 (p for folder in ('sessions', 'archived_sessions')
                  for p in (root / folder).rglob('rollout-*.jsonl*')
                  if p.suffix in ('.jsonl', '.zst')))
        for path in sorted(paths):
            data = claude(path, seen) if name == 'Claude' else codex(path)
            if not data:
                continue
            sid, project, agent, messages, usage = data
            # Older Codex rollouts can share a thread and replay its prefix.
            if (name, sid) in sessions:
                old = sessions[name, sid]
                for field, incoming in [('messages', messages), ('usage', usage)]:
                    existing = {tuple(x) for x in old[field]}
                    old[field].extend(x for x in incoming if tuple(x) not in existing)
                    old[field].sort()
                continue
            sessions[name, sid] = dict(name=name, project=project or 'Unknown', agent=agent,
                                       messages=messages, usage=usage, partial=False)
        history = root / 'history.jsonl'
        if history.exists():
            for r in records(history):
                key = name, r.get('sessionId') or r.get('session_id')
                if not key[1] or (key in sessions and not sessions[key]['partial']):
                    continue
                text = r.get('display') or r.get('text')
                if text and not text.startswith('/'):
                    s = sessions.setdefault(key, dict(name=name, project=Path(r.get('project','')).name
                        or 'Unknown', agent=False, messages=[], usage=[], partial=True))
                    s['messages'].append([local(r.get('ts') or r['timestamp']/1000), True, text])
    for s in sessions.values():
        if s['name'] == 'Codex' and not s['partial']:
            for m in s['messages']:
                m[0] = local(m[0])
            for u in s['usage']:
                u[0] = local(u[0])[:10]
    return list(sessions.values())


if __name__ == '__main__':
    data = collect()
    for s in data:
        stats[s['name'] + ' prompts'] += sum(m[1] for m in s['messages'])
        stats[s['name'] + ' tokens'] += sum(u[1] for u in s['usage'])
    template = Path(__file__).with_name('template.html').read_text()
    payload = json.dumps(data, ensure_ascii=False).replace('<', r'\u003c')
    directory = Path(tempfile.mkdtemp(prefix='chat-history-', dir='/tmp'))
    target = directory / 'history.html'
    with target.open('x', encoding='utf8') as out:
        os.fchmod(out.fileno(), 0o600)
        out.write(template.replace('/*DATA*/ []', payload))
    print(dict(stats), target, sep='\n')
