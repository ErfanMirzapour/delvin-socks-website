import { CHECKOUT_NOTE, POST_EXPLAINER, SHOP_PHONE, TELEGRAM_CHANNEL } from "./site";

type ContentField = {
  label: string;
  initial: string;
  maxLength: number;
  kind?: "multiline" | "phone" | "telegram";
};

function text(label: string, initial: string, maxLength = 100): ContentField {
  return { label, initial, maxLength };
}

function paragraph(label: string, initial: string): ContentField {
  return { label, initial, maxLength: 700, kind: "multiline" };
}

export const siteContentSections = [
  {
    title: "صفحهٔ اصلی",
    fields: {
      heroBadge: text("برچسب بالای صفحه", "زمستان نزدیک است ❄", 50),
      heroHeading: { ...text("عنوان اصلی", "گرمای خانه،\nبرای پاهای شما"), kind: "multiline" },
      heroDescription: paragraph("معرفی فروشگاه", "جوراب‌های نرم و گرم برای همه‌ی خانواده. انتخاب کنید و نشانی بدهید؛ ما با حوصله می‌بندیم و با پست می‌فرستیم."),
      heroButton: text("متن دکمهٔ دیدن محصولات", "دیدن جوراب‌ها", 40),
      featureOneTitle: text("کارت اول • عنوان", "نرم و نفس‌کش"),
      featureOneText: text("کارت اول • توضیح", "نخ پنبه و پشم با کیفیت", 160),
      featureTwoTitle: text("کارت دوم • عنوان", "بسته‌بندی با حوصله"),
      featureTwoText: text("کارت دوم • توضیح", "آخر هر روز به پست می‌سپاریم", 160),
      featureThreeTitle: text("کارت سوم • عنوان", "هماهنگی تلفنی"),
      featureThreeText: text("کارت سوم • توضیح", "بدون پرداخت آنلاین", 160),
      catalogHeading: text("عنوان بخش محصولات", "سبد جوراب‌ها"),
      catalogDescription: text("توضیح بخش محصولات", "برای کی جوراب می‌خواهید؟", 160),
    },
  },
  {
    title: "قصهٔ ما",
    fields: {
      aboutHeading: text("عنوان صفحه", "قصه‌ی دلوین"),
      aboutStory: paragraph("قصهٔ فروشگاه", "دلوین از یک خانه شروع شد؛ از این فکر که جوراب خوب، یک چیز کوچک است که کل روز را گرم‌تر می‌کند. حالا برای آقایان، خانم‌ها و بچه‌ها جوراب داریم. پرداخت آنلاین نداریم: شما سفارش می‌دهید، ما تماس می‌گیریم و آخر همان روز با پست می‌فرستیم."),
      stepOneTitle: text("گام اول • عنوان", "انتخاب"),
      stepOneText: text("گام اول • توضیح", "جوراب‌ها را به سبد اضافه کنید.", 160),
      stepTwoTitle: text("گام دوم • عنوان", "نشانی"),
      stepTwoText: text("گام دوم • توضیح", "نام، تلفن، نشانی و کد پستی را بنویسید.", 160),
      stepThreeTitle: text("گام سوم • عنوان", "تحویل"),
      stepThreeText: text("گام سوم • توضیح", "تماس می‌گیریم و با پست می‌فرستیم.", 160),
    },
  },
  {
    title: "تماس و پیام‌های فروشگاه",
    fields: {
      phone: { ...text("شماره تماس فروشگاه", SHOP_PHONE, 30), kind: "phone" },
      telegram: { ...text("نشانی کانال تلگرام", TELEGRAM_CHANNEL, 250), kind: "telegram" },
      footerDescription: paragraph("معرفی پایین همهٔ صفحات", "پرداخت آنلاین نداریم. سفارش بدهید؛ تماس می‌گیریم و جوراب‌ها را با حوصله بسته‌بندی و پست می‌کنیم."),
      shippingNote: paragraph("توضیح ارسال پایین همهٔ صفحات", "آخر هر روز سفارش‌ها را به پست می‌سپاریم. هزینه‌ی ارسال تلفنی هماهنگ می‌شود."),
      checkoutNote: paragraph("پیام قبل از ثبت سفارش", CHECKOUT_NOTE),
      successNote: paragraph("پیام پس از ثبت سفارش", POST_EXPLAINER),
    },
  },
] as const satisfies readonly { title: string; fields: Record<string, ContentField> }[];

type KeysOfUnion<T> = T extends unknown ? keyof T : never;
export type ContentKey = KeysOfUnion<(typeof siteContentSections)[number]["fields"]>;
export type SiteContent = Record<ContentKey, string>;

export const contentFields = Object.assign({}, ...siteContentSections.map(({ fields }) => fields)) as Record<ContentKey, ContentField>;
export const defaultSiteContent = Object.fromEntries(
  Object.entries(contentFields).map(([key, field]) => [key, field.initial]),
) as SiteContent;

export function isContentKey(key: string): key is ContentKey {
  return Object.hasOwn(contentFields, key);
}
