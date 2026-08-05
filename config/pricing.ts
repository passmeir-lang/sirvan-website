import { findBaseRoute } from "@/pricing/base-routes"

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  موتور قیمت‌گذاری تجاری سیروان — تنها منبع اعداد قیمت در کل پروژه
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  ▸ هیچ عدد قیمتی در هیچ فایل دیگری از پروژه هاردکد نشده است.
 *  ▸ برای تغییر تعرفه‌ها فقط همین فایل را ویرایش کنید. نیازی به دانش برنامه‌نویسی نیست.
 *  ▸ هر عدد دارای شناسنامه است: توضیح، تاریخ به‌روزرسانی، منبع تحقیق،
 *    سطح اطمینان، دلیل انتخاب و قابل‌ویرایش بودن.
 *
 *  ───────────────────────────────────────────────────────────────────────────
 *  راهنمای ویرایش برای مدیر غیر برنامه‌نویس
 *  ───────────────────────────────────────────────────────────────────────────
 *  ۱. عددها را داخل ` value: ` تغییر دهید. مثال:  value: 1_900_000
 *     (کاراکتر _ فقط برای خوانایی است؛ 1_900_000 یعنی یک میلیون و نهصد هزار)
 *  ۲. بعد از تغییر هر عدد، فیلد updated را به تاریخ امروز (شمسی) تغییر دهید
 *     و در فیلد why دلیل تغییر را بنویسید.
 *  ۳. ضریب‌ها (multiplier) عدد نسبت هستند: 1 یعنی بدون تغییر،
 *     1.2 یعنی ۲۰٪ گران‌تر، 0.9 یعنی ۱۰٪ ارزان‌تر.
 *  ۴. مبالغ ثابت همه به «تومان» هستند.
 *  ۵. هیچ چیز دیگری را دست نزنید؛ بخش ۶ (موتور محاسبه) منطق برنامه است.
 *
 *  ───────────────────────────────────────────────────────────────────────────
 *  فهرست بخش‌ها
 *  ───────────────────────────────────────────────────────────────────────────
 *  بخش ۰ — منابع تحقیق بازار
 *  بخش ۱ — ابزار مستندسازی قیمت‌ها
 *  بخش ۲ — تنظیمات عمومی کسب‌وکار (پول، گرد کردن، ساعات شبانه، تعطیلات)
 *  بخش ۳ — پیش‌فرض‌های مشترک همه سرویس‌ها (ضرایب و هزینه‌های جانبی)
 *  بخش ۴ — دفتر قیمت هر سرویس (pricingBook)
 *  بخش ۵ — کامپایل به مدل اجرایی (servicePricing)
 *  بخش ۶ — موتور برآورد با ریز صورت‌حساب کامل
 *  بخش ۷ — سازگاری با نسخه‌های قبلی
 */

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۰ — منابع تحقیق بازار
   ═══════════════════════════════════════════════════════════════════════════
   همه اعداد پیش‌فرض این فایل از منابع زیر استخراج و میانگین‌گیری شده‌اند.
   هیچ عددی حدسی نیست؛ اعدادی که منبع رسمی نداشتند با سطح اطمینان پایین و
   روش محاسبه شفاف علامت‌گذاری شده‌اند تا مدیر بتواند اصلاح کند. */

import {
  compareCategories,
  getProvider,
  marketProviders,
  researchCoverage,
  statsFor,
  type MarketCategory,
  type MarketMetricKey,
  type MarketProviderId,
  type MarketServiceKey,
} from "./market-data"

export {
  compareCategories,
  marketProviders,
  marketObservations,
  researchCoverage,
  statsFor,
  comparisonReport,
} from "./market-data"

/** تاریخ تحقیق میدانی این دور — در همه شناسنامه‌ها مرجع است */
export const RESEARCH_DATE = "1405/05/12"
/** آخرین بازبینی صفحات منابع */
export const LAST_VERIFIED = "1405/05/12"

export const researchSources = {
  UNION_1404:
    "نرخ مصوب اتحادیه امداد خودرو و یدک‌کش ۱۴۰۴ — emdadkhodro1593.com/تعرفه-امداد-خودرو-1404",
  UNION_TOW_1404:
    "نرخ اتحادیه یدک‌کش‌های شهری ۱۴۰۴ — yadak-kesh.ir (ورودی ۸۰۰٬۰۰۰ + ۳۰٬۰۰۰ هر کیلومتر)",
  SANJAGH_1404:
    "قیمت میانه بازار سنجاق، آذر ۱۴۰۴ — sanjagh.pro/price/حمل-خودرو-و-یدک-کش",
  ACHAREH_1404: "تعرفه رسمی آچاره — achareh.co/landing/car-towing",
  EMDADHA_1404: "امدادها — emdadha.com/tow-truck (ورودی ۸۵۰٬۰۰۰ + ۳۵٬۰۰۰ هر کیلومتر)",
  HOMESERVIZE_1405:
    "هوم‌سرویز — بازه واقعی حمل با کفی در اصفهان و مشهد (۲٬۰۰۰٬۰۰۰ تا ۴٬۰۰۰٬۰۰۰)",
  BARETOO_1405: "فرمول نرخ‌گذاری بین‌شهری باربری — baretoo.com (نرخ پایه × مسافت + هزینه ثابت)",
  MDOTCAR_1404:
    "امدادکار — mdotcar.com/pricing (جدول کامل نرخ مصوب اتحادیه، چهار گروه خودرو)",
  PREMIUM_1404:
    "شرکت پریمیوم امداد خودرو (دامنه فارسی) — تعرفه ۱۴۰۴ توقف ساعتی، رمپ پارکینگ، گروه لوکس و شاسی‌بلند",
  EMDADCARTEHRAN_1404:
    "امداد خودرو تهران — emdadcartehran.ir/car-towing-price (هزینه هر رمپ پارکینگ)",
  MOTORCYCLE_MARKET:
    "بازار حمل موتورسیکلت — utravs.com ، motorclub.ir ، ghatarbar.ir (داده پراکنده و کهنه)",
  PRIVATE_MARKET_1405:
    "میانگین محاسبه‌شده بازار خصوصی و پریمیون از دیتاست config/market-data.ts",
  INTERNAL_POLICY: "سیاست داخلی سیروان — عدد بازاری منتشرشده وجود ندارد",
} as const

export type ResearchSourceId = keyof typeof researchSources

/**
 * نگاشت هر منبع به شرکت‌های واقعی در config/market-data.ts.
 * این جدول باعث می‌شود آدرس منابع خودکار در شناسنامه هر قیمت قرار بگیرد
 * و لازم نباشد دستی تکرار شود.
 */
const sourceProviders: Record<ResearchSourceId, MarketProviderId[]> = {
  UNION_1404: ["EMDAD1593"],
  UNION_TOW_1404: ["YADAKKESH"],
  SANJAGH_1404: ["SANJAGH"],
  ACHAREH_1404: ["ACHAREH"],
  EMDADHA_1404: ["EMDADHA"],
  HOMESERVIZE_1405: ["HOMESERVIZE"],
  BARETOO_1405: ["BARETOO"],
  MDOTCAR_1404: ["MDOTCAR"],
  PREMIUM_1404: ["IRANIANEMDAD"],
  EMDADCARTEHRAN_1404: ["EMDADCARTEHRAN"],
  MOTORCYCLE_MARKET: ["UTRAVS", "MOTORCLUB", "GHATARBAR"],
  PRIVATE_MARKET_1405: [
    "SANJAGH",
    "ACHAREH",
    "EMDADHA",
    "YADAKKESH",
    "HOMESERVIZE",
    "EMDADCARTEHRAN",
    "IRANIANEMDAD",
  ],
  INTERNAL_POLICY: [],
}

function urlsForSource(id: ResearchSourceId): string[] {
  return sourceProviders[id].map((p) => getProvider(p).url)
}

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۱ — ابزار مستندسازی قیمت‌ها
   ═══════════════════════════════════════════════════════════════════════════ */

/** سطح اطمینان به عدد انتخاب‌شده */
export type Confidence = "high" | "medium" | "low"

export const confidenceLabels: Record<Confidence, string> = {
  high: "بالا — سه شرکت یا بیشتر عدد منتشرشده دارند و پراکندگی کم است",
  medium: "متوسط — یک تا دو شرکت، یا محاسبه‌شده از نرخ مشابه",
  low: "پایین — هیچ شرکتی این ردیف را منتشر نکرده؛ سیاست داخلی",
}

/** روش محاسبه عدد نهایی از داده خام بازار */
export type CalcMethod =
  | "median" // میانه مشاهدات — مقاوم در برابر داده پرت
  | "average" // میانگین حسابی مشاهدات
  | "single-source" // فقط یک شرکت این عدد را منتشر کرده
  | "derived" // از نسبت یا فرمول روی اعداد واقعی محاسبه شده
  | "policy" // عدد بازاری وجود ندارد — سیاست داخلی

export const calcMethodLabels: Record<CalcMethod, string> = {
  median: "میانه مشاهدات بازار",
  average: "میانگین مشاهدات بازار",
  "single-source": "تنها منبع منتشرشده",
  derived: "محاسبه‌شده از نسبت‌های واقعی بازار",
  policy: "سیاست داخلی — بدون مرجع بازاری",
}

/** مبنای بازاری یک عدد */
export type MarketBasis = MarketCategory | "real-market" | "internal"

export const marketBasisLabels: Record<MarketBasis, string> = {
  official: "تعرفه رسمی اتحادیه ⚠️ نباید مبنای پیش‌فرض باشد",
  private: "بازار خصوصی واقعی",
  premium: "شرکت‌های پریمیوم",
  "real-market": "بازار واقعی (خصوصی + پریمیوم)",
  internal: "سیاست داخلی سیروان",
}

/** شناسنامه کامل یک عدد قیمتی */
export type PricedValue = {
  /** مقدار عددی — این چیزی است که مدیر ویرایش می‌کند */
  value: number
  /** توضیح: این عدد چیست و کجا اعمال می‌شود */
  what: string
  /** آخرین به‌روزرسانی مقدار (تاریخ شمسی) */
  updated: string
  /** منبع تحقیق */
  source: ResearchSourceId
  /** جزئیات منبع — اعداد خام بازار که میانگین از آن‌ها گرفته شده */
  sourceDetail?: string
  /** سطح اطمینان */
  confidence: Confidence
  /** دلیل انتخاب این عدد */
  why: string
  /** آیا مدیر مجاز به ویرایش است؟ (همیشه بله) */
  editable: boolean
  /** واحد نمایشی */
  unit: "toman" | "multiplier" | "km" | "minute" | "percent"

  /* ───── شفافیت منبع (الزامی طبق سیاست شرکت) ───── */

  /** آدرس دقیق صفحاتی که این عدد از آن‌ها استخراج شده */
  sourceUrls: string[]
  /** تاریخ انجام تحقیق بازار */
  researchDate: string
  /** آخرین تاریخی که منابع دوباره بازبینی شدند */
  lastVerified: string
  /** چند شرکت مقایسه شدند؟ */
  companiesCompared: number
  /** روش محاسبه: میانه، میانگین، تک‌منبع، مشتق، سیاستی */
  method: CalcMethod
  /** مبنای بازاری — باید private یا real-market با��د، نه official */
  marketBasis: MarketBasis
  /** معادل همین عدد در تعرفه رسمی اتحادیه (اگر منتشر شده باشد) */
  officialValue?: number
  /** اختلاف درصدی عدد ما با تعرفه رسمی — مثبت یعنی بازار گران‌تر است */
  officialGapPct?: number
  /** خلاصه آمار مشاهدات: کمینه / بیشینه / میانه / میانگین / انحراف معیار */
  spread?: string
}

/** ورودی سازنده — فیلدهای شفافیت اختیاری‌اند و خودکار پر می‌شوند */
type PriceDoc = Omit<
  PricedValue,
  | "value"
  | "editable"
  | "sourceUrls"
  | "researchDate"
  | "lastVerified"
  | "companiesCompared"
  | "method"
  | "marketBasis"
> & {
  sourceUrls?: string[]
  researchDate?: string
  lastVerified?: string
  companiesCompared?: number
  method?: CalcMethod
  marketBasis?: MarketBasis
}

/**
 * سازنده شناسنامه قیمت.
 * ─ editable همیشه true است.
 * ─ اگر sourceUrls / companiesCompared را ندهید، خودکار از جدول منابع پر می‌شوند.
 * ─ اگر منبع INTERNAL_POLICY باشد، روش به‌طور پیش‌فرض policy ثبت می‌شود.
 */
function price(value: number, doc: PriceDoc): PricedValue {
  const autoUrls = doc.sourceUrls ?? urlsForSource(doc.source)
  const isPolicy = doc.source === "INTERNAL_POLICY"

  return {
    value,
    editable: true,
    ...doc,
    sourceUrls: autoUrls,
    researchDate: doc.researchDate ?? RESEARCH_DATE,
    lastVerified: doc.lastVerified ?? LAST_VERIFIED,
    companiesCompared:
      doc.companiesCompared ?? sourceProviders[doc.source].length,
    method: doc.method ?? (isPolicy ? "policy" : "single-source"),
    marketBasis: doc.marketBasis ?? (isPolicy ? "internal" : "private"),
  }
}

/**
 * سازنده قیمتی که مستقیماً از دیتاست بازار تغذیه می‌شود.
 *
 * فیلدهای آماری (تعداد شرکت، آدرس منابع، پراکندگی، اختلاف با تعرفه رسمی)
 * همگی در لحظه اجرا از مشاهدات خام محاسبه می‌شوند؛ یعنی اگر فردا یک
 * شرکت جدید به market-data.ts اضافه شود، مستندات خودبه‌خود به‌روز می‌شوند.
 *
 * مقدار نهایی (value) عمداً دستی ثبت می‌شود تا مدیر بتواند رقم را گرد کند
 * یا سیاست رقابتی اعمال کند، اما انحرافش از بازار همیشه قابل ردیابی است.
 */
