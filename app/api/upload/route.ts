import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { uploadImage } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "دسترسی ندارید" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  if (!form)
    return NextResponse.json({ error: "فرمت درخواست آپلود نامعتبر است" }, { status: 400 });
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0)
    return NextResponse.json({ error: "فایل عکس را انتخاب کنید" }, { status: 400 });
  if (!file.type.startsWith("image/"))
    return NextResponse.json({ error: "فقط فایل تصویری" }, { status: 400 });
  if (file.size > 3 * 1024 * 1024)
    return NextResponse.json({ error: "حجم عکس حداکثر ۳ مگابایت" }, { status: 400 });
  const ext = (file.name.split(".").pop() || "jpg").slice(0, 5).replace(/[^a-zA-Z0-9]/g, "") || "jpg";
  const name = `${Date.now()}-${Math.floor(Math.random() * 1e6)}.${ext}`;
  try {
    await uploadImage(name, await file.arrayBuffer(), file.type);
  } catch (e) {
    console.error("Product image upload failed", e);
    return NextResponse.json({ error: "آپلود عکس انجام نشد. دوباره تلاش کنید." }, { status: 502 });
  }
  return NextResponse.json({ url: `/img/${name}` });
}
