"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  contentFields,
  isContentKey,
  siteContentSections,
  type ContentKey,
  type SiteContent,
} from "@/lib/site-content";

const endpoint = "/api/admin/content";
type Section = (typeof siteContentSections)[number];

export default function ContentEditor() {
  const [content, setContent] = useState<SiteContent | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: "no-store" });
        if (response.status === 401) throw new Error("برای ویرایش محتوا دوباره وارد پنل شوید.");
        if (!response.ok) throw new Error();
        setContent(await response.json() as SiteContent);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error && err.message ? err.message : "بارگیری محتوا انجام نشد. دوباره تلاش کنید.");
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  return (
    <section className="mt-5 grid gap-4" aria-labelledby="content-title">
      <div>
        <h2 id="content-title" className="hand text-3xl">محتوای فروشگاه</h2>
        <p className="mt-1 text-sm leading-7 text-[var(--soft)]">بخش موردنظر را باز کنید. پس از انتشار، تغییرات در فروشگاه دیده می‌شوند.</p>
      </div>
      {content ? siteContentSections.map((section, index) => (
        <SectionEditor key={section.title} section={section} initial={content} index={index} />
      )) : error ? (
        <div className="soft-card p-5">
          <p role="alert" className="text-sm text-[#8f2f17]">{error}</p>
          <button type="button" className="btn mt-4" onClick={() => { setError(""); setAttempt(attempt + 1); }}>تلاش دوباره</button>
        </div>
      ) : <p role="status" className="text-sm text-[var(--soft)]">در حال بارگیری محتوا…</p>}
    </section>
  );
}

function SectionEditor({ section, initial, index }: { section: Section; initial: SiteContent; index: number }) {
  const keys = Object.keys(section.fields).filter(isContentKey);
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean; field?: ContentKey }>();
  const headingId = `content-section-${index}`;
  const feedbackId = `${headingId}-feedback`;
  const changed = keys.filter((key) => draft[key] !== saved[key]);
  const invalidField = feedback?.field;

  useEffect(() => {
    if (invalidField) document.getElementById(`content-${invalidField}`)?.focus();
  }, [invalidField]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changed.length || publishing) return;
    setPublishing(true);
    setFeedback(undefined);
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(changed.map((key) => [key, draft[key]]))),
      });
      if (!response.ok) {
        const failure = await response.json() as { error?: string; field?: ContentKey };
        setFeedback({ message: failure.error || "انتشار انجام نشد. دوباره تلاش کنید.", error: true, field: failure.field });
        return;
      }
      const changes = await response.json() as Partial<SiteContent>;
      setSaved({ ...saved, ...changes });
      setDraft({ ...draft, ...changes });
      setFeedback({ message: "تغییرات منتشر شدند." });
    } catch {
      setFeedback({ message: "انتشار انجام نشد. دوباره تلاش کنید.", error: true });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <details className="soft-card px-5 md:px-6">
      <summary id={headingId} className="cursor-pointer py-4 font-bold">
        {section.title}
        {changed.length > 0 && <span className="ms-3 text-xs text-[var(--soft)]">منتشرنشده</span>}
      </summary>
      <form aria-labelledby={headingId} onSubmit={publish} className="border-t border-[var(--bg)] py-5">
        <fieldset disabled={publishing} className="min-w-0">
          <legend className="sr-only">{section.title}</legend>
          <div className="grid gap-4">
            {keys.map((key) => {
              const field = contentFields[key];
              const invalid = feedback?.field === key;
              const props = {
                id: `content-${key}`,
                name: key,
                value: draft[key],
                onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                  const value = event.target.value;
                  setDraft((previous) => ({ ...previous, [key]: value }));
                  setFeedback(undefined);
                },
                required: true,
                maxLength: field.maxLength,
                "aria-invalid": invalid || undefined,
                "aria-describedby": invalid ? feedbackId : undefined,
                className: "font-normal",
              };
              return (
                <div key={key} className="grid gap-1.5 text-sm">
                  <label htmlFor={props.id} className="font-bold">{field.label}</label>
                  {field.kind === "multiline" ? <textarea {...props} rows={3} /> :
                    <input {...props}
                      type={field.kind === "phone" ? "tel" : field.kind === "telegram" ? "url" : "text"}
                      dir={field.kind === "phone" || field.kind === "telegram" ? "ltr" : undefined}
                      spellCheck={field.kind === "telegram" ? false : undefined}
                    />}
                </div>
              );
            })}
          </div>
          <button type="submit" disabled={!changed.length || publishing} className="btn btn-forest mt-5 disabled:opacity-60">
            {publishing ? "در حال انتشار…" : "انتشار تغییرات"}
          </button>
        </fieldset>
        <p id={feedbackId} role={feedback?.error ? "alert" : "status"} className={feedback ? `mt-3 text-sm font-bold ${feedback.error ? "text-[#8f2f17]" : "text-[var(--forest)]"}` : undefined}>
          {feedback?.message}
        </p>
      </form>
    </details>
  );
}