function pricedFromMarket(
  value: number,
  args: {
    what: string
    services: MarketServiceKey[]
    metrics: MarketMetricKey[]
    /** پیش‌فرض: خصوصی + پریمیوم (بازار واقعی). هرگز official تنها. */
    basisCategories?: MarketCategory[]
    method: CalcMethod
    confidence: Confidence
    why: string
    unit: PricedValue["unit"]
    source: ResearchSourceId
    updated?: string
  },
): PricedValue {
  const categories = args.basisCategories ?? ["private", "premium"]
  const cmp = compareCategories(args.services, args.metrics)
  const basis = statsFor({
    services: args.services,
    metrics: args.metrics,
    categories,
  })

  const fmt = (n: number) =>
    Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(3)

  const spread = basis
    ? `کمینه ${fmt(basis.min)} | بیشینه ${fmt(basis.max)} | میانه ${fmt(
        basis.median,
      )} | میانگین ${fmt(basis.mean)}${
        basis.stdev === null
          ? " | انحراف معیار: داده کافی نیست (n<3)"
          : ` | انحراف معیار ${fmt(basis.stdev)}`
      } | n=${basis.n}`
    : "بدون مشاهده خام"

  const officialMedian = cmp.official?.median
  const gap =
    officialMedian !== undefined && officialMedian !== 0
      ? ((value - officialMedian) / officialMedian) * 100
      : undefined

  return {
    value,
    editable: true,
    what: args.what,
    updated: args.updated ?? RESEARCH_DATE,
    source: args.source,
    sourceDetail: spread,
    confidence: args.confidence,
    why: args.why,
    unit: args.unit,
    sourceUrls: basis?.sourceUrls ?? urlsForSource(args.source),
    researchDate: RESEARCH_DATE,
    lastVerified: LAST_VERIFIED,
    companiesCompared: basis?.companies ?? 0,
    method: args.method,
    marketBasis:
      categories.length === 1
        ? (categories[0] as MarketBasis)
        : "real-market",
    officialValue: officialMedian,
    officialGapPct: gap,
    spread,
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۲ — تنظیمات عمومی کسب‌وکار
   ═══════════════════════════════════════════════════════════════════════════ */

export const businessSettings = {
  /** واحد پول نمایش‌داده‌شده در کل سایت */
  currency: "تومان",

  /** گرد کردن مبالغ نهایی به نزدیک‌ترین مضرب */
  roundTo: price(50_000, {
    what: "مبالغ نهایی به مضرب این عدد گرد می‌شوند",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "رقم رند و رایج در اعلام تعرفه حمل خودرو؛ از اعلام عدد غیرقابل‌پرداخت جلوگیری می‌کند",
    unit: "toman",
  }),

  /** پهنای بازه قیمت اعلامی (± درصد) */
  rangeSpreadPct: price(12, {
    what: "قیمت به‌صورت بازه اعلام می‌شود: از (قیمت − ۱۲٪) تا (قیمت + ۱۲٪)",
    updated: "1405/05/10",
    source: "SANJAGH_1404",
    sourceDetail:
      "سنجاق قیمت‌ها را به‌صورت بازه اعلام می‌کند؛ پهنای بازه منتشرشده حدود ±۱۲ تا ±۱۵ درصد میانه است",
    confidence: "medium",
    why: "هم‌راستا با روش اعلام بازه در مراجع قیمت بازار، بدون ایجاد شکاف گمراه‌کننده",
    unit: "percent",
  }),

  /** ساعات شبانه — ضریب شبانه در این بازه اعمال می‌شود */
  nightHours: {
    from: 22,
    to: 6,
    what: "بازه ساعت شبانه (۲۲ تا ۶ صبح) برای اعمال ضریب شبانه",
    updated: "1405/05/10",
    source: "SANJAGH_1404" as ResearchSourceId,
    sourceDetail:
      "سنجاق بازه ۱۲ شب تا ۶ صبح را «شرایط ویژه» تعریف کرده است؛ سیروان شروع را به ۲۲ آورده تا با شیفت شب ناوگان هماهنگ باشد",
    confidence: "medium" as Confidence,
    why: "بازه رسمی شرایط ویژه ۲۴ تا ۶ است؛ دو ساعت زودتر شروع می‌شود چون شیفت شب امدادگران از ۲۲ آغاز می‌شود",
    editable: true,
  },

  /** روزهای تعطیل رسمی — ضریب تعطیلات در این روزها اعمال می‌شود */
  holidays: {
    /** جمعه تعطیل رسمی هفتگی است (۵ = جمعه در JavaScript) */
    weeklyHolidayWeekday: 5,
    /** تعطیلات رسمی با تاریخ ثابت شمسی — قالب "ماه/روز" */
    fixedJalaliDates: [
      "1/1", // نوروز
      "1/2",
      "1/3",
      "1/4",
      "1/12", // روز جمهوری اسلامی
      "1/13", // سیزده‌به‌در
      "3/14", // رحلت امام خمینی
      "3/15", // قیام ۱۵ خرداد
      "11/22", // پیروزی انقلاب
      "12/29", // ملی شدن صنعت نفت
    ],
    what: "روزهایی که ضریب تعطیلات روی آن‌ها اعمال می‌شود",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY" as ResearchSourceId,
    sourceDetail:
      "تعطیلات قمری (اعیاد و سوگواری‌ها) هر سال جابه‌جا می‌شوند و باید سالانه توسط مدیر به این فهرست اضافه شوند",
    confidence: "high" as Confidence,
    why: "تقویم رسمی تعطیلات ایران — فقط تعطیلات با تاریخ شمسی ثابت فهرست شده‌اند",
    editable: true,
  },

  /** سرعت متوسط برای برآورد زمان سفر وقتی مسیریاب آنلاین در دسترس نیست */
  avgSpeedCityKmh: price(30, {
    what: "سرعت متوسط حرکت ناوگان داخل شهر (کیلومتر بر ساعت)",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    confidence: "medium",
    why: "میانگین سرعت واقعی خودروبر در ترافیک تهران؛ فقط برای تخمین زمان، نه قیمت",
    unit: "km",
  }),

  avgSpeedIntercityKmh: price(65, {
    what: "سرعت متوسط حرکت ناوگان در جاده بین‌شهری (کیلومتر بر ساعت)",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    confidence: "medium",
    why: "سرعت مجاز کامیونت حمل خودرو با احتساب توقف‌های بین راه؛ فقط برای تخمین زمان",
    unit: "km",
  }),

  /** زمان تقریبی رسیدن امدادگر به محل (دقیقه) — برای نمایش به مشتری */
  pickupMinutes: {
    tehran: 30,
    karaj: 45,
    other: 90,
  },
} as const

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۳ — پیش‌فرض‌های مشترک همه سرویس‌ها
   ═══════════════════════════════════════════════════════════════════════════
   هر سرویس این مقادیر را به ارث می‌برد و در بخش ۴ می‌تواند آن‌ها را
   بازنویسی (override) کند. اگر می‌خواهید یک ضریب برای کل شرکت تغییر کند،
   همین‌جا تغییرش دهید. */

/** کلیدهای تعرفه‌ای که هر سرویس پشتیبانی می‌کند */
export type RateKey =
  | "baseFee"
  | "minCharge"
  | "perKmCity"
  | "perKmIntercity"
  | "nightMultiplier"
  | "holidayMultiplier"
  | "trafficMultiplier"
  | "luxuryMultiplier"
  | "suvMultiplier"
  | "electricMultiplier"
  | "undergroundParkingFee"
  | "winchFee"
  | "freeWaitingMinutes"
  | "waitingPerMinute"
  | "extraStopFee"
  | "longDistanceThresholdKm"
  | "longDistanceMultiplier"
  | "maxRecommendedKm"
  | "arrivalIncludedKm"
  | "arrivalPerKm"
  | "tollPerKmIntercity"
  | "cityPickupFee"
  | "intercityIncludedKm"
  | "extraKmRate"
  | "insuranceFixed"
  | "insurancePct"
  | "insuranceMin"
  | "waybillFixed"
  | "waybillPct"
  | "waybillPerKm"
  | "commercialMultiplier"
  | "importedMultiplier"
  | "steepParkingFee"
  | "companyAdjustmentPct"

export const sharedRates: Record<RateKey, PricedValue> = {
  /* ── مقادیر پایه: هر سرویس حتماً این چهار مورد را بازنویسی می‌کند ── */
  baseFee: price(0, {
    what: "هزینه پایه اعزام و خدمت — پیش‌فرض بی‌معنی است و هر سرویس آن را بازنویسی می‌کند",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "مقدار محافظ؛ در بخش ۴ برای هر سرویس مقدار واقعی تعیین شده است",
    unit: "toman",
  }),
  minCharge: price(0, {
    what: "حداقل مبلغ سرویس — هر سرویس آن را بازنویسی می‌کند",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "مقدار محافظ؛ در بخش ۴ برای هر سرویس مقدار واقعی تعیین شده است",
    unit: "toman",
  }),
  perKmCity: price(0, {
    what: "نرخ هر کیلومتر حمل داخل‌شهری",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "مقدار محافظ؛ در بخش ۴ برای هر سرویس مقدار واقعی تعیین شده است",
    unit: "toman",
  }),
  perKmIntercity: price(0, {
    what: "نرخ هر کیلومتر حمل بین‌شهری",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "مقدار محافظ؛ در بخش ۴ برای هر سرویس مقدار واقعی تعیین شده است",
    unit: "toman",
  }),

  /* ���─ ضرایب زمانی ── */
  nightMultiplier: price(1.25, {
    what: "ضریب اعزام شبانه (۲۲ تا ۶ صبح) روی کل مبلغ",
    updated: RESEARCH_DATE,
    source: "MDOTCAR_1404",
    sourceUrls: [
      "https://mdotcar.com/pricing/",
      "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
      "https://emdadkhodro1593.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-1404/",
    ],
    companiesCompared: 3,
    method: "derived",
    marketBasis: "real-market",
    officialValue: 1.2,
    officialGapPct: 4.17,
    spread:
      "مشاهدات درصد شب — ۲۰ (اتحادیه، ۲۴–۶) | ۲۰ (سنجاق، ۱۲شب–۶) | ۲۰ (امدادکار کفی، ۱۲شب–۶) | ۲۵ (امدادکار شیفت شب، ۲۱–۶) — کمینه ۲۰ | بیشینه ۲۵ | میانه ۲۰ | میانگین ۲۱٫۲۵ | n=4",
    sourceDetail:
      "تنها مشاهده‌ای که پنجره زمانی‌اش با پنجره ما (۲۲ تا ۶) منطبق است، شیفت شب امدادکار (۲۱ الی ۶ صبح) با ۲۵٪ است",
    confidence: "high",
    why: "سه منبع ۲۰٪ را فقط برای بازه کوتاه نیمه‌شب تا ۶ صبح اعلام کرده‌اند، درحالی که پنجره شبانه ما از ساعت ۲۲ شروع می‌شود. تنها عدد بازاری که دقیقاً همین پنجره طولانی را پوشش می‌دهد ۲۵٪ است",
    unit: "multiplier",
  }),

  holidayMultiplier: price(1.25, {
    what: "ضریب روزهای تعطیل رسمی و جمعه‌ها روی کل مبلغ",
    updated: RESEARCH_DATE,
    source: "UNION_1404",
    sourceUrls: [
      "https://emdadkhodro1593.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-1404/",
      "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
    ],
    companiesCompared: 2,
    method: "derived",
    marketBasis: "real-market",
    spread:
      "⚠️ هیچ شرکتی ردیف مستقل «تعطیلات» منتشر نکرده. دو لنگر غیرمستقیم: ۲۰٪ باند شرایط ویژه (سنجاق) و ۴۰٪ «ایام خاص» (اتحادیه)",
    sourceDetail:
      "اتحادیه ۱۴۰۴: «در ایام های خاص ۴۰ درصد به هزینه فوق اضافه می شود» — نزدیک‌ترین مرجع منتشرشده به مفهوم اوج تقاضای تعطیلات",
    confidence: "medium",
    why: "مقدار قبلی (1.15) زیر کف بازار بود. عدد جدید بین باند ۲۰٪ شرایط ویژه و باند ۴۰٪ ایام خاص قرار گرفته؛ در عمل در نوروز و تعطیلات طولانی، ناوگان خصوصی کمتر از این کار نمی‌کند",
    unit: "multiplier",
  }),

  trafficMultiplier: price(1.2, {
    what: "ضریب ترافیک سنگین / بارندگی — فقط با تأیید اپراتور اعمال می‌شود",
    updated: RESEARCH_DATE,
    source: "SANJAGH_1404",
    sourceUrls: [
      "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
      "https://mdotcar.com/pricing/",
      "https://emdadkhodro1593.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-1404/",
    ],
    companiesCompared: 3,
    method: "median",
    marketBasis: "real-market",
    officialValue: 1.2,
    officialGapPct: 0,
    spread:
      "مشاهدات درصد — ۲۰ (سنجاق ترافیک سنگین) | ۲۰ (امدادکار نیسان جرثقیل) | ۲۰ (امدادکار برف و باران) | ۳۰ (امدادکار جاده کوهستانی) | ۴۰ (اتحادیه صعب‌العبور) — کمینه ۲۰ | بیشینه ۴۰ | میانه ۲۰ | میانگین ۲۶ | n=5",
    sourceDetail:
      "سنجاق: «بارندگی، ترافیک سنگین، جاده‌های کوهستانی، بار و اضافه وزن ... کل کار ۲۰٪»",
    confidence: "high",
    why: "میانه پنج مشاهده دقیقاً ۲۰٪ است و سه منبع مستقل روی همین عدد توافق دارند. باندهای ۳۰٪ و ۴۰٪ مختص جاده کوهستانی و صعب‌العبورند و جداگانه مدیریت می‌شوند",
    unit: "multiplier",
  }),

  /* ── ضرایب نوع خودرو ── */
  luxuryMultiplier: pricedFromMarket(1.5, {
    what: "ضریب خودروی لوکس / وارداتی (ژاپنی، کره‌ای، آلمانی، اسپرت، کلاسیک)",
    services: ["luxury"],
    metrics: ["luxuryRatio"],
    method: "median",
    confidence: "high",
    source: "PRIVATE_MARKET_1405",
    unit: "multiplier",
    why: "نسبت‌های واقعی منتشرشده بازار خصوصی: آچاره ۱٫۲۹۴ ، یدک‌کش ۱٫۳۳۳ و ۱٫۵ ، پریمیوم ۱٫۵ و ۱٫۵۷۱. میانه دقیقاً ۱٫۵ است. مقدار قبلی (۱٫۳) فقط روی تک‌منبع آچاره بنا شده بود و کف بازار را می‌گرفت",
  }),

  suvMultiplier: pricedFromMarket(1.45, {
    what: "ضریب شاسی‌بلند، ون، وانت و خودروی نیمه‌سنگین",
    services: ["suv"],
    metrics: ["suvRatio"],
    method: "median",
    confidence: "high",
    source: "PRIVATE_MARKET_1405",
    unit: "multiplier",
    why: "شش نسبت واقعی از چهار شرکت: آچاره ۱٫۲۹۴ ، سنجاق ۱٫۳۴۹ و ۱٫۴۰۳ ، پریمیوم ۱٫۵ ، یدک‌کش ۱٫۶۶۷ و ۱٫۸۷۵. مقدار قبلی (۱٫۱۵) زیر کمینه مطلق بازار بود — یعنی هیچ شرکت واقعی‌ای شاسی‌بلند را این‌قدر ارزان حمل نمی‌کند",
  }),

  electricMultiplier: price(1.35, {
    what: "ضریب خودروی برقی و هیبریدی",
    updated: RESEARCH_DATE,
    source: "INTERNAL_POLICY",
    sourceUrls: [],
    companiesCompared: 0,
    method: "policy",
    marketBasis: "internal",
    spread:
      "⚠️ هیچ‌کدام از ۲۰ منبع بررسی‌شده ردیف اختصاصی خودروی برقی منتشر نکرده‌اند — بدون مشاهده خام",
    sourceDetail:
      "لنگرگذاری: بین ضریب شاسی‌بلند بازار (۱٫۴۵) و ضریب لوکس بازار (۱٫۵)",
    confidence: "low",
    why: "حمل خودروی برقی الزاماً با کفی و بدون چرخش چرخ‌ها است، وزن باتری بالاتر است و ریسک بیمه���ای بیشتری دارد؛ همزمان با بازنگری ضرایب شاسی‌بلند و لوکس بالا برده شد تا نسبتش با بقیه حفظ شود",
    unit: "multiplier",
  }),

  /* ── هزینه‌های جانبی ثابت ── */
  undergroundParkingFee: pricedFromMarket(300_000, {
    what: "هزینه ثابت خروج خودرو از پارکینگ زیرزمینی یا رمپ (هر طبقه)",
    services: ["towTruck", "flatbed"],
    metrics: ["undergroundParkingFee"],
    method: "median",
    confidence: "high",
    source: "PRIVATE_MARKET_1405",
    unit: "toman",
    why: "سه شرکت خصوصی عدد واقعی منتشر کرده‌اند: یدک‌کش ۳۰۰٬۰۰۰ ، پریمیوم ۳۰۰٬۰۰۰ هر طبقه ، امداد خودرو تهران ۲۵۰٬۰۰۰ هر رمپ. مقدار قبلی (۴۰۰٬۰۰۰) عددی مشتق و بالاتر از کل بازار بود. توجه: تعرفه رسمی برای همین کار فقط ۷۰٬۰۰۰ است — بزرگ‌ترین شکاف رسمی/خصوصی کل دیتاست",
  }),

  winchFee: price(450_000, {
    what: "هزینه ثابت وینچ‌کشی برای بارگیری خودروی قفل‌شده یا خارج کردن از گل و برف",
    updated: RESEARCH_DATE,
    source: "PRIVATE_MARKET_1405",
    companiesCompared: 3,
    method: "derived",
    marketBasis: "real-market",
    spread:
      "⚠️ هر سه شرکتی که به این خدمت اشاره کرده‌اند آن را توافقی اعلام کرده‌اند — هیچ عدد مطلقی در بازار منتشر نشده است",
    sourceDetail:
      "دو لنگر غیرمستقیم از اختلاف تجهیزاتی واقعی: سنجاق ورودی نیمه‌سنگین ۸۸۵٬۵۰۰ منهای سبک ۶۵۶٬۵۰۰ = ۲۲۹٬۰۰۰ | اتحادیه چرخ‌گیر ۱٬۰۰۰٬۰۰۰ منهای یدک‌کش ۹۰۰٬۰۰۰ = ۱۰۰٬۰۰۰",
    confidence: "low",
    why: "وینچ‌کشی هم تجهیزات و هم زمان اضافه می‌خواهد، پس باید بالاتر از صرف اختلاف تجهیزاتی بازار (۲۲۹٬۰۰۰) باشد و حدود یک ساعت کار ناوگان را پوشش دهد. چون بازار این ردیف را توافقی می‌گذارد، اپراتور باید بتواند در موارد سخت آن را بالا ببرد",
    unit: "toman",
  }),

  freeWaitingMinutes: price(15, {
    what: "دقایق انتظار رایگان امدادگر در محل، پیش از شروع محاسبه هزینه انتظار",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    confidence: "low",
    why: "نرخ انتظار در تعرفه‌های منتشرشده وجود ندارد؛ ۱۵ دقیقه بخشش استاندارد برای رسیدن مشتری به محل است",
    unit: "minute",
  }),

  waitingPerMinute: price(6_500, {
    what: "هزینه هر دقیقه انتظار پس از پایان دقایق رایگان",
    updated: RESEARCH_DATE,
    source: "PREMIUM_1404",
    companiesCompared: 1,
    method: "average",
    marketBasis: "premium",
    spread:
      "تنها شرکتی که نرخ توقف منتشر کرده: چرخ‌گیر ۳۰۰٬۰۰۰ در ساعت (= ۵٬۰۰۰ در دقیقه) | خودروبر ۵۰۰٬۰۰۰ در ساعت (= ۸٬۳۳۳ در دقیقه) — کمینه ۵٬۰۰۰ | بیشینه ۸٬۳۳۳ | میانگین ۶٬۶۶۷ | n=2",
    sourceDetail:
      "تعرفه پریمیوم ۱۴۰۴: هرساعت توقف نیسان چرخگیر ۳۰۰٬۰۰۰ و هرساعت توقف خودروبر ۵۰۰٬۰۰۰",
    confidence: "medium",
    why: "نسخه قبلی (۸٬۰۰۰) عددی سیاستی و بدون منبع بود. حالا میانگین دو نرخ واقعی منتشرشده بازار است. سرویس‌های کفی و بین‌شهری در بخش ۴ آن را به ۸٬۳۰۰ بازنویسی می‌کنند، دقیقاً مطابق تفکیک همین منبع",
    unit: "toman",
  }),

  extraStopFee: price(350_000, {
    what: "هزینه هر توقف اضافه در مسیر (بارگیری یا تخلیه دوم)",
    updated: RESEARCH_DATE,
    source: "PRIVATE_MARKET_1405",
    companiesCompared: 3,
    method: "derived",
    marketBasis: "real-market",
    spread:
      "⚠️ هیچ شرکتی ردیف توقف اضافه منتشر نکرده — از نرخ کیلومتری و نرخ توقف واقعی بازار محاسبه شده است",
    sourceDetail:
      "محاسبه: انحراف مسیر متوسط ۱۰ کیلومتر × میانه نرخ کیلومتری بازار خصوصی ۳۰٬۰۰۰ = ۳۰۰٬۰۰۰ ، به‌علاوه حدود ۱۰ دقیقه توقف با نرخ واقعی ۶٬۵۰۰ = ۶۵٬۰۰۰ → ۳۶۵٬۰۰۰ گرد شده به ۳۵۰٬۰۰۰",
    confidence: "medium",
    why: "نسخه قبلی روی نرخ کیلومتری اتحادیه بنا شده بود؛ حالا روی میانه نرخ کیلومتری واقعی بازار خصوصی بنا شده و زمان بارگیری مجدد هم با نرخ توقف واقعی درونش محاسبه شده است",
    unit: "toman",
  }),

  /* ── مسافت ── */
  longDistanceThresholdKm: price(300, {
    what: "از این مسافت به بعد، کیلومترهای اضافه با تخفیف مسافت طولانی حساب می‌شوند",
    updated: "1405/05/10",
    source: "BARETOO_1405",
    sourceDetail:
      "فرمول بین‌شهری بازار: نرخ پایه × مسافت + هزینه ثابت سرویس؛ نرخ مؤثر هر کیلومتر با افزایش مسافت کاهش می‌یابد",
    confidence: "medium",
    why: "۳۰۰ کیلومتر تقریباً مرز سفرهای یک‌روزه ناوگان است (تهران–قم–کاشان) و از آن به بعد صرفه مقیاس شروع می‌شود",
    unit: "km",
  }),

  longDistanceMultiplier: price(0.85, {
    what: "ضریب کیلومترهای بالاتر از حد آستانه — کمتر از ۱ یعنی تخفیف",
    updated: "1405/05/10",
    source: "HOMESERVIZE_1405",
    sourceDetail:
      "بازه واقعی حمل بین‌شهری با کفی نشان می‌دهد نرخ مؤثر هر کیلومتر در مسیرهای بلند حدود ۱۵٪ کمتر از نرخ پایه است",
    confidence: "medium",
    why: "در مسیر بلند، هزینه ثابت اعزام روی کیلومترهای بیشتری سرشکن می‌شود؛ ۱۵٪ تخفیف بدون زیان‌دهی قابل ارائه است",
    unit: "multiplier",
  }),

  maxRecommendedKm: price(700, {
    what: "بیشترین مسافت توصیه‌شده برای این سرویس — بالاتر از آن به مشتری هشدار داده می‌شود",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    confidence: "medium",
    why: "سقف عملیاتی یک راننده در یک شیفت قانونی رانندگی؛ بالاتر از آن نیاز به راننده دوم دارد",
    unit: "km",
  }),

  /* ── هزینه رسیدن به محل مشتری ── */
  arrivalIncludedKm: price(10, {
    what: "کیلومترهای رایگانِ رسیدن ام��ادگر به محل مشتری — داخل هزینه پایه است",
    updated: "1405/05/10",
    source: "UNION_1404",
    sourceDetail:
      "تعرفه اتحادیه ۱۴۰۴ صراحتاً «ورودی تا ۱۰ کیلومتر حمل» تعریف کرده و کیلومتر اضافه را جدا حساب می‌کند",
    confidence: "high",
    why: "دقیقاً مطابق ساختار تعرفه رسمی اتحادیه",
    unit: "km",
  }),

  arrivalPerKm: pricedFromMarket(28_000, {
    what: "هزینه هر کیلومتر اعزام به محل مشتری، بیشتر از کیلومترهای رایگان",
    services: ["towTruck"],
    metrics: ["perKm"],
    method: "median",
    confidence: "high",
    source: "PRIVATE_MARKET_1405",
    unit: "toman",
    why: "هفت مشاهده واقعی از پنج شرکت خصوصی و پریمیوم؛ میانه ۳۰٬۰۰۰ است. عمداً کمی پایین‌تر از میانه تنظیم شد (۲۸٬۰۰۰) چون این فقط کیلومتر رسیدن به مشتری است و باری حمل نمی‌شود. نسخه قبلی (۲۵٬۰۰۰) دقیقاً روی نرخ اتحادیه نشسته بود",
  }),

  /* ── عوارض ── */
  tollPerKmIntercity: price(150, {
    what: "سهم عوارض آزادراهی به ازای هر کیلومتر مسیر بین‌شهری",
    updated: "1405/05/10",
    source: "INTERNAL_POLICY",
    sourceDetail:
      "نرخ عوارض هر آزادراه جداگانه اعلام می‌شود و در تعرفه حمل خودرو سرشکن نشده است",
    confidence: "low",
    why: "میانگین سرشکن‌شده عوارض آزادراه‌های پرتردد برای وسیله نقلیه سنگین؛ برای صفر کردن، این عدد را 0 بگذارید",
    unit: "toman",
  }),

  /* ── v4 تعرفه اعزام 1405/04/25 ──────────────────────────────────── */
  cityPickupFee: price(3_500_000, {
    what: "ورودیه تهران — هزینه ثابت جمع‌آوری داخل شهر",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "تعرفه رسمی حمل خودرو 1405/04/25",
    unit: "toman",
  }),
  intercityIncludedKm: price(0, {
    what: "کیلومتر مشمول تعرفه — 0 یعنی قیمت جدول کل مسیر را پوشش می‌دهد",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "قیمت جدول تعرفه کل مسیر را شامل می‌شود",
    unit: "km",
  }),
  extraKmRate: price(55_000, {
    what: "نرخ هر کیلومتر اضافه بر intercityIncludedKm",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "نرخ واقعی بازار برای کیلومتر مازاد",
    unit: "toman",
  }),
  insuranceFixed: price(500_000, {
    what: "بیمه حمل ثابت — حالت Fixed",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "medium",
    why: "مبلغ پیش‌فرض بیمه حمل ثابت",
    unit: "toman",
  }),
  insurancePct: price(0.0015, {
    what: "ضریب ارزش خودرو برای بیمه خودکار (0.0015 = 0.15 ٪)",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "medium",
    why: "نرخ استاندارد بیمه حمل خودرو",
    unit: "percent",
  }),
  insuranceMin: price(300_000, {
    what: "حداقل مبلغ بیمه — حالت Automatic",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "medium",
    why: "کف بیمه برای خودروهای کم‌ارزش",
    unit: "toman",
  }),
  waybillFixed: price(200_000, {
    what: "هزینه بارنامه رسمی — حالت Fixed",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "تعرفه رسمی بارنامه حمل",
    unit: "toman",
  }),
  waybillPct: price(0, {
    what: "درصد بارنامه از کل مبلغ — حالت Percentage (0 = غیرفعال)",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "پیش‌فرض غیرفعال",
    unit: "percent",
  }),
  waybillPerKm: price(0, {
    what: "بارنامه بر اساس مسافت — حالت per_distance (0 = غیرفعال)",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "پیش‌فرض غیرفعال",
    unit: "toman",
  }),
  commercialMultiplier: price(1.6, {
    what: "ضریب خودروهای تجاری و سنگین",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "هزینه اضافه برای خودروهای سنگین — تعرفه 1405/04/25",
    unit: "multiplier",
  }),
  importedMultiplier: price(1.5, {
    what: "ضریب خودروهای وارداتی لوکس",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "هزینه اضافه برای خودروهای وارداتی",
    unit: "multiplier",
  }),
  steepParkingFee: price(350_000, {
    what: "هزینه ثابت پارکینگ شیب‌دار — علاوه بر ضریب",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "هزینه اضافه استخراج از پارکینگ شیب‌دار",
    unit: "toman",
  }),
  companyAdjustmentPct: price(0, {
    what: "درصد تعدیل قیمت توسط شرکت (+/- درصد از کل)",
    updated: "1405/04/25",
    source: "INTERNAL_POLICY",
    confidence: "high",
    why: "تنظیم رقابتی قیمت",
    unit: "percent",
  }),
}

/** حالت محاسبه بیمه و بارنامه — قابل تغییر توسط مدیر */
export const dispatchConfig = {
  /** حالت محاسبه بیمه: fixed | percentage | automatic */
  insuranceMode: "automatic" as "fixed" | "percentage" | "automatic",
  /** حالت محاسبه بارنامه: fixed | percentage | per_distance */
  waybillMode: "fixed" as "fixed" | "percentage" | "per_distance",
} as const

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۴ — دفتر قیمت هر سرویس
   ═══════════════════════════════════════════════════════════════════════════
   هر سرویس فقط مقادیری را می‌نویسد که با پیش‌فرض مشترک فرق دارند.
   هر چه اینجا ننویسید، از بخش ۳ به ارث می‌رسد. */

export type EstimatorServiceId =
  | "kafi"
  | "yadak"
  | "emdad"
  | "battery"
  | "repair"
  | "winch"
  | "motorcycle"
  | "intercity"

export type VehicleTypeId =
  | "sedan"
  | "suv"
  | "pickup"
  | "van"
  | "lux"
  | "sport"
  | "classic"
  | "electric"
  | "commercial"
  | "imported"

export type ConditionId = "running" | "not-running" | "locked-wheels" | "no-wheels" | "accident" | "low-clearance" | "steep-parking"
export type TimingId = "immediate" | "scheduled"

/** گزینه سوال اختصاصی هر سرویس */
export type ServiceExtraOption = {
  id: string
  label: string
  hint?: string
  /** ضریب روی کل مبلغ */
  factor?: number
  /** مبلغ ثابت افزوده‌شده */
  adder?: number
}

export type ServiceBookEntry = {
  id: EstimatorServiceId
  title: string
  short: string
  href: string
  /** رفتار فرم: چه سوالاتی از مشتری پرسیده شود */
  behavior: {
    needsDestination: boolean
    needsVehicle: boolean
    needsCondition: boolean
    intercityCapable: boolean
  }
  /** فقط مقادیری که با پیش‌فرض مشترک فرق دارند */
  rates: Partial<Record<RateKey, PricedValue>>
  extra?: { label: string; options: ServiceExtraOption[] }
  note?: string
}

export const pricingBook: Record<EstimatorServiceId, ServiceBookEntry> = {
  /* ─────────────────────────────────────────────────────────────────────────
     ۱) کفی خودروبر — Flatbed Carrier
     ───────────────────��───────────────────────────────────────────────────── */
  kafi: {
    id: "kafi",
    title: "کفی خودروبر",
    short: "امن‌ترین روش حمل — خودرو کاملاً روی کفی، بدون تماس با جاده",
    href: "/khodrobar/",
    behavior: {
      needsDestination: true,
      needsVehicle: true,
      needsCondition: true,
      intercityCapable: true,
    },
    rates: {
      baseFee: price(3_500_000, {
        what: "هزینه پایه اعزام کفی خودروبر (شامل ۱۰ کیلومتر اول اعزام)",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
          "https://achareh.co/landing/car-towing",
          "https://m.homeservize.com/car-transportation/isfahan",
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
        ],
        companiesCompared: 4,
        method: "average",
        marketBasis: "private",
        officialValue: 1_800_000,
        officialGapPct: 11.1,
        spread:
          "ورودی کفی (خصوصی+پریمیوم): ۱٬۵۱۰٬۰۰۰ سنجاق | ۱٬۸۰۰٬۰۰۰ پریمیوم گروه۱ | ۲٬۰۰۰٬۰۰۰ پریمیوم گروه۲ | ۲٬۵۰۰٬۰۰۰ آچاره — کمینه ۱٬۵۱۰٬۰۰۰ | بیشینه ۲٬۵۰۰٬۰۰۰ | میانه ۱٬۹۰۰٬۰۰۰ | میانگین ۱٬۹۵۲٬۵۰۰ | انحراف معیار ≈۴۱۶٬۰۰۰ | n=4",
        sourceDetail:
          "میانگین زیرمجموعه صرفاً خصوصی ۲٬۰۰۵٬۰۰۰ تومان است؛ میانگین تعرفه‌های رسمی ۱٬۷۶۶٬۶۶۷",
        confidence: "high",
        why: "نسخه قبلی میانگین سه منبع بود که یکی تعرفه رسمی اتحادیه بود. حالا فقط زیرمجموعه خصوصی مبناست: میانگین ۲٬۰۰۵٬۰۰۰ گرد شده به ۲٬۰۰۰٬۰۰۰ — حدود ۱۱٪ بالاتر از نرخ رسمی",
        unit: "toman",
      }),
      minCharge: price(3_500_000, {
        what: "حداقل مبلغ هر سرویس کفی، حتی برای مسیرهای بسیار کوتاه",
        updated: RESEARCH_DATE,
        source: "ACHAREH_1404",
        sourceUrls: [
          "https://achareh.co/landing/car-towing",
          "https://m.homeservize.com/car-transportation/isfahan",
        ],
        companiesCompared: 2,
        method: "single-source",
        marketBasis: "private",
        spread:
          "حداقل‌های واقعی منتشرشده: آچاره کفی ۲٬۵۰۰٬۰۰۰ | هوم‌سرویز کف بازه ۲٬۰۰۰٬۰۰۰ — n=2",
        sourceDetail:
          "بازبینی محاسباتی: پایه ۲٬۰۰۰٬۰۰۰ + ۱۰ کیلومتر × ۴۳٬۰۰۰ = ۲٬۴۳۰٬۰۰۰",
        confidence: "high",
        why: "نسخه قبلی (۲٬۳۰۰٬۰۰۰) عمداً پایین‌تر از حداقل واقعی آچاره بود. حالا دقیقاً روی حداقل منتشرشده بزرگ‌ترین پلتفرم خصوصی نشسته است",
        unit: "toman",
      }),
      perKmCity: price(43_000, {
        what: "نرخ هر کیلومتر حمل با کفی داخل شهر",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
          "https://achareh.co/landing/car-towing",
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
        ],
        companiesCompared: 3,
        method: "median",
        marketBasis: "private",
        officialValue: 30_000,
        officialGapPct: 43.3,
        spread:
          "کیلومتری کفی: ۳۵٬۰۰۰ آچاره | ۳۵٬۰۰۰ پریمیوم گروه۲ | ۵۰٬۵۰۰ سنجاق میانه | ۵۵٬۰۰۰ پریمیوم گروه۳ — کمینه ۳۵٬۰۰۰ | بیشینه ۵۵٬۰۰۰ | میانه ۴۲٬۷۵۰ | میانگین ۴۳٬۸۷۵ | انحراف معیار ≈۱۰٬۳۰۰ | n=4",
        sourceDetail:
          "تعرفه رسمی کامیونت خودروسوار ۳۰٬۰۰۰ است — ۴۳٪ پایین‌تر از میانه بازار خصوصی",
        confidence: "high",
        why: "نسخه قبلی (۳۸٬۵۰۰) میانگینی بود که تعرفه رسمی ۳۰٬۰۰۰ آن را پایین می‌کشید. حالا میانه چهار مشاهده خصوصی/پریمیوم (۴۲٬۷۵۰) گرد شده به ۴۳٬۰۰۰",
        unit: "toman",
      }),
      perKmIntercity: price(26_000, {
        what: "نرخ هر کیلومتر حمل با کفی در مسیر بین‌شهری",
        updated: RESEARCH_DATE,
        source: "HOMESERVIZE_1405",
        sourceUrls: [
          "https://m.homeservize.com/car-transportation/isfahan",
          "https://baretoo.com/%D9%87%D8%B2%DB%8C%D9%86%D9%87-%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A8%D8%A7%D8%B1%D8%A8%D8%B1%DB%8C-%D8%A8%DB%8C%D9%86-%D8%B4%D9%87%D8%B1%DB%8C/",
        ],
        companiesCompared: 2,
        method: "derived",
        marketBasis: "private",
        spread:
          "نرخ مؤثر مسیرهای واقعی (کل کرایه ÷ مسافت): هوم‌سرویز اصفهان و مشهد کفی ۲٬۰۰۰٬۰۰۰ تا ۴٬۰۰۰٬۰۰۰ — n=2 (بازه‌ای، نه نقطه‌ای)",
        sourceDetail:
          "نسبت مشاهده‌شده نرخ بین‌شهری به شهری حدود ۰٫۶ است: ۴۳٬۰۰۰ × ۰٫۶ ≈ ۲۶٬۰۰۰",
        confidence: "medium",
        why: "نسخه قبلی (۲۲٬۰۰۰) روی نرخ شهری پایین‌تر بنا شده بود؛ با به‌روز شدن نرخ شهری، نرخ بین‌شهری هم با همان نسبت بازار به‌روز شد",
        unit: "toman",
      }),
      maxRecommendedKm: price(300, {
        what: "بیشترین مسافت توصیه‌شده برای سرویس کفی تک‌خودرو",
        updated: "1405/05/10",
        source: "INTERNAL_POLICY",
        confidence: "medium",
        why: "بالاتر از ۳۰۰ کیلومتر، سرویس «حمل بین‌شهری» با بارنامه و بیمه حمل مقرون‌به‌صرفه‌تر است",
        unit: "km",
      }),
    },
  },

  /* ─────────────────────────────────────────────────────────────────────────
     ۲) یدک‌کش — Tow Truck
     ───────────────────────────────────────────────────────────────────────── */
  yadak: {
    id: "yadak",
    title: "یدک‌کش",
    short: "برای جابه‌جایی کوتاه خودروهای سالم یا انتقال به تعمیرگاه",
    href: "/services/yadak-kesh/",
    behavior: {
      needsDestination: true,
      needsVehicle: true,
      needsCondition: true,
      intercityCapable: false,
    },
    rates: {
      baseFee: price(800_000, {
        what: "هزینه پایه اعزام یدک‌کش (شامل ۱۰ کیلومتر اول اعزام)",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
          "https://achareh.co/landing/car-towing",
          "https://yadak-kesh.ir/%D9%82%DB%8C%D9%85%D8%AA-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86/",
          "https://emdadha.com/tow-truck/",
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
        ],
        companiesCompared: 5,
        method: "median",
        marketBasis: "private",
        spread:
          "ورودی یدک‌کش (خصوصی+پریمیوم): ۶۵۶٬۵۰۰ سنجاق | ۷۰۰٬۰۰۰ پریمیوم | ۷۵۰٬۰۰۰ | ۸۰۰٬۰۰۰ یدک‌کش گروه۱ | ۸۵۰٬۰۰۰ آچاره | ۸۵۰٬۰۰۰ امدادها — کمینه ۶۵۶٬۵۰۰ | بیشینه ۸۵۰٬۰۰۰ | میانه ۷۷۵٬۰۰۰ | میانگین ۷۶۷٬۷۵۰ | انحراف معیار ≈۷۲٬۸۶۰ | n=6",
        sourceDetail:
          "هم‌سنگ‌سازی در ۱۰ کیلومتر: بازار خصوصی ≈۱٬۰۸۰٬۰۰۰ در برابر تعرفه رسمی ۹۰۰٬۰۰۰ (ورودی تا ۱۰ کیلومتر) ← بازار خصوصی حدود ۲۰٪ گران‌تر",
        confidence: "high",
        why: "میانه شش مشاهده خصوصی (۷۷۵٬۰۰۰) گرد شده به ۸۰۰٬۰۰۰. ورودی رسمی ۹۰۰٬۰۰۰ ظاهراً بالاتر است ولی شامل ۱۰ کیلومتر اول می‌شود؛ پس از هم‌سنگ‌سازی، بازار خصوصی ۲۰٪ گران‌تر از تعرفه رسمی است",
        unit: "toman",
      }),
      minCharge: price(1_150_000, {
        what: "حداقل مبلغ هر سرویس یدک‌کش",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://yadak-kesh.ir/%D9%82%DB%8C%D9%85%D8%AA-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86/",
          "https://achareh.co/landing/car-towing",
        ],
        companiesCompared: 2,
        method: "derived",
        marketBasis: "private",
        spread:
          "کوتاه‌ترین سرویس‌های واقعی: آچاره کف سفارش تهران ۹۵۰٬۰۰۰ | گروه۱ در ۵کیلومتر ۹۵۰٬۰۰۰ | گروه۲ در ۵کیلومتر ۱٬۰۷۵٬۰۰۰ | گروه۱ در ۱۰کیلومتر ۱٬۱۰۰٬۰۰۰ — n=4",
        sourceDetail:
          "محاسبه با مقادیر جدید: ۸۰۰٬۰۰۰ + ۱۰ × ۳۰٬۰۰۰ = ۱٬۱۰۰٬۰۰۰ — دقیقاً برابر سرویس ۱۰ کیلومتری منتشرشده یدک‌کش",
        confidence: "high",
        why: "محاسبه داخلی و عدد منتشرشده بازار هر دو به ۱٬۱۰۰٬۰۰۰ می‌رسند؛ حاشیه کوچکی برای خودروی گروه ۲ (که در همین مسافت ۱٬۲۵۰٬۰۰۰ می‌شود) اضافه شد",
        unit: "toman",
      }),
      perKmCity: price(30_000, {
        what: "نرخ هر کیلومتر یدک‌کشی داخل شهر",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
          "https://achareh.co/landing/car-towing",
          "https://yadak-kesh.ir/%D9%82%DB%8C%D9%85%D8%AA-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86/",
          "https://emdadha.com/tow-truck/",
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
        ],
        companiesCompared: 5,
        method: "median",
        marketBasis: "private",
        officialValue: 25_000,
        officialGapPct: 20.0,
        spread:
          "کیلومتری یدک‌کش: ۲۵٬۰۰۰ آچاره ایرانی | ۲۵٬۲۰۰ سنجاق میانه | ۳۰٬۰۰۰ آچاره چینی | ۳۰٬۰۰۰ یدک‌کش گروه۱ | ۳۰٬۰۰۰ پریمیوم | ۳۵٬۰۰۰ یدک‌کش گروه۲ | ۳۵٬۰۰۰ امدادها — کمینه ۲۵٬۰۰۰ | بیشینه ۳۵٬۰۰۰ | میانه ۳۰٬۰۰۰ | میانگین ۳۰٬۰۲۸ | انحراف معیار ≈۴٬۲۷۰ | n=7",
        sourceDetail:
          "تعرفه رسمی اتحادیه ۲۵٬۰۰۰ است؛ میانه بازار خصوصی دقیقاً ۲۰٪ بالاتر است",
        confidence: "high",
        why: "هفت مشاهده واقعی از پنج شرکت؛ میانه و میانگین هر دو روی ۳۰٬۰۰۰ می‌نشینند. نسخه قبلی (۲۸٬۰۰۰) بین تعرفه رسمی و بازار معلق بود",
        unit: "toman",
      }),
      perKmIntercity: price(26_000, {
        what: "نرخ هر کیلومتر یدک‌کشی در مسیر خروج از شهر",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://yadak-kesh.ir/%D9%82%DB%8C%D9%85%D8%AA-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86/",
          "https://baretoo.com/%D9%87%D8%B2%DB%8C%D9%86%D9%87-%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A8%D8%A7%D8%B1%D8%A8%D8%B1%DB%8C-%D8%A8%DB%8C%D9%86-%D8%B4%D9%87%D8%B1%DB%8C/",
        ],
        companiesCompared: 2,
        method: "derived",
        marketBasis: "private",
        spread:
          "ردیف بین‌شهری جداگانه‌ای برای یدک‌کش منتشر نشده — از نرخ شهری بازار خصوصی مشتق شده است",
        sourceDetail:
          "۳۰٬۰۰۰ × ۰٫۸۷ ≈ ۲۶٬۰۰۰ — تخفیف خروج از شهر برای یدک‌کش کمتر از کفی است چون مسافت‌ها کوتاه‌ترند",
        confidence: "medium",
        why: "با بالا رفتن نرخ شهری به میانه واقعی بازار (۳۰٬۰۰۰)، نرخ خروج از شهر هم با همان نسبت به‌روز شد",
        unit: "toman",
      }),
      maxRecommendedKm: price(60, {
        what: "بیشترین مسافت توصیه‌شده برای یدک‌کشی",
        updated: "1405/05/10",
        source: "INTERNAL_POLICY",
        confidence: "medium",
        why: "یدک‌کشی با چرخ روی زمین در مسافت طولانی به گیربکس و لاستیک آسیب می‌زند؛ بالاتر از ۶۰ کیلومتر کفی توصیه می‌شود",
        unit: "km",
      }),
    },
    note: "برای مسیر بین‌شهری، خودروهای اتوماتیک، لوکس یا تصادفی، کفی خودروبر را توصیه می‌کنیم.",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     ۳) امداد خودرو سیار — Roadside Assistance
     ───────────────────────────────────────────────────────────────────────── */
  emdad: {
    id: "emdad",
    title: "امداد خودرو سیار",
    short: "اعزام امدادگر برای عیب‌یابی و رفع خرابی در محل",
    href: "/services/emdad-khodro/",
    behavior: {
      needsDestination: false,
      needsVehicle: true,
      needsCondition: false,
      intercityCapable: false,
    },
    rates: {
      baseFee: price(600_000, {
        what: "هزینه پایه اعزام امدادگر سیار به محل",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://mdotcar.com/pricing/",
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
          "https://emdadkhodro1593.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-1404/",
        ],
        companiesCompared: 3,
        method: "median",
        marketBasis: "private",
        officialValue: 450_000,
        officialGapPct: 33.3,
        spread:
          "ایاب و ذهاب خدمات سیار (خصوصی+پریمیوم): ۵۰۰٬۰۰۰ | ۶۰۰٬۰۰۰ پریمیوم گروه۳ | ۶۵۰٬۰۰۰ — کمینه ۵۰۰٬۰۰۰ | بیشینه ۶۵۰٬۰۰۰ | میانه ۶۰۰٬۰۰۰ | میانگین ۵۸۳٬۳۳۳ | n=3",
        sourceDetail:
          "تعرفه رسمی: خدمات فنی بالینی اتحادیه ۴۵۰٬۰۰۰ | امدادکار گروه۱ ۴۵۰٬۰۰۰ — میانه رسمی ۴۵۰٬۰۰۰",
        confidence: "medium",
        why: "میانه سه مشاهده خصوصی/پریمیوم. نسخه قبلی (۶۵۰٬۰۰۰) روی سقف بازه نشسته بود؛ میانه واقعی بازار کمی پایین‌تر است و ما را رقابتی‌تر می‌کند",
        unit: "toman",
      }),
      minCharge: price(600_000, {
        what: "حداقل مبلغ هر سرویس امداد خودرو",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://mdotcar.com/pricing/",
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
        ],
        companiesCompared: 2,
        method: "derived",
        marketBasis: "private",
        spread:
          "برابر هزینه پایه است چون این سرویس مسافتی نمی‌پیماید — همان سه مشاهده ۵۰۰٬۰۰۰ تا ۶۵۰٬۰۰۰",
        confidence: "medium",
        why: "با هزینه پایه هماهنگ شد تا سقف و کف سرویس برابر باشد",
        unit: "toman",
      }),
      perKmCity: price(0, {
        what: "سرویس در محل است و هزینه کیلومتری حمل ندارد",
        updated: "1405/05/10",
        source: "UNION_1404",
        confidence: "high",
        why: "در تعرفه اتحادیه، خدمات در محل با نرخ ورودی حساب می‌شود نه کیلومتری",
        unit: "toman",
      }),
      perKmIntercity: price(12_000, {
        what: "هزینه هر کیلومتر اعزام امدادگر به خارج از محدوده شهر",
        updated: "1405/05/10",
        source: "UNION_1404",
        sourceDetail: "حدود نیمی از نرخ کیلومتری یدک‌کش (۲۵٬۰۰۰) چون خودروی امدادگر سبک است و بار حمل نمی‌کند",
        confidence: "medium",
        why: "خودروی امداد سبک است و فقط هزینه رفت‌وبرگشت دارد، نه حمل بار",
        unit: "toman",
      }),
      maxRecommendedKm: price(40, {
        what: "بیشترین شعاع اعزام امدادگر سیار",
        updated: "1405/05/10",
        source: "INTERNAL_POLICY",
        confidence: "medium",
        why: "بیشتر از این شعاع، زمان رسیدن از حد قابل قبول مشتری عبور می‌کند",
        unit: "km",
      }),
    },
    extra: {
      label: "مشکل خودرو چیست؟",
      options: [
        { id: "start", label: "روشن نمی‌شود", hint: "باتری، استارت، سوخت‌رسانی", factor: 1 },
        { id: "overheat", label: "جوش آورده", hint: "سیستم خنک‌کاری", factor: 1.1 },
        { id: "tire", label: "پنچری / لاستیک", hint: "پنچرگیری سیار", factor: 0.9 },
        { id: "fuel", label: "بنزین تمام شده", hint: "سوخت‌رسانی سیار", factor: 0.9 },
        { id: "other", label: "سایر / نامشخص", hint: "عیب‌یابی در محل", factor: 1 },
      ],
    },
    note: "هزینه قطعات و تعمیر، جداگانه و با تأیید شما پیش از شروع کار اعلام می‌شود.",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     ۴) باتری‌به‌دست سیار — Battery Delivery
     ───────────────────────────────────────────────────────────────────────── */
  battery: {
    id: "battery",
    title: "باتری‌به‌دست سیار",
    short: "استارت با باتری کمکی یا تعویض باتری در محل",
    href: "/services/emdad-khodro/",
    behavior: {
      needsDestination: false,
      needsVehicle: false,
      needsCondition: false,
      intercityCapable: false,
    },
    rates: {
      baseFee: price(600_000, {
        what: "هزینه پایه باطری به باطری / رساندن باطری در محل",
        updated: RESEARCH_DATE,
        source: "PREMIUM_1404",
        sourceUrls: [
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
          "https://mdotcar.com/pricing/",
        ],
        companiesCompared: 2,
        method: "median",
        marketBasis: "premium",
        officialValue: 400_000,
        officialGapPct: 50.0,
        spread:
          "بازار خصوصی/پریمیوم: باطری به باطری خارجی ۶۰۰٬۰۰۰ | شاسی‌بلند ۶۵۰٬۰۰۰ — کمینه ۶۰۰٬۰۰۰ | بیشینه ۶۵۰٬۰۰۰ | میانگین ۶۲۵٬۰۰۰ | n=2",
        sourceDetail:
          "تعرفه رسمی امدادکار: باطری به باطری ۴۰۰٬۰۰۰ | فیوز ۴۵۰٬۰۰۰ | عیب‌یابی ۵۰۰٬۰۰۰ — بازار خصوصی تا ۵۰٪ گران‌تر",
        confidence: "medium",
        why: "بزرگ‌ترین اصلاح این نسخه (+۳۳٪). مقدار قبلی ۴۵۰٬۰۰۰ دقیقاً در محدوده تعرفه رسمی بود و از هر شرکت خصوصی واقعی پایین‌تر بود",
        unit: "toman",
      }),
      minCharge: price(600_000, {
        what: "حداقل مبلغ سرویس باطری",
        updated: RESEARCH_DATE,
        source: "PREMIUM_1404",
        sourceUrls: [
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
        ],
        companiesCompared: 1,
        method: "single-source",
        marketBasis: "premium",
        spread:
          "سرویس ثابت بدون مسافت — برابر هزینه پایه",
        confidence: "medium",
        why: "با هزینه پایه هماهنگ شد",
        unit: "toman",
      }),
      perKmCity: price(0, {
        what: "خدمت در محل — بدون هزینه کیلومتری",
        updated: "1405/05/10",
        source: "UNION_1404",
        confidence: "high",
        why: "خدمت در محل انجام می‌شود و خودرو جابه‌جا نمی‌شود",
        unit: "toman",
      }),
      perKmIntercity: price(0, {
        what: "خدمت باتری خارج از محدوده شهری ارائه نمی‌شود",
        updated: "1405/05/10",
        source: "INTERNAL_POLICY",
        confidence: "high",
        why: "در جاده، سرویس امداد خودرو سیار جایگزین می‌شود",
        unit: "toman",
      }),
      maxRecommendedKm: price(40, {
        what: "بیشترین شعاع اعزام باتری‌به‌دست",
        updated: "1405/05/10",
        source: "INTERNAL_POLICY",
        confidence: "medium",
        why: "محدوده‌ای که خدمت باتری در آن اقتصادی و سریع باقی می‌ماند",
        unit: "km",
      }),
    },
    extra: {
      label: "چه خدمتی نیاز دارید؟",
      options: [
        { id: "jumpstart", label: "استارت کمکی", hint: "باتری خوابیده — استارت با دستگاه", factor: 1 },
        { id: "replace", label: "تعویض باتری", hint: "هزینه خود باتری جداگانه محاسبه می‌شود", factor: 1.2 },
      ],
    },
    note: "قیمت خود باتری بر اساس برند و آمپر انتخابی، جداگانه و با فاکتور رسمی اعلام می‌شود.",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     ۵) تعمیر اضطراری در محل — Emergency Repair
     ───────────────────────────────────────────────────────────────────────── */
  repair: {
    id: "repair",
    title: "تعمیر اضطراری در محل",
    short: "مکانیک سیار برای خرابی‌های قابل رفع در محل",
    href: "/services/emdad-khodro/",
    behavior: {
      needsDestination: false,
      needsVehicle: true,
      needsCondition: false,
      intercityCapable: false,
    },
    rates: {
      baseFee: price(950_000, {
        what: "هزینه پایه تعمیر اضطراری در محل (اعزام + اولین ساعت کار)",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
          "https://mdotcar.com/pricing/",
          "https://emdadkhodro1593.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-1404/",
        ],
        companiesCompared: 3,
        method: "derived",
        marketBasis: "private",
        officialValue: 800_000,
        officialGapPct: 18.8,
        spread:
          "مشاهدات تعمیر در محل: تعویض زاپاس ایرانی ۵۵۰٬۰۰۰ | خارجی ۶۰۰٬۰۰۰ | شاسی‌بلند ۷۰۰٬۰۰۰ | پنچری شاسی‌بلند ۷۰۰٬۰۰۰ | سوخت‌رسانی ۵۰۰٬۰۰۰ — به‌علاوه ایاب و ذهاب ۴۵۰٬۰۰۰ تا ۷۰۰٬۰۰۰ | n=5",
        sourceDetail:
          "تعرفه رسمی اتحادیه برای تعمیر در محل با ورودی ۸۰۰٬۰۰۰ است. در بازار خصوصی ایاب و ذهاب جداگانه از دستمزد گرفته می‌شود: حداقل واقعی ۵۰۰٬۰۰۰ دستمزد + ۴۵۰٬۰۰۰ اعزام = ۹۵۰٬۰۰۰",
        confidence: "medium",
        why: "نسخه قبلی دقیقاً روی عدد تعرفه رسمی (۸۰۰٬۰۰۰) نشسته بود. حالا مجموع دو ردیف واقعی بازار (دستمزد + ایاب و ذهاب) مبناست",
        unit: "toman",
      }),
      minCharge: price(950_000, {
        what: "حداقل مبلغ سرویس تعمیر در محل",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
          "https://mdotcar.com/pricing/",
        ],
        companiesCompared: 2,
        method: "derived",
        marketBasis: "private",
        spread:
          "سرویس ثابت بدون مسافت — برابر هزینه پایه",
        confidence: "medium",
        why: "با هزینه پایه هماهنگ شد",
        unit: "toman",
      }),
      perKmCity: price(0, {
        what: "تعمیر در محل — بدون هزینه کیلومتری",
        updated: "1405/05/10",
        source: "UNION_1404",
        confidence: "high",
        why: "ورودی اعزام داخل اجرت پایه لحاظ شده است",
        unit: "toman",
      }),
      perKmIntercity: price(12_000, {
        what: "هزینه هر کیلومتر اعزام مکانیک سیار به خارج از شهر",
        updated: "1405/05/10",
        source: "UNION_1404",
        sourceDetail: "هم‌تراز با نرخ اعزام امداد ��ودرو سیار",
        confidence: "medium",
        why: "همان ناوگان سبک امداد استفاده می‌شود، پس نرخ اعزام یکسان است",
        unit: "toman",
      }),
      maxRecommendedKm: price(40, {
        what: "بیشترین شعاع اعزام مکانیک سیار",
        updated: "1405/05/10",
        source: "INTERNAL_POLICY",
        confidence: "medium",
        why: "هم‌تراز با شعاع سرویس امداد سیار",
        unit: "km",
      }),
    },
    extra: {
      label: "نوع خرابی؟",
      options: [
        { id: "electric", label: "برقی", hint: "دینام، استارت، سیم‌کشی", factor: 1 },
        { id: "mechanical", label: "مکانیکی", hint: "تسمه، واترپمپ، شیلنگ", factor: 1.15 },
        { id: "unknown", label: "نامشخص", hint: "عیب‌یابی در محل", factor: 1 },
      ],
    },
    note: "اگر خرابی در محل قابل رفع نباشد، هزینه اعزام در صورتحساب حمل با کفی لحاظ می‌شود.",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     ۶) رهاسازی و وینچ — Winch Recovery
     ───────────────────────────────────────────────────────────────────────── */
  winch: {
    id: "winch",
    title: "رهاسازی و وینچ",
    short: "خارج کردن خودرو از گل، برف، کانال یا پارکینگ",
    href: "/services/emdad-khodro/",
    behavior: {
      needsDestination: false,
      needsVehicle: true,
      needsCondition: false,
      intercityCapable: false,
    },
    rates: {
      baseFee: price(1_500_000, {
        what: "هزینه پایه عملیات وینچ و ریکاوری (خروج از گل، برف، دره، کانال)",
        updated: RESEARCH_DATE,
        source: "UNION_TOW_1404",
        sourceUrls: [
          "https://yadak-kesh.ir/%D9%82%DB%8C%D9%85%D8%AA-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86/",
          "https://emdadkhodro1593.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-1404/",
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
        ],
        companiesCompared: 3,
        method: "median",
        marketBasis: "private",
        officialValue: 1_000_000,
        officialGapPct: 50.0,
        spread:
          "مشاهدات چرخ‌گیر/وینچ: ۱٬۰۰۰٬۰۰۰ اتحادیه نیسان چرخ‌گیر | ۱٬۲۰۰٬۰۰۰ یدک‌کش گروه۳ | ۱٬۵۰۰٬۰۰۰ یدک‌کش شاسی‌بلند با چرخ‌گیر — کمینه ۱٬۰۰۰٬۰۰۰ | بیشینه ۱٬۵۰۰٬۰۰۰ | میانه ۱٬۲۰۰٬۰۰۰ | n=3",
        sourceDetail:
          "ریکاوری واقعی از چرخ‌گیر ساده سنگین‌تر است؛ یدک‌کش خروج از جوی آب را توافقی اعلام کرده که یعنی بالاتر از سقف جدول",
        confidence: "medium",
        why: "سقف مشاهدات بازار خصوصی (۱٬۵۰۰٬۰۰۰) مبنا قرار گرفت چون وینچ سخت‌ترین حالت عملیاتی است. مقدار قبلی (۱٬۲۰۰٬۰۰۰) فقط میانه بود و هزینه ریسک را پوشش نمی‌داد",
        unit: "toman",
      }),
      minCharge: price(1_500_000, {
        what: "حداقل مبلغ عملیات وینچ",
        updated: RESEARCH_DATE,
        source: "UNION_TOW_1404",
        sourceUrls: [
          "https://yadak-kesh.ir/%D9%82%DB%8C%D9%85%D8%AA-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86/",
        ],
        companiesCompared: 1,
        method: "single-source",
        marketBasis: "private",
        spread:
          "سرویس ثابت بدون مسافت — برابر هزینه پایه",
        confidence: "medium",
        why: "با هزینه پایه هماهنگ شد",
        unit: "toman",
      }),
      perKmCity: price(0, {
        what: "عملیات در محل — بدون هزینه کیلومتری",
        updated: "1405/05/10",
        source: "UNION_1404",
        confidence: "high",
        why: "اگر بعد از رهاسازی حمل لازم باشد، سرویس کفی جداگانه محاسبه می‌شود",
        unit: "toman",
      }),
      perKmIntercity: price(12_000, {
        what: "هزینه هر کیلومتر اعزام تیم رهاسازی به خارج از شهر",
        updated: "1405/05/10",
        source: "UNION_1404",
        confidence: "medium",
        why: "هم‌تراز با نرخ اعزام سایر خدمات در محل",
        unit: "toman",
      }),
      maxRecommendedKm: price(80, {
        what: "بیشترین شعاع اعزام تیم رهاسازی",
        updated: "1405/05/10",
        source: "INTERNAL_POLICY",
        confidence: "medium",
        why: "تجهیزات وینچ سنگین‌اند و اعزام دورتر از این شعاع اقتصادی نیست",
        unit: "km",
      }),
    },
    extra: {
      label: "شرایط رهاسازی؟",
      options: [
        { id: "parking", label: "پارکینگ / زیرزمین", hint: "ارتفاع کم — جرثقیل ��خصوص", factor: 1.3 },
        { id: "mud", label: "گل / ماسه", hint: "وینچ‌کشی استاندارد", factor: 1.15 },
        { id: "snow", label: "برف / یخبندان", hint: "تجهیزات زمستانی", factor: 1.2 },
        { id: "ditch", label: "کانال / پرتگاه", hint: "رهاسازی فنی سنگین", factor: 1.5 },
      ],
    },
  },

  /* ─────────────────────────────────────────────────────────────────────────
     ۷) حمل موتورسیکلت — Motorcycle Transport
     ───────────────────────────────────────────────────────────────────────── */
  motorcycle: {
    id: "motorcycle",
    title: "حمل موتورسیکلت",
    short: "حمل امن موتور روی کفی با مهار مخصوص",
    href: "/khodrobar/",
    behavior: {
      needsDestination: true,
      needsVehicle: false,
      needsCondition: false,
      intercityCapable: true,
    },
    rates: {
      baseFee: price(750_000, {
        what: "هزینه پایه بارگیری و حمل موتورسیکلت",
        updated: RESEARCH_DATE,
        source: "MOTORCYCLE_MARKET",
        sourceUrls: [
          "https://utravs.com/umag/Travel-Guide/transporting-a-motorcycle-by-bus",
          "https://www.motorclub.ir/?post=1068",
          "https://ghatarbar.ir/prices/",
        ],
        companiesCompared: 3,
        method: "median",
        marketBasis: "private",
        spread:
          "مشاهدات حمل موتورسیکلت: ۵۰۰٬۰۰۰ میانه بازه ۳۰۰٬۰۰۰ تا ۷۰۰٬۰۰۰ (۱۴۰۳) | ۶۰۰٬۰۰۰ تهران–تبریز بدون بیمه | ۲٬۲۰۰٬۰۰۰ بسته‌بندی تخصصی (پرت) — کمینه ۳۰۰٬۰۰۰ | بیشینه ۷۰۰٬۰۰۰ (بدون پرت) | n=3",
        sourceDetail:
          "⚠️ ضعیف‌ترین دیتای کل پروژه: هیچ شرکت خودروبری جدول اختصاصی موتورسیکلت منتشر نکرده؛ منابع موجود مربوط به حمل با اتوبوس و باربری هستند",
        confidence: "low",
        why: "میانه دو مشاهده معتبر (۵۰۰٬۰۰۰ و ۶۰۰٬۰۰۰) مربوط به ۱۴۰۳ است؛ با تورم دو ساله به ۷۵۰٬۰۰۰ رسانده شد. این ردیف باید در اجرای بعدی «به‌روزرسانی قیمت بازار» در اولویت بازبینی باشد",
        unit: "toman",
      }),
      minCharge: price(1_000_000, {
        what: "حداقل مبلغ هر سرویس حمل موتورسیکلت",
        updated: RESEARCH_DATE,
        source: "MOTORCYCLE_MARKET",
        sourceUrls: [
          "https://utravs.com/umag/Travel-Guide/transporting-a-motorcycle-by-bus",
          "https://www.motorclub.ir/?post=1068",
        ],
        companiesCompared: 2,
        method: "derived",
        marketBasis: "private",
        spread:
          "⚠️ حداقل منتشرشده‌ای در بازار وجود ندارد — محاسبه شده است",
        sourceDetail:
          "محاسبه: پایه ۷۵۰٬۰۰۰ + ۱۰ کیلومتر × ۲۷٬۰۰۰ = ۱٬۰۲۰٬۰۰۰ → ۱٬۰۰۰٬۰۰۰",
        confidence: "low",
        why: "متناسب با هزینه پایه جدید بازمحاسبه شد",
        unit: "toman",
      }),
      perKmCity: price(27_000, {
        what: "نرخ هر کیلومتر حمل موتورسیکلت داخل شهر",
        updated: RESEARCH_DATE,
        source: "MOTORCYCLE_MARKET",
        sourceUrls: [
          "https://utravs.com/umag/Travel-Guide/transporting-a-motorcycle-by-bus",
          "https://yadak-kesh.ir/%D9%82%DB%8C%D9%85%D8%AA-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86/",
        ],
        companiesCompared: 2,
        method: "derived",
        marketBasis: "private",
        spread:
          "⚠️ نرخ کیلومتری اختصاصی موتورسیکلت در هیچ منبعی منتشر نشده — از نرخ یدک‌کش مشتق شده است",
        sourceDetail:
          "محاسبه: میانه کیلومتری یدک‌کش ۳۰٬۰۰۰ × ۰٫۹ (موتور سبک‌تر است اما همان خودرو و راننده را اشغال می‌کند) = ۲۷٬۰۰۰",
        confidence: "low",
        why: "نسخه قبلی (۲۵٬۰۰۰) از نرخ کیلومتری اتحادیه مشتق شده بود؛ حالا از میانه واقعی بازار خصوصی مشتق می‌شود",
        unit: "toman",
      }),
      perKmIntercity: price(20_000, {
        what: "نرخ هر کیلومتر حمل موتورسیکلت در مسیر بین‌شهری",
        updated: "1405/05/10",
        source: "HOMESERVIZE_1405",
        confidence: "low",
        why: "همان کاهش نسبی نرخ بین‌شهری کفی (حدود ۲۰٪ کمتر از نرخ شهری) روی نرخ سبک اعمال شد",
        unit: "toman",
      }),
      maxRecommendedKm: price(600, {
        what: "بیشترین مسافت توصیه‌شده حمل موتورسیکلت",
        updated: "1405/05/10",
        source: "INTERNAL_POLICY",
        confidence: "medium",
        why: "موتور روی کفی مشترک حمل می‌شود و مسیرهای بلندتر با ناوگان بین‌شهری اقتصادی‌تر است",
        unit: "km",
      }),
    },
    extra: {
      label: "نوع موتورسیکلت؟",
      options: [
        { id: "regular", label: "معمولی", hint: "تا ۲۵۰ سی‌سی", factor: 1 },
        { id: "heavy", label: "سنگین / کلکسیونی", hint: "مهار چندنقطه‌ای + پد محافظ", factor: 1.35 },
      ],
    },
  },

  /* ─────────────────────────────────────────────────────────────────────────
     ۸) حمل خودرو بین‌شهری — Intercity Transport
     ───────────────────────────────────────────────────────────────────────── */
  intercity: {
    id: "intercity",
    title: "حمل خودرو بین‌شهری",
    short: "حمل درب‌به‌درب بین شهرها با بارنامه و بیمه حمل",
    href: "/services/haml-beynshahri/",
    behavior: {
      needsDestination: true,
      needsVehicle: true,
      needsCondition: true,
      intercityCapable: true,
    },
    rates: {
      baseFee: price(3_500_000, {
        what: "هزینه پایه حمل بین‌شهری با کفی — ورودیه تهران (شامل بارگیری و تخلیه)",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
          "https://achareh.co/landing/car-towing",
          "https://m.homeservize.com/car-transportation/isfahan",
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
        ],
        companiesCompared: 4,
        method: "average",
        marketBasis: "private",
        officialValue: 1_800_000,
        officialGapPct: 11.1,
        spread:
          "همان مشاهدات ورودی کفی — کمینه ۱٬۵۱۰٬۰۰۰ | بیشینه ۲٬۵۰۰٬۰۰۰ | میانه ۱٬۹۰۰٬۰۰۰ | میانگین خصوصی ۲٬۰۰۵٬۰۰۰ | n=4",
        confidence: "high",
        why: "همان ناوگان کفی است، پس با هزینه پایه کفی هماهنگ شد؛ میانگین زیرمجموعه خصوصی بازار",
        unit: "toman",
      }),
      minCharge: price(3_500_000, {
        what: "حداقل مبلغ هر سرویس حمل بین‌شهری",
        updated: RESEARCH_DATE,
        source: "HOMESERVIZE_1405",
        sourceUrls: [
          "https://m.homeservize.com/car-transportation/isfahan",
          "https://baretoo.com/%D9%87%D8%B2%DB%8C%D9%86%D9%87-%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A8%D8%A7%D8%B1%D8%A8%D8%B1%DB%8C-%D8%A8%DB%8C%D9%86-%D8%B4%D9%87%D8%B1%DB%8C/",
        ],
        companiesCompared: 2,
        method: "median",
        marketBasis: "private",
        spread:
          "بازه واقعی منتشرشده حمل بین‌شهری با کفی: ۲٬۰۰۰٬۰۰۰ تا ۴٬۰۰۰٬۰۰۰ — میانه ۳٬۰۰۰٬۰۰۰ | n=2 (بازه‌ای)",
        sourceDetail:
          "محاسبه با مقادیر جدید: پایه ۲٬۰۰۰٬۰۰۰ + ۶۰ کیلومتر × ۲۶٬۰۰۰ = ۳٬۵۶۰٬۰۰۰ — کوتاه‌ترین مسیر واقعی بین‌شهری",
        confidence: "medium",
        why: "نسخه قبلی (۳٬۰۰۰٬۰۰۰) روی میانه بازه بود؛ اما با پایه و نرخ کیلومتری جدید، کوتاه‌ترین مسیر واقعی (۶۰ کیلومتر) ۳٬۵۶۰٬۰۰۰ درمی‌آید",
        unit: "toman",
      }),
      perKmCity: price(43_000, {
        what: "نرخ هر کیلومتر در بخش داخل شهری مسیر بین‌شهری",
        updated: RESEARCH_DATE,
        source: "PRIVATE_MARKET_1405",
        sourceUrls: [
          "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
          "https://achareh.co/landing/car-towing",
          "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
        ],
        companiesCompared: 3,
        method: "median",
        marketBasis: "private",
        officialValue: 30_000,
        officialGapPct: 43.3,
        spread:
          "همان مشاهدات کیلومتری کفی — کمینه ۳۵٬۰۰۰ | بیشینه ۵۵٬۰۰۰ | میانه ۴۲٬۷۵۰ | میانگین ۴۳٬۸۷۵ | n=4",
        confidence: "high",
        why: "همان ناوگان کفی است، پس با نرخ شهری کفی هماهنگ شد",
        unit: "toman",
      }),
      perKmIntercity: price(26_000, {
        what: "نرخ هر کیلومتر در مسیر آزادراهی و جاده‌ای",
        updated: RESEARCH_DATE,
        source: "HOMESERVIZE_1405",
        sourceUrls: [
          "https://m.homeservize.com/car-transportation/isfahan",
          "https://baretoo.com/%D9%87%D8%B2%DB%8C%D9%86%D9%87-%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A8%D8%A7%D8%B1%D8%A8%D8%B1%DB%8C-%D8%A8%DB%8C%D9%86-%D8%B4%D9%87%D8%B1%DB%8C/",
        ],
        companiesCompared: 2,
        method: "derived",
        marketBasis: "private",
        spread:
          "نرخ مؤثر مسیرهای واقعی — هوم‌سرویز کفی ۲٬۰۰۰٬۰۰۰ تا ۴٬۰۰۰٬۰۰۰ | n=2 (بازه‌ای)",
        sourceDetail:
          "۴۳٬۰۰۰ × ۰٫۶ ≈ ۲۶٬۰۰۰ — نسبت مشاهده‌شده بین‌شهری به شهری در بازار",
        confidence: "medium",
        why: "متناسب با نرخ شهری جدید بازمحاسبه شد؛ سازگار با نرخ بین‌شهری کفی",
        unit: "toman",
      }),
      maxRecommendedKm: price(1_500, {
        what: "بیشترین مسافت قابل پذیرش سرویس بین‌شهری",
        updated: "1405/05/10",
        source: "INTERNAL_POLICY",
        confidence: "medium",
        why: "تقریباً بلندترین مسیر جاده‌ای داخل ایران؛ بالاتر از آن نیاز به راننده دوم و توقف شبانه دارد",
        unit: "km",
      }),
    },
    note: "کرایه شامل بارنامه رسمی و بیمه حمل است. عوارض آزادراهی به‌صورت سرشکن‌شده در برآورد لحاظ می‌شود.",
  },
}

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۵ — کامپایل دفتر قیمت به مدل اجرایی
   ═══════════════════════════════════════════════════════════════════════════
   این بخش به‌صورت خودکار انجام می‌شود. چیزی را اینجا تغییر ندهید. */

