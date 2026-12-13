/**
 * ✅ SINGLE SOURCE OF TRUTH — NAP (Name / Address / Phone)
 * هر تغییری در شماره‌ها، آدرس یا ساعات کاری فقط در همین فایل انجام می‌شود.
 * هدر، فوتر، دکمه‌های تماس، واتساپ و تمام اسکیماهای JSON-LD از اینجا تغذیه می‌شوند.
 */

export type Phone = {
  /** فرمت قابل شماره‌گیری برای tel: */
  e164: string
  /** نمایش فارسی — همیشه با dir="ltr" رندر شود */
  display: string
  label?: string
}

export const site = {
  name: "خودروبر سیروان",
  latinName: "Sirvan Khodrobar",
  slogan: "امداد خودرو و حمل خودرو، شبانه‌روزی و مطمئن",
  /** TODO: پس از ثبت دامنه نهایی، فقط همین مقدار را عوض کنید */
  url: "https://sirvankhodrobar.ir",

  phones: [
    { e164: "+989102557092", display: "۰۹۱۰ ۲۵۵ ۷۰ ۹۲", label: "خط ۱" },
    { e164: "+989102557093", display: "۰۹۱۰ ۲۵۵ ۷۰ ۹۳", label: "خط ۲" },
    { e164: "+989102557094", display: "۰۹۱۰ ۲۵۵ ۷۰ ۹۴", label: "خط ۳" },
  ] satisfies Phone[],

  /** خط اصلی برای دکمه‌های تماس فوری */
  primaryPhone: { e164: "+989102557092", display: "۰۹۱۰ ۲۵۵ ۷۰ ۹۲" } satisfies Phone,

  /** TODO: اگر خط واتساپ متفاوت است، فقط همین مقدار را تغییر دهید (بدون + و صفر ابتدایی) */
  whatsappNumber: "989102557092",
  whatsappPrefill: "سلام، برای حمل یا امداد خودرو نیاز به راهنمایی دارم.",

  /** پیام آماده واتساپ در صفحات قیمت و برآورد */
  whatsappPricingPrefill: "سلام، قیمت حمل خودرو را می‌خواهم. مبدأ: ... مقصد: ... نوع و وضعیت خودرو: ...",

  instagram: {
    handle: "khodrobarsirvan",
    url: "https://instagram.com/khodrobarsirvan/",
  },

  contactPerson: "خالدیان",

  city: "تهران",
  /** TODO: آدرس دقیق دفتر برای صفحه تماس و اسکیمای LocalBusiness */
  streetAddress: "",

  hoursHuman: "شبانه‌روزی — ۲۴ ساعته، ۷ روز هفته",
  // مقدار قبلی «کمتر از ۳۰ دقیقه» بود و با زمان‌های خود مخزن در content/cities.ts
  // (کرج و اسلامشهر ۲۵ تا ۴۰، فرودگاه امام ۳۰ تا ۴۵) در تناقض بود.
  // ادعای غیرقابل‌دفاع هم به اعتماد مشتری آسیب می‌زند و هم به ارزیابی کیفیت صفحه.
  avgResponseTehran: "۲۰ تا ۴۵ دقیقه، بسته به ترافیک و محل",

  areaServed: [
    "تهران",
    "کرج",
    "اسلامشهر",
    "شهریار",
    "پردیس",
    "بومهن",
    "ورامین",
    "پاکدشت",
  ],
} as const

/** لینک واتساپ با پیام آماده */
export function waLink(message: string = site.whatsappPrefill): string {
  return `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(message)}`
}

/** لینک تماس */
export function telLink(e164: string = site.primaryPhone.e164): string {
  return `tel:${e164}`
}
