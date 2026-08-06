/**
 * market/types.ts — قرارداد داده‌های تحقیق بازار
 * ═══════════════════════════════════════════════════════════════
 * داده بازار کاملاً مستقل از قیمت‌گذاری است. موتور قیمت این اعداد را فقط می‌خواند، هرگز به آن وابسته نیست.
 */

export type MarketCategory = "official" | "private" | "premium"

export const marketCategoryLabels: Record<MarketCategory, string> = {
  official: "تعرفه رسمی اتحادیه / سازمان حمایت",
  private: "بازار خصوصی واقعی",
  premium: "شرکت‌های پریمیوم و تخصصی",
}

/** سرویس‌هایی که برایشان قیمت جمع‌آوری شده است */
export type MarketServiceKey =
  | "flatbed" // کفی خودروبر
  | "towTruck" // یدک‌کش / نیسان جرثقیل
  | "wheelLift" // نیسان چرخ‌گیر
  | "roadside" // امداد سیار (سوخت‌رسانی، عیب‌یابی)
  | "battery" // باطری به باطری / تعویض باطری
  | "repair" // تعمیر در محل، پنچرگیری، تعویض زاپاس
  | "winch" // وینچ و نجات خودرو
  | "motorcycle" // حمل موتورسیکلت
  | "intercity" // حمل بین‌شهری
  | "luxury" // خودروی لوکس / وارداتی
  | "ev" // خودروی برقی
  | "suv" // شاسی‌بلند سنگین

export const marketServiceLabels: Record<MarketServiceKey, string> = {
  flatbed: "کفی خودروبر",
  towTruck: "یدک‌کش",
  wheelLift: "چرخ‌گیر",
  roadside: "امداد سیار",
  battery: "باطری",
  repair: "تعمیر در محل",
  winch: "وینچ و نجات",
  motorcycle: "حمل موتورسیکلت",
  intercity: "حمل بین‌شهری",
  luxury: "خودروی لوکس",
  ev: "خودروی برقی",
  suv: "شاسی‌بلند",
}

/** شاخص‌هایی که برای هر سرویس جمع‌آوری شده است */
export type MarketMetricKey =
  | "baseFee" // ورودی / هزینه پایه
  | "minCharge" // حداقل مبلغ سرویس
  | "perKm" // نرخ هر کیلومتر
  | "costAt10Km" // هزینه کل تا ۱۰ کیلومتر (برای مقایسه منصفانه ورودی‌های بسته‌ای)
  | "nightPct" // درصد افزایش شبانه
  | "holidayPct" // درصد افزایش تعطیلات
  | "trafficPct" // درصد افزایش ترافیک / بارندگی / جاده کوهستانی
  | "waitingPerHour" // هزینه هر ساعت توقف
  | "extraStopFee" // هزینه توقف اضافه
  | "undergroundParkingFee" // هزینه خروج از پارکینگ زیرزمینی / رمپ
  | "winchFee" // هزینه وینچ
  | "longDistancePct" // تخفیف مسافت طولانی
  | "luxuryRatio" // نسبت قیمت لوکس به خودروی پایه
  | "suvRatio" // نسبت قیمت شاسی‌بلند به خودروی پایه
  | "evRatio" // نسبت قیمت خودروی برقی به خودروی پایه
  | "arrivalFlat" // ایاب و ذهاب مقطوع

export const marketMetricLabels: Record<MarketMetricKey, string> = {
  baseFee: "ورودی / هزینه پایه",
  minCharge: "حداقل مبلغ",
  perKm: "هر کیلومتر",
  costAt10Km: "هزینه کل تا ۱۰ کیلومتر",
  nightPct: "درصد افزایش شبانه",
  holidayPct: "درصد افزایش تعطیلات",
  trafficPct: "درصد افزایش ترافیک/بارندگی",
  waitingPerHour: "هر ساعت توقف",
  extraStopFee: "توقف اضافه",
  undergroundParkingFee: "پارکینگ زیرزمینی / رمپ",
  winchFee: "وینچ",
  longDistancePct: "تخفیف مسافت طولانی",
  luxuryRatio: "ضریب خودروی لوکس",
  suvRatio: "ضریب شاسی‌بلند",
  evRatio: "ضریب خودروی برقی",
  arrivalFlat: "ایاب و ذهاب مقطوع",
}

export type MarketProvider = {
  /** شناسه کوتاه برای ارجاع در مشاهدات */
  id: string
  /** نام شرکت / پلتفرم */
  name: string
  /** آدرس دقیق صفحه تعرفه */
  url: string
  /** دسته‌بندی سه‌گانه */
  category: MarketCategory
  /** دامنه فعالیت */
  scope: string
  /** تاریخ انجام تحقیق (شمسی) */
  researchedOn: string
  /** آخرین تاریخ بازبینی صفحه (شمسی) */
  verifiedOn: string
  /** آیا جدول تعرفه عددی منتشر کرده است؟ */
  hasPublishedTable: boolean
  /** یادداشت */
  note?: string
}