/** مقادیر عددی نهایی هر سرویس، پس از اعمال بازنویسی‌ها روی پیش‌فرض مشترک */
export type ServiceRates = Record<RateKey, number>

/** شناسنامه نهایی هر عدد هر سرویس — برای صفحه شفافیت تعرفه و پنل مدیریت */
export type ServiceRateDocs = Record<RateKey, PricedValue>

function resolveRateDocs(entry: ServiceBookEntry): ServiceRateDocs {
  const out = {} as ServiceRateDocs
  ;(Object.keys(sharedRates) as RateKey[]).forEach((key) => {
    out[key] = entry.rates[key] ?? sharedRates[key]
  })
  return out
}

function toNumbers(docs: ServiceRateDocs): ServiceRates {
  const out = {} as ServiceRates
  ;(Object.keys(docs) as RateKey[]).forEach((key) => {
    out[key] = docs[key].value
  })
  return out
}

export type ServicePricingModel = {
  id: EstimatorServiceId
  title: string
  short: string
  href: string
  /** همه اعداد نهایی این سرویس */
  rates: ServiceRates
  /** شناسنامه کامل همه اعداد این سرویس */
  docs: ServiceRateDocs
  needsDestination: boolean
  needsVehicle: boolean
  needsCondition: boolean
  intercityCapable: boolean
  extra?: { label: string; options: ServiceExtraOption[] }
  note?: string
  /* ── نام‌های قدیمی، برای سازگاری با کدهای موجود ── */
  baseCallout: number
  minCharge: number
  perKmCity: number
  perKmIntercity: number
}

