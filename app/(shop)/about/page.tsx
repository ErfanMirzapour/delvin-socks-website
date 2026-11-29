"use client";
import { useSiteContent } from "../_content";
import SockArt from "@/components/SockArt";
import { SOCK_COLORS } from "../_ui";

export default function ShopAbout() {
  const content = useSiteContent();
  const steps = [
    ["۱", content.stepOneTitle, content.stepOneText],
    ["۲", content.stepTwoTitle, content.stepTwoText],
    ["۳", content.stepThreeTitle, content.stepThreeText],
  ];
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="soft-card p-8 md:p-12 grid md:grid-cols-[1fr_240px] gap-8 items-center">
        <div>
          <h1 className="hand text-5xl leading-[1.3]">{content.aboutHeading}</h1>
          <p className="mt-5 leading-9 text-[var(--soft)] text-[16px] whitespace-pre-line">
            {content.aboutStory}
          </p>
        </div>
        <SockArt seed={6} colors={SOCK_COLORS} className="w-52 mx-auto float" />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {steps.map(([n, t, d], i) => (
          <div key={n} className="rounded-[26px] p-6 text-[var(--paper)]" style={{ background: ["var(--terra)", "var(--forest)", "var(--mustard)"][i] }}>
            <div className="hand text-5xl opacity-70">{n}</div>
            <div className="hand text-2xl mt-1">{t}</div>
            <p className="mt-1 text-sm leading-7 opacity-90">{d}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <a href={`tel:${content.phone}`} className="soft-card p-6 block">
          <div className="text-sm text-[var(--soft)] font-bold">☎️ تلفن</div>
          <div className="hand text-3xl mt-1" dir="ltr">{content.phone}</div>
        </a>
        <a href={content.telegram} target="_blank" rel="noreferrer" className="soft-card p-6 block">
          <div className="text-sm text-[var(--soft)] font-bold">✈️ تلگرام</div>
          <div className="hand text-3xl mt-1">عضویت در کانال</div>
        </a>
      </div>
    </div>
  );
}
