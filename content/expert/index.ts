/**
 * نقطه‌ی ورود محتوای سرویس «همراه با کارشناس».
 *
 * همه‌ی صفحه‌ها و کامپوننت‌ها فقط از این مسیر import می‌کنند.
 */

export * from "./checklist"
export * from "./journey"
export * from "./seo"
export * from "./landings"

import { expertLandings, type ExpertLanding } from "./landings"

/** مسیر صفحه‌ی اصلی سرویس */
export const EXPERT_SERVICE_PATH = "/services/expert-flatbed/"

/** مسیر فهرست لندینگ‌ها */
export const EXPERT_INDEX_PATH = "/expert/"

/** نام فارسی سرویس — در کل سایت یکسان است */
export const EXPERT_SERVICE_NAME = "همراه با کارشناس"

export function landingHref(slug: string): string {
  return `/expert/${slug}/`
}

export function getLanding(slug: string): ExpertLanding | undefined {
  return expertLandings.find((landing) => landing.slug === slug)
}

/** لندینگ‌های مرتبط، با حذف خود صفحه و حذف slug های نامعتبر */
export function relatedLandings(slug: string): ExpertLanding[] {
  const current = getLanding(slug)
  if (!current) return []
  return current.relatedSlugs
    .map((related) => getLanding(related))
    .filter((landing): landing is ExpertLanding => Boolean(landing))
    .filter((landing) => landing.slug !== slug)
}

/**
 * عوامل مؤثر بر قیمت — برای بخش «قیمت چگونه حساب می‌شود».
 * عددی اینجا نوشته نمی‌شود؛ اعداد فقط از موتور قیمت می‌آیند.
 */
export type PricingFactorNote = {
  title: string
  description: string
  affects: "transport" | "inspection" | "both"
}

export const pricingFactors: PricingFactorNote[] = [
  {
    title: "مسافت و مسیر",
    description:
      "هزینه‌ی حمل بر اساس پله‌های مسافت حساب می‌شود؛ هرچه مسیر بلندتر، نرخ هر کیلومتر کمتر.",
    affects: "transport",
  },
  {
    title: "نوع خودرو",
    description:
      "شاسی‌بلند، ون، خودروی لوکس و خودروی برقی در حمل ضریب جداگانه دارند؛ کارمزد کارشناسی برای همه‌ی خودروها یکسان است.",
    affects: "transport",
  },
  {
    title: "وضعیت خودرو",
    description:
      "خودروی خاموش، تصادفی یا بدون چرخ به وینچ و زمان بیشتری نیاز دارد.",
    affects: "transport",
  },
  {
    title: "نوع کارشناسی",
    description:
      "کارشناسی خودروی صفر، کارکرده، وارداتی و لوکس تعداد بند و مدت زمان متفاوتی دارند؛ ولی کارمزد هر چهار نوع یکسان است.",
    affects: "inspection",
  },
  {
    title: "ارزش خودرو",
    description:
      "کارشناسی خودروی گران‌قیمت مسئولیت و دقت بیشتری می‌خواهد؛ با این حال کارمزد آن همان نرخ ثابت ۳٬۵۰۰٬۰۰۰ تومان است.",
    affects: "inspection",
  },
  {
    title: "نوع گزارش",
    description:
      "گزارش تصویری و گزارش مکتوب و شماره‌دار، هر دو داخل همان کارمزد ثابت هستند و هزینه‌ی جداگانه ندارند.",
    affects: "inspection",
  },
  {
    title: "محل خرید",
    description:
      "تحویل از نمایندگی و مزایده هماهنگی، صف و کار اداری بیشتری دارد، ولی مبلغی به کارمزد کارشناسی اضافه نمی‌کند.",
    affects: "inspection",
  },
  {
    title: "فوریت و زمان",
    description:
      "سفارش فوری، آخر هفته، تعطیلات و ساعت شب فقط روی هزینه‌ی حمل اثر دارند و کارمزد کارشناسی را تغییر نمی‌دهند.",
    affects: "transport",
  },
  {
    title: "اعزام کارشناس",
    description:
      "اعزام کارشناس در هر فاصله‌ای رایگان است؛ مسافت هیچ مبلغی به کارمزد کارشناسی اضافه نمی‌کند.",
    affects: "inspection",
  },
  {
    title: "نرخ ثابت کارشناسی",
    description:
      "کارمزد کارشناسی در هر مسافت و هر شرایطی ۳٬۵۰۰٬۰۰۰ تومان است و بیشتر از آن محاسبه نمی‌شود.",
    affects: "inspection",
  },
]

/** مقایسه‌ی حمل ساده با حمل همراه کارشناس */
export type ComparisonRow = {
  label: string
  transportOnly: string
  withExpert: string
  /** این سطر مزیت قاطع سرویس ویژه است؟ */
  decisive: boolean
}

export const expertComparisonRows: ComparisonRow[] = [
  {
    label: "جابه‌جایی خودرو با کفی",
    transportOnly: "دارد",
    withExpert: "دارد",
    decisive: false,
  },
  {
    label: "بررسی فنی پیش از بارگیری",
    transportOnly: "ندارد",
    withExpert: "کارشناسی کامل با چک‌لیست",
    decisive: true,
  },
  {
    label: "تشخیص رنگ و تصادف",
    transportOnly: "ندارد",
    withExpert: "ضخامت‌سنجی همه‌ی قطعات",
    decisive: true,
  },
  {
    label: "گزارش مکتوب و عکس‌دار",
    transportOnly: "فقط عکس وضعیت پیش از حمل",
    withExpert: "گزارش دیجیتال شماره‌دار",
    decisive: true,
  },
  {
    label: "امکان لغو معامله پیش از حمل",
    transportOnly: "خودرو بلافاصله بارگیری می‌شود",
    withExpert: "تا تأیید شما حرکت نمی‌کند",
    decisive: true,
  },
  {
    label: "مناسب خرید از شهر دیگر",
    transportOnly: "فقط اگر خودتان دیده باشید",
    withExpert: "بله؛ لازم نیست سفر کنید",
    decisive: true,
  },
  {
    label: "مناسب تحویل خودروی صفر",
    transportOnly: "فقط حفظ کیلومتر",
    withExpert: "حفظ کیلومتر + کنترل پیش از امضای فرم",
    decisive: true,
  },
  {
    label: "بیمه‌ی حمل و بارنامه",
    transportOnly: "دارد",
    withExpert: "دارد",
    decisive: false,
  },
  {
    label: "هزینه",
    transportOnly: "فقط هزینه‌ی حمل",
    withExpert: "حمل + کارمزد ثابت کارشناسی (۳٬۵۰۰٬۰۰۰ تومان)",
    decisive: false,
  },
]