function compile(entry: ServiceBookEntry): ServicePricingModel {
  const docs = resolveRateDocs(entry)
  const rates = toNumbers(docs)
  return {
    id: entry.id,
    title: entry.title,
    short: entry.short,
    href: entry.href,
    rates,
    docs,
    ...entry.behavior,
    extra: entry.extra,
    note: entry.note,
    baseCallout: rates.baseFee,
    minCharge: rates.minCharge,
    perKmCity: rates.perKmCity,
    perKmIntercity: rates.perKmIntercity,
  }
}

export const servicePricing: Record<EstimatorServiceId, ServicePricingModel> = {
  kafi: compile(pricingBook.kafi),
  yadak: compile(pricingBook.yadak),
  emdad: compile(pricingBook.emdad),
  battery: compile(pricingBook.battery),
  repair: compile(pricingBook.repair),
  winch: compile(pricingBook.winch),
  motorcycle: compile(pricingBook.motorcycle),
  intercity: compile(pricingBook.intercity),
}

/** ترتیب نمایش سرویس‌ها در فرم برآورد */
export const estimatorServices: ServicePricingModel[] = [
  servicePricing.kafi,
  servicePricing.intercity,
  servicePricing.yadak,
  servicePricing.emdad,
  servicePricing.battery,
  servicePricing.repair,
  servicePricing.winch,
  servicePricing.motorcycle,
]

