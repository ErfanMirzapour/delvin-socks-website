# Local chat history

Run `python3 tools/history/build.py` with Python 3.11+ and the zstd CLI installed.
Open the printed HTML path in a browser. Rebuild to refresh. The file is in a
temporary private directory and can disappear when the system clears temporary files.

The generator reads Claude Code project transcripts and Codex session and archive
logs under your home directory. It uses CLI prompt histories for missing sessions.
No server or API keys are needed. Keep the HTML private. It contains plaintext
prompts and replies, which can include secrets. Never commit or publish it.

Filters use local calendar dates and project folder names. Time windows end on
the last recorded day. Selecting a chat opens its full available text. Tools,
images and background conversations are omitted. Counts are approximate.
Forked sessions, automated prompts, history retention and changes to log formats
can affect them. Claude usage includes cache reads and writes. Codex uses
per-response totals when available and changes in cumulative totals otherwise.
