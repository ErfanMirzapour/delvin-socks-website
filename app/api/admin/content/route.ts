import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { readJson } from "@/lib/request";
import { contentFields, isContentKey, type SiteContent } from "@/lib/site-content";
import { getSiteContent, saveSiteContent } from "@/lib/site-content-store";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "دوباره وارد پنل شوید." }, { status: 401 });
  return NextResponse.json(await getSiteContent(), { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "دوباره وارد پنل شوید." }, { status: 401 });

  let body: unknown;
  try {
    body = await readJson(req, 32_768);
  } catch {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || !Object.keys(body).length) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const changes: Partial<SiteContent> = {};
  for (const [key, raw] of Object.entries(body)) {
    if (!isContentKey(key)) return NextResponse.json({ error: "فیلد نامعتبر است." }, { status: 400 });

    const field = contentFields[key];
    let value = typeof raw === "string" ? raw.trim() : "";
    if (!value || value.length > field.maxLength) {
      return NextResponse.json({ field: key, error: `«${field.label}» را در حداکثر ${field.maxLength.toLocaleString("fa-IR")} نویسه وارد کنید.` }, { status: 400 });
    }

    if (field.kind === "phone") {
      value = value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
        .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
      const digits = value.replace(/[ ()-]/g, "");
      if (!/^\+?\d{7,15}$/.test(digits)) {
        return NextResponse.json({ field: key, error: "شماره تماس معتبری وارد کنید." }, { status: 400 });
      }
    }

    if (field.kind === "telegram") {
      const url = URL.parse(value);
      if (url?.origin !== "https://t.me" || url.pathname === "/" || url.username || url.password) {
        return NextResponse.json({ field: key, error: "نشانی کانال باید با https://t.me/ شروع شود." }, { status: 400 });
      }
      value = url.href;
    }

    changes[key] = value;
  }

  await saveSiteContent(changes);
  return NextResponse.json(changes);
}