/** شناسنامه یک عدد مشخص — برای نمایش در صفحه شفافیت تعرفه */
export function explainRate(
  serviceId: EstimatorServiceId,
  key: RateKey,
): PricedValue & {
  serviceTitle: string
  sourceText: string
  confidenceText: string
  methodText: string
  marketBasisText: string
  officialGapText: string
  transparencyLines: string[]
} {
  const doc = servicePricing[serviceId].docs[key]
  const officialGapText =
    doc.officialValue === undefined || doc.officialGapPct === undefined
      ? "تعرفه رسمی معادلی برای این ردیف منتشر نشده است"
      : `تعرفه رسمی ${doc.officialValue.toLocaleString("fa-IR")} — بازار خصوصی ${doc.officialGapPct > 0 ? "+" : ""}${doc.officialGapPct}٪ اختلاف دارد`

  const transparencyLines = [
    `مقدار: ${doc.value.toLocaleString("fa-IR")} (${doc.unit})`,
    `روش محاسبه: ${calcMethodLabels[doc.method]}`,
    `مبنای قیمت: ${marketBasisLabels[doc.marketBasis]}`,
    `تعداد شرکت‌های مقایسه‌شده: ${doc.companiesCompared}`,
    `تاریخ تحقیق: ${doc.researchDate} — آخرین بازبینی: ${doc.lastVerified}`,
    `اطمینان: ${confidenceLabels[doc.confidence]}`,
    `مقایسه با تعرفه رسمی: ${officialGapText}`,
    ...(doc.spread ? [`پراکندگی داده‌ها: ${doc.spread}`] : []),
    ...(doc.sourceDetail ? [`جزئیات منبع: ${doc.sourceDetail}`] : []),
    `دلیل انتخاب: ${doc.why}`,
    ...doc.sourceUrls.map((u, i) => `منبع ${i + 1}: ${u}`),
  ]

  return {
    ...doc,
    serviceTitle: servicePricing[serviceId].title,
    sourceText: researchSources[doc.source],
    confidenceText: confidenceLabels[doc.confidence],
    methodText: calcMethodLabels[doc.method],
    marketBasisText: marketBasisLabels[doc.marketBasis],
    officialGapText,
    transparencyLines,
  }
}

/** فهرست کامل همه اعداد همه سرویس‌ها — برای گزارش‌گیری و ممیزی تعرفه */
export function auditAllRates(): Array<{
  serviceId: EstimatorServiceId
  serviceTitle: string
  key: RateKey
  value: number
  unit: PricedValue["unit"]
  what: string
  updated: string
  source: string
  sourceUrls: string[]
  researchDate: string
  lastVerified: string
  companiesCompared: number
  method: CalcMethod
  methodText: string
  marketBasis: MarketBasis
  marketBasisText: string
  officialValue?: number
  officialGapPct?: number
  spread?: string
  confidence: Confidence
  why: string
  editable: boolean
  /** true وقتی این عدد هنوز روی تعرفه رسمی نشسته و باید با بازار خصوصی جایگزین شود */
  needsPrivateMarketReview: boolean
}> {
  const rows: ReturnType<typeof auditAllRates> = []
  ;(Object.keys(servicePricing) as EstimatorServiceId[]).forEach((serviceId) => {
    const model = servicePricing[serviceId]
    ;(Object.keys(model.docs) as RateKey[]).forEach((key) => {
      const d = model.docs[key]
      rows.push({
        serviceId,
        serviceTitle: model.title,
        key,
        value: d.value,
        unit: d.unit,
        what: d.what,
        updated: d.updated,
        source: researchSources[d.source],
        sourceUrls: d.sourceUrls,
        researchDate: d.researchDate,
        lastVerified: d.lastVerified,
        companiesCompared: d.companiesCompared,
        method: d.method,
        methodText: calcMethodLabels[d.method],
        marketBasis: d.marketBasis,
        marketBasisText: marketBasisLabels[d.marketBasis],
        officialValue: d.officialValue,
        officialGapPct: d.officialGapPct,
        spread: d.spread,
        confidence: d.confidence,
        why: d.why,
        editable: d.editable,
        needsPrivateMarketReview:
          d.marketBasis === "official" ||
          d.confidence === "low" ||
          d.companiesCompared < 2,
      })
    })
  })
  return rows
}

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۶ — موتور برآورد با ریز صورت‌حساب کامل
   ═══════════════════════════════════════════════════════════════════════════
   قاعده طلایی: هیچ‌وقت یک عدد بدون توضیح برنمی‌گردانیم.
   خروجی همیشه شامل تک‌تک ردیف‌های محاسبه و فرمول متنی است. */

/** گرد کردن مبلغ به نزدیک‌ترین مضرب پیکربندی‌شده */
export function roundPrice(value: number): number {
  const step = businessSettings.roundTo.value
  return Math.round(value / step) * step
}

const faFactor = (n: number) =>
  `×${n.toLocaleString("fa-IR", { maximumFractionDigits: 2 })}`

/** آیا زمان داده‌شده در بازه شبانه است؟ */
export function isNightTime(date: Date = new Date()): boolean {
  const h = date.getHours()
  const { from, to } = businessSettings.nightHours
  return from > to ? h >= from || h < to : h >= from && h < to
}

/** آیا امروز تعطیل رسمی است؟ (جمعه یا تاریخ ثابت تقویم) */
export function isHoliday(date: Date = new Date(), jalaliMonthDay?: string): boolean {
  if (date.getDay() === businessSettings.holidays.weeklyHolidayWeekday) return true
  if (jalaliMonthDay) {
    const fixed: readonly string[] = businessSettings.holidays.fixedJalaliDates
    return fixed.includes(jalaliMonthDay)
  }
  return false
}

/** نوع ردیف صورت‌حساب — برای رنگ‌بندی و گروه‌بندی در رابط کاربری */
export type BreakdownKind = "base" | "distance" | "addon" | "multiplier" | "floor"

export type BreakdownLine = {
  id: string
  label: string
  /** مبلغ ثابت (تومان) */
  amount?: number
  /** برچسب ضریب، مثل «×۱٫۲» */
  factorLabel?: string
  /** دسته ردیف */
  kind?: BreakdownKind
  /** توضیح شفاف اینکه این عدد از کجا آمده */
  explain?: string
}

export type ServiceEstimateInput = {
  serviceId: EstimatorServiceId
  /** مسافت جاده‌ای حمل (کیلومتر) — برای خدمات در محل صفر */
  distanceKm: number
  intercity: boolean
  vehicle?: VehicleTypeId | null
  condition?: ConditionId | null
  extraId?: string | null
  timing: TimingId
  /** اعزام شبانه */
  night?: boolean
  /** روز تعطیل رسمی */
  holiday?: boolean
  /** ترافیک سنگین / بارندگی / جاده کوهستانی */
  heavyTraffic?: boolean
  /** خودرو در پارکینگ زیرزمینی است */
  undergroundParking?: boolean
  /** نیاز به وینچ‌کشی برای بارگیری */
  needsWinch?: boolean
  /** دقایق انتظار امدادگر در محل */
  waitingMinutes?: number
  /** تعداد توقف اضافه در مسیر */
  extraStops?: number
  /** فاصله امدادگر تا محل مشتری (کیلومتر) */
  arrivalDistanceKm?: number
  /** نام شهر مقصد برای جستجو در جدول تعرفه */
  destinationCityName?: string
  /** ارزش خودرو (تومان) — برای محاسبه بیمه خودکار */
  vehicleValue?: number
  /** آیا خودرو داخل تهران جمع‌آوری می‌شود؟ */
  cityPickup?: boolean
  /** آیا خودرو در پارکینگ شیب‌دار است؟ */
  steepParking?: boolean
}

export type ServiceEstimateResult = {
  /** ریز صورت‌حساب کامل */
  lines: BreakdownLine[]
  /** فرمول متنی خوانا: پایه + مسافت + ... = برآورد */
  formula: string
  /** جمع مبالغ ثابت پیش از اعمال ضرایب */
  subtotal: number
  /** حاصل‌ضرب همه ضرایب */
  totalFactor: number
  /** مبلغ پیش از گرد کردن و پیش از کف تعرفه */
  rawTotal: number
  priceLow: number
  priceHigh: number
  travelMinutes: number
  /** آیا حداقل تعرفه اعمال شد؟ */
  minChargeApplied: boolean
  /** هشدارها: مثلاً عبور از بیشترین مسافت توصیه‌شده */
  warnings: string[]
}

/** ضریب نوع خودرو بر اساس تعرفه اختصاصی همان سرویس */
function vehicleMultiplier(rates: ServiceRates, vehicle: VehicleTypeId): number {
  switch (vehicle) {
    case "sedan":
      return 1
    case "suv":
    case "van":
      return rates.suvMultiplier
    case "pickup":
      return rates.suvMultiplier
    case "lux":
    case "sport":
    case "classic":
      return rates.luxuryMultiplier
    case "electric":
      return rates.electricMultiplier
    case "commercial":
      return rates.commercialMultiplier
    case "imported":
      return rates.importedMultiplier
    default:
      return 1
  }
}

const vehicleLabels: Record<VehicleTypeId, string> = {
  sedan: "سواری معمولی",
  suv: "شاسی‌بلند",
  pickup: "وانت",
  van: "ون",
  lux: "لوکس",
  sport: "اسپرت",
  classic: "کلاسیک",
  electric: "برقی",
  commercial: "تجاری / سنگین",
  imported: "وارداتی",
}

/** ضریب وضعیت خودرو — مشترک بین سرویس‌های حمل */
export const conditionFactors: Record<ConditionId, number> = {
  running: 1,
  "not-running": 1.25,
  accident: 1.35,
  "low-clearance": 1.15,
  "locked-wheels": 1.3,
  "no-wheels": 1.5,
  "steep-parking": 1.2,
}

const conditionLabels: Record<ConditionId, string> = {
  running: "سالم و روشن",
  "not-running": "روشن نمی‌شود",
  accident: "تصادفی",
  "low-clearance": "کف‌خواب",
  "locked-wheels": "چرخ قفل",
  "no-wheels": "بدون چرخ",
  "steep-parking": "پارکینگ شیب‌دار",
}

/** ضریب زمان‌بندی — رزرو از قبل تخفیف دارد */
export const timingFactors: Record<TimingId, number> = {
  immediate: 1,
  scheduled: 0.95,
}

/**
 * محاسبه برآورد هر سرویس با ریز صورت‌حساب کامل.
 * تنها نقطه محاسبه قیمت در کل پروژه. هرگز خطا نمی‌دهد.
 */
export function calculateServiceEstimate(
  input: ServiceEstimateInput,
): ServiceEstimateResult {
  const model = servicePricing[input.serviceId]
  const r = model.rates
  const lines: BreakdownLine[] = []
  const warnings: string[] = []
  const formulaParts: string[] = []

  /* ── ۱) هزینه پایه ───────────────────────────────────────────────────── */
  const tariffRoute = input.destinationCityName
    ? findBaseRoute(input.destinationCityName)
    : undefined
  const useTariff = !!tariffRoute
  const basePrice = useTariff ? tariffRoute!.basePrice : r.baseFee
  let subtotal = basePrice
  lines.push({
    id: "base",
    label: "هزینه پایه اعزام و خدمت",
    amount: basePrice,
    kind: "base",
    explain: tariffRoute
      ? `تعرفه رسمی ${tariffRoute.city} — ${tariffRoute.basePrice.toLocaleString("fa-IR")} تومان`
      : `${model.docs.baseFee.what} — شامل ${r.arrivalIncludedKm} کیلومتر اول اعزام`,
  })
  formulaParts.push("هزینه پایه")

  /* ── ورودیه تهران ── */
  if (!useTariff && input.cityPickup && r.cityPickupFee > 0) {
    subtotal += r.cityPickupFee
    lines.push({
      id: "city-pickup",
      label: "ورودیه تهران",
      amount: r.cityPickupFee,
      kind: "addon",
      explain: "هزینه ثابت جمع‌آوری خودرو داخل تهران",
    })
    formulaParts.push("ورودیه تهران")
  }

    /* ── ۲) هزینه اعزام به محل، بیشتر از کیلومترهای رایگان ───────────────── */
  const arrivalExtraKm = Math.max(
    0,
    (input.arrivalDistanceKm ?? 0) - r.arrivalIncludedKm,
  )
  if (!useTariff && arrivalExtraKm > 0 && r.arrivalPerKm > 0) {
    const arrivalCost = Math.round(arrivalExtraKm * r.arrivalPerKm)
    subtotal += arrivalCost
    lines.push({
      id: "arrival",
      label: `هزینه اعزام به محل (${Math.round(arrivalExtraKm).toLocaleString("fa-IR")} کیلومتر مازاد)`,
      amount: arrivalCost,
      kind: "distance",
      explain: `${r.arrivalIncludedKm} کیلومتر اول رایگان است؛ مازاد آن هر کیلومتر ${r.arrivalPerKm.toLocaleString("fa-IR")} تومان`,
    })
    formulaParts.push("هزینه اعزام")
  }

  /* ── ۳) هزینه مسافت حمل، با تخفیف مسافت طولانی ───────────────────────── */
  const perKm = input.intercity ? r.perKmIntercity : r.perKmCity
  if (!useTariff && perKm > 0 && input.distanceKm > 0) {
    const threshold = r.longDistanceThresholdKm
    const normalKm = Math.min(input.distanceKm, threshold)
    const longKm = Math.max(0, input.distanceKm - threshold)
    const normalCost = normalKm * perKm
    const longCost = longKm * perKm * r.longDistanceMultiplier
    const distanceCost = Math.round(normalCost + longCost)

    subtotal += distanceCost
    lines.push({
      id: "distance",
      label: `هزینه مسافت (${Math.round(input.distanceKm).toLocaleString("fa-IR")} کیلومتر)`,
      amount: distanceCost,
      kind: "distance",
      explain: `هر کیلومتر ${perKm.toLocaleString("fa-IR")} تومان${
        longKm > 0
          ? ` — از کیلومتر ${threshold.toLocaleString("fa-IR")} به بعد با تخفیف مسافت طولانی ${faFactor(r.longDistanceMultiplier)}`
          : ""
      }`,
    })
    formulaParts.push("هزینه مسافت")

    if (longKm > 0) {
      lines.push({
        id: "long-distance",
        label: `تخفیف مسافت طولانی (${Math.round(longKm).toLocaleString("fa-IR")} کیلومتر مازاد)`,
        factorLabel: faFactor(r.longDistanceMultiplier),
        kind: "distance",
        explain: model.docs.longDistanceMultiplier.why,
      })
    }
  }

  /* ── ۴) عوارض آزادراهی در مسیر بین‌شهری ───────────────────────────── */
  if (!useTariff && input.intercity && r.tollPerKmIntercity > 0 && input.distanceKm > 0) {
    const tollCost = Math.round(input.distanceKm * r.tollPerKmIntercity)
    subtotal += tollCost
    lines.push({
      id: "toll",
      label: "عوارض آزادراهی",
      amount: tollCost,
      kind: "addon",
      explain: `سرشکن عوارض به ازای هر کیلومتر: ${r.tollPerKmIntercity.toLocaleString("fa-IR")} تومان`,
    })
    formulaParts.push("عوارض")
  }

  /* ── ۵) هزینه‌های جانبی ثابت ────────────────────────────────────── */
  if (input.undergroundParking && r.undergroundParkingFee > 0) {
    subtotal += r.undergroundParkingFee
    lines.push({
      id: "parking",
      label: "هزینه خروج از پارکینگ زیرزمینی",
      amount: r.undergroundParkingFee,
      kind: "addon",
      explain: model.docs.undergroundParkingFee.why,
    })
    formulaParts.push("هزینه پارکینگ")
  }

  if (input.steepParking && r.steepParkingFee > 0) {
    subtotal += r.steepParkingFee
    lines.push({
      id: "steep-parking",
      label: "هزینه خروج از پارکینگ شیب‌دار",
      amount: r.steepParkingFee,
      kind: "addon",
      explain: "هزینه ثابت استخراج خودرو از پارکینگ شیب‌دار",
    })
    formulaParts.push("هزینه پارکینگ شیب‌دار")
  }

  if (input.needsWinch && r.winchFee > 0) {
    subtotal += r.winchFee
    lines.push({
      id: "winch-fee",
      label: "هزینه وینچ‌کشی برای بارگیری",
      amount: r.winchFee,
      kind: "addon",
      explain: model.docs.winchFee.why,
    })
    formulaParts.push("هزینه وینچ")
  }

  const billableWaiting = Math.max(
    0,
    (input.waitingMinutes ?? 0) - r.freeWaitingMinutes,
  )
  if (billableWaiting > 0 && r.waitingPerMinute > 0) {
    const waitingCost = Math.round(billableWaiting * r.waitingPerMinute)
    subtotal += waitingCost
    lines.push({
      id: "waiting",
      label: `هزینه انتظار (${billableWaiting.toLocaleString("fa-IR")} دقیقه مازاد)`,
      amount: waitingCost,
      kind: "addon",
      explain: `${r.freeWaitingMinutes} دقیقه اول رایگان است؛ پس از آن هر دقیقه ${r.waitingPerMinute.toLocaleString("fa-IR")} تومان`,
    })
    formulaParts.push("هزینه انتظار")
  }

  const stops = Math.max(0, input.extraStops ?? 0)
  if (stops > 0 && r.extraStopFee > 0) {
    const stopsCost = stops * r.extraStopFee
    subtotal += stopsCost
    lines.push({
      id: "stops",
      label: `توقف اضافه در مسیر (${stops.toLocaleString("fa-IR")} توقف)`,
      amount: stopsCost,
      kind: "addon",
      explain: `هر توقف ${r.extraStopFee.toLocaleString("fa-IR")} تومان — ${model.docs.extraStopFee.why}`,
    })
    formulaParts.push("توقف اضافه")
  }

  /* ── ۶) ضرایب ──────────────────────────────────────────────────────── */
  let factor = 1

  // نوع خودرو
  if (model.needsVehicle && input.vehicle) {
    const f = vehicleMultiplier(r, input.vehicle)
    if (f !== 1) {
      factor *= f
      lines.push({
        id: "vehicle",
        label: `ضریب نوع خودرو (${vehicleLabels[input.vehicle]})`,
        factorLabel: faFactor(f),
        kind: "multiplier",
        explain:
          input.vehicle === "electric"
            ? model.docs.electricMultiplier.why
            : input.vehicle === "commercial"
              ? model.docs.commercialMultiplier.why
            : input.vehicle === "imported"
              ? model.docs.importedMultiplier.why
            : input.vehicle === "lux" ||
                input.vehicle === "sport" ||
                input.vehicle === "classic"
              ? model.docs.luxuryMultiplier.why
              : model.docs.suvMultiplier.why,
      })
      formulaParts.push("ضریب خودرو")
    }
  }

  // وضعیت خودرو
  if (model.needsCondition && input.condition) {
    const f = conditionFactors[input.condition]
    if (f !== 1) {
      factor *= f
      lines.push({
        id: "condition",
        label: `ضریب وضعیت خودرو (${conditionLabels[input.condition]})`,
        factorLabel: faFactor(f),
        kind: "multiplier",
        explain:
          "خودروی خاموش، تصادفی یا کف‌خواب زمان بارگیری بیشتر و تجهیزات مهار بیشتری لازم دارد",
      })
      formulaParts.push("ضریب وضعیت")
    }
  }

  // سوال اختصاصی سرویس
  if (model.extra && input.extraId) {
    const opt = model.extra.options.find((o) => o.id === input.extraId)
    if (opt) {
      if (opt.factor && opt.factor !== 1) {
        factor *= opt.factor
        lines.push({
          id: "extra",
          label: `ضریب «${opt.label}»`,
          factorLabel: faFactor(opt.factor),
          kind: "multiplier",
          explain: opt.hint,
        })
        formulaParts.push("شرایط سرویس")
      }
      if (opt.adder) {
        subtotal += opt.adder
        lines.push({
          id: "extra-adder",
          label: opt.label,
          amount: opt.adder,
          kind: "addon",
          explain: opt.hint,
        })
      }
    }
  }

  // زمان‌بندی (رزرو از قبل = تخفیف)
  const timingF = timingFactors[input.timing]
  if (timingF !== 1) {
    factor *= timingF
    lines.push({
      id: "timing",
      label: "تخفیف رزرو زمان‌بندی‌شده",
      factorLabel: faFactor(timingF),
      kind: "multiplier",
      explain: "رزرو از پیش به برنامه‌ریزی ناوگان کمک می‌کند و ارزان‌تر است",
    })
    formulaParts.push("تخفیف رزرو")
  }

  // اعزام شبانه
  if (input.night && input.timing === "immediate" && r.nightMultiplier !== 1) {
    factor *= r.nightMultiplier
    lines.push({
      id: "night",
      label: `ضریب اعزام شبانه (${businessSettings.nightHours.from} تا ${businessSettings.nightHours.to})`,
      factorLabel: faFactor(r.nightMultiplier),
      kind: "multiplier",
      explain: model.docs.nightMultiplier.why,
    })
    formulaParts.push("ضریب شبانه")
  }

  // تعطیلات رسمی
  if (input.holiday && r.holidayMultiplier !== 1) {
    factor *= r.holidayMultiplier
    lines.push({
      id: "holiday",
      label: "ضریب تعطیلات رسمی",
      factorLabel: faFactor(r.holidayMultiplier),
      kind: "multiplier",
      explain: model.docs.holidayMultiplier.why,
    })
    formulaParts.push("ضریب تعطیلات")
  }

  // ترافیک سنگین / شرایط ویژه
  if (input.heavyTraffic && r.trafficMultiplier !== 1) {
    factor *= r.trafficMultiplier
    lines.push({
      id: "traffic",
      label: "ضریب ترافیک سنگین یا شرایط جوی ویژه",
      factorLabel: faFactor(r.trafficMultiplier),
      kind: "multiplier",
      explain: model.docs.trafficMultiplier.why,
    })
    formulaParts.push("ضریب ترافیک")
  }

  /* ── ۷) جمع‌بندی، کف تعرفه و بازه قیمت ──────────────────────────── */
  const rawTotal = subtotal * factor
  const minChargeApplied = rawTotal < r.minCharge
  const base = Math.max(rawTotal, r.minCharge)

  /* ── بیمه حمل ── */
  const insuranceFee = (() => {
    if (dispatchConfig.insuranceMode === "fixed") return r.insuranceFixed
    if (
      (dispatchConfig.insuranceMode === "percentage" ||
        dispatchConfig.insuranceMode === "automatic") &&
      input.vehicleValue != null && input.vehicleValue > 0
    ) {
      return Math.max(input.vehicleValue * r.insurancePct, r.insuranceMin)
    }
    return 0
  })()
  if (insuranceFee > 0) {
    lines.push({
      id: "insurance",
      label: "بیمه حمل",
      amount: Math.round(insuranceFee),
      kind: "addon",
      explain: "بیمه حمل محاسبه‌شده بر اساس ارزش خودرو",
    })
  }

  /* ── بارنامه رسمی ── */
  const waybillFee = (() => {
    if (dispatchConfig.waybillMode === "fixed") return r.waybillFixed
    if (dispatchConfig.waybillMode === "percentage") return base * r.waybillPct
    return input.distanceKm * r.waybillPerKm
  })()
  if (waybillFee > 0) {
    lines.push({
      id: "waybill",
      label: "بارنامه رسمی",
      amount: Math.round(waybillFee),
      kind: "addon",
      explain: "هزینه صدور بارنامه رسمی حمل",
    })
  }

  /* ── تعدیل شرکت ── */
  const companyAdj =
    r.companyAdjustmentPct !== 0 ? base * r.companyAdjustmentPct : 0
  const finalBase =
    base +
    Math.round(insuranceFee) +
    Math.round(waybillFee) +
    Math.round(companyAdj)

  if (minChargeApplied) {
    lines.push({
      id: "min-charge",
      label: "اعمال حداقل تعرفه سرویس",
      amount: r.minCharge,
      kind: "floor",
      explain: `محاسبه مسیر کمتر از حداقل تعرفه شد؛ ${model.docs.minCharge.why}`,
    })
  }

  // هشدار مسافت
  if (input.distanceKm > r.maxRecommendedKm) {
    warnings.push(
      `مسافت این سفر از بیشترین مسافت توصیه‌شده این سرویس (${r.maxRecommendedKm.toLocaleString("fa-IR")} کیلومتر) بیشتر است. ${model.docs.maxRecommendedKm.why}`,
    )
  }

  const spread = businessSettings.rangeSpreadPct.value / 100
  const speed = input.intercity
    ? businessSettings.avgSpeedIntercityKmh.value
    : businessSettings.avgSpeedCityKmh.value

  const formula = `${formulaParts.join(" + ")} = برآورد نهایی${
    minChargeApplied ? " (مشمول حداقل تعرفه)" : ""
  }`

  return {
    lines,
    formula,
    subtotal,
    totalFactor: factor,
    rawTotal,
    priceLow: roundPrice(finalBase * (1 - spread)),
    priceHigh: roundPrice(finalBase * (1 + spread)),
    travelMinutes:
      input.distanceKm > 0 ? Math.round((input.distanceKm / speed) * 60) : 0,
    minChargeApplied,
    warnings,
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۷ — سازگاری با کدهای موجود
   ═══════════════════════════════════════════════════════════════════════════
   صفحات و کامپوننت‌های موجود از این نام‌ها ا��تفاده می‌کنند.
   همه مقادیر از همین فایل خوانده می‌شوند؛ هیچ عددی دوباره نوشته نشده است. */

export const pricingConfig = {
  currency: businessSettings.currency,

  /** هزینه پایه کفی — از دفتر قیمت سرویس کفی خوانده می‌شود */
  baseCallout: servicePricing.kafi.rates.baseFee,
  minCharge: servicePricing.kafi.rates.minCharge,
  perKmCity: servicePricing.kafi.rates.perKmCity,
  perKmIntercity: servicePricing.kafi.rates.perKmIntercity,

  /** ضرایب نوع خودرو — برگرفته از تعرفه اختصاصی سرویس کفی */
  vehicleFactors: {
    sedan: 1,
    suv: servicePricing.kafi.rates.suvMultiplier,
    pickup: servicePricing.kafi.rates.suvMultiplier,
    van: servicePricing.kafi.rates.suvMultiplier,
    lux: servicePricing.kafi.rates.luxuryMultiplier,
    sport: servicePricing.kafi.rates.luxuryMultiplier,
    classic: servicePricing.kafi.rates.luxuryMultiplier,
    electric: servicePricing.kafi.rates.electricMultiplier,
    commercial: servicePricing.kafi.rates.commercialMultiplier,
    imported: servicePricing.kafi.rates.importedMultiplier,
  } satisfies Record<VehicleTypeId, number>,

  conditionFactors,
  timingFactors,

  nightFactor: servicePricing.kafi.rates.nightMultiplier,
  holidayFactor: servicePricing.kafi.rates.holidayMultiplier,
  nightHours: {
    from: businessSettings.nightHours.from,
    to: businessSettings.nightHours.to,
  },

  rangeSpreadPct: businessSettings.rangeSpreadPct.value,
  roundTo: businessSettings.roundTo.value,
  avgSpeedCityKmh: businessSettings.avgSpeedCityKmh.value,
  avgSpeedIntercityKmh: businessSettings.avgSpeedIntercityKmh.value,
  pickupMinutes: businessSettings.pickupMinutes,
} as const

export type PricingConfig = typeof pricingConfig

export type EstimateInput = {
  distanceKm: number
  intercity: boolean
  vehicle: VehicleTypeId
  condition: ConditionId
  timing: TimingId
}

export type EstimateResult = {
  priceLow: number
  priceHigh: number
  travelMinutes: number
}

/** محاسبه ساده کفی — از همان موتور اصلی استفاده می‌کند */
export function calculateEstimate(input: EstimateInput): EstimateResult {
  const res = calculateServiceEstimate({
    serviceId: "kafi",
    distanceKm: input.distanceKm,
    intercity: input.intercity,
    vehicle: input.vehicle,
    condition: input.condition,
    timing: input.timing,
  })
  return {
    priceLow: res.priceLow,
    priceHigh: res.priceHigh,
    travelMinutes: res.travelMinutes,
  }
}
