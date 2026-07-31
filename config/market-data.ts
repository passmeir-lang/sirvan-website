/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  config/market-data.ts — دیتاست خام تحقیق بازار خودروبر و امداد خودرو ایران
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *  این فایل «دفتر مشاهدات» است، نه «دفتر قیمت».
 *  اینجا فقط چیزی نوشته می‌شود که واقعاً روی سایت یک شرکت دیده شده است.
 *  هیچ عددی در این فایل حدسی، تخمینی یا محاسبه‌شده توسط ما نیست.
 *
 *  ▸ قیمت‌های نهایی سیروان در config/pricing.ts از روی همین داده‌ها
 *    محاسبه می‌شوند (میانه / میانگین بازار خصوصی).
 *  ▸ برای به‌روزرسانی، فایل config/UPDATE-MARKET-PRICES.md را بخوانید.
 *
 *  ───────────────────────────────────────────────────────────────────────────
 *  سه دسته منبع (طبق سیاست شرکت)
 *  ───────────────────────────────────────────────────────────────────────────
 *  official  → نرخ مصوب اتحادیه / سازمان حمایت. فقط برای مقایسه. مبنای قیمت ما نیست.
 *  private   → شرکت‌ها و پلتفرم‌های واقعی بازار خصوصی. ← مبنای پیش‌فرض‌های ما
 *  premium   → شرکت‌های گران‌قیمت و تخصصی (خودروی لوکس، شاسی‌بلند سنگین)
 *
 *  ───────────────────────────────────────────────────────────────────────────
 *  چگونه یک عدد جدید اضافه کنم؟
 *  ───────────────────────────────────────────────────────────────────────────
 *  ۱. شرکت را در marketProviders ثبت کنید (نام، آدرس، دسته، تاریخ بازدید).
 *  ۲. هر عددی که روی سایت دیدید را یک سطر در marketObservations اضافه کنید.
 *  ۳. تمام. آمار (کمینه/بیشینه/میانه/میانگین/انحراف معیار) خودکار محاسبه می‌شود.
 */

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۱ — انواع داده
   ═══════════════════════════════════════════════════════════════════════════ */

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

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۲ — فهرست شرکت‌های بررسی‌شده (۲۰ منبع)
   ═══════════════════════════════════════════════════════════════════════════
   شفافیت کامل: منابعی که جدول عددی منتشر نکرده‌اند با hasPublishedTable: false
   علامت خورده‌اند و در هیچ میانگینی شرکت داده نمی‌شوند. */

export const marketProviders = [
  /* ───────── دسته ۱: تعرفه رسمی (فقط برای مقایسه) ───────── */
  {
    id: "EMDAD1593",
    name: "امداد خودرو کشوری ۱۵۹۳",
    url: "https://emdadkhodro1593.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-1404/",
    category: "official",
    scope: "سراسری — تحت نظارت انجمن صنفی امداد خودرو کشور",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "جدول کامل نرخ مصوب اتحادیه ۱۴۰۴ به همراه درصد شب و جاده صعب‌العبور",
  },
  {
    id: "MDOTCAR",
    name: "امدادکار (Mdotcar)",
    url: "https://mdotcar.com/pricing/",
    category: "official",
    scope: "سامانه آنلاین امداد و حمل خودرو — اعلام صریح «نرخ مصوب اتحادیه»",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "کامل‌ترین جدول رسمی: چهار گروه خودرو، شرایط ویژه، شیفت شب، رمپ پارکینگ",
  },
  {
    id: "EMDADSALAM",
    name: "امداد سلام",
    url: "https://emdadsalam.com/%D9%85%D8%AD%D8%A7%D8%B3%D8%A8%D9%87-%D9%87%D8%B2%DB%8C%D9%86%D9%87-%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
    category: "official",
    scope: "ماشین‌حساب هزینه حمل بر مبنای نرخ‌نامه اتحادیه",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "صفحه در زمان تحقیق قابل بارگذاری نبود؛ نرخ‌نامه فقط به‌صورت فایل دانلودی ارائه می‌شود",
  },
  {
    id: "IKCO_SAIPA_1405",
    name: "تعرفه امداد ایران‌خودرو و سایپا ۱۴۰۵",
    url: "https://digiato.com/car/iran-khodro-saipa-emdad-prices-1405",
    category: "official",
    scope: "امداد گارانتی خودروسازان — نرخ دستوری",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "مربوط به قرارداد گارانتی است و نرخ بازار آزاد نیست؛ عمداً وارد میانگین نشد",
  },
  {
    id: "HEMAYAT_1405",
    name: "سازمان حمایت مصرف‌کنندگان — جدول نوروز ۱۴۰۵",
    url: "https://www.instagram.com/p/DVGIdbODAka/?hl=en",
    category: "official",
    scope: "جدول تعرفه خدمات امداد خودرو ویژه نوروز ۱۴۰۵",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "فقط تصویر است و متن عددی قابل استخراج ماشینی ندارد",
  },

  /* ───────── دسته ۲: بازار خصوصی واقعی (مبنای پیش‌فرض ما) ───────── */
  {
    id: "SANJAGH",
    name: "سنجاق",
    url: "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
    category: "private",
    scope: "پلتفرم تجمیعی — «قیمت میانه بازار» از صدها متخصص تهران، آذر ۱۴۰۴",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "معتبرترین منبع میانه بازار خصوصی؛ بازه کمینه–بیشینه واقعی منتشر می‌کند",
  },
  {
    id: "ACHAREH",
    name: "آچاره",
    url: "https://achareh.co/landing/car-towing",
    category: "private",
    scope: "پلتفرم سراسری خدمات — تعرفه رسمی خودش را منتشر می‌کند",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "تفکیک صریح ایرانی / چینی / ژاپنی-کره‌ای-آلمانی → منبع اصلی ضریب لوکس",
  },
  {
    id: "YADAKKESH",
    name: "یدک‌کش (yadak-kesh.ir)",
    url: "https://yadak-kesh.ir/%D9%82%DB%8C%D9%85%D8%AA-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86/",
    category: "private",
    scope: "اپراتور تهران — چهار گروه خودرو، آپدیت ۱۴۰۵",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "خود را «نرخ اتحادیه» می‌نامد ولی اعدادش با جدول رسمی فرق دارد؛ به‌درستی در دسته خصوصی قرار گرفت",
  },
  {
    id: "EMDADHA",
    name: "امدادها",
    url: "https://emdadha.com/tow-truck/",
    category: "private",
    scope: "یدک‌کش سیار و استعلام آنلاین",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
  },
  {
    id: "EMDADCARTEHRAN",
    name: "امداد خودرو تهران",
    url: "https://emdadcartehran.ir/car-towing-price/",
    category: "private",
    scope: "تهران — تصریح می‌کند نرخش «کمتر از اتحادیه» است",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "تنها عدد صریح منتشرشده: هزینه هر رمپ پارکینگ",
  },
  {
    id: "HOMESERVIZE",
    name: "هوم‌سرویز",
    url: "https://m.homeservize.com/car-transportation/isfahan",
    category: "private",
    scope: "پلتفرم چندشهری — بازه واقعی سفارش‌ها در اصفهان و مشهد",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "منبع اصلی بازه حمل بین‌شهری با کفی",
  },
  {
    id: "TEJARATNEWS",
    name: "گزارش بازار تجارت‌نیوز — تعرفه امداد خودرو تهران ۱۴۰۴",
    url: "https://tejaratnews.com/reportage/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86-%DB%B1%DB%B4%DB%B0%DB%B4",
    category: "private",
    scope: "گزارش تحلیلی بازار تهران",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "بازه‌های اعلامی‌اش (۱۵۰٬۰۰۰ تا ۴۰۰٬۰۰۰) با هیچ منبع دیگری هم‌خوان نیست و کهنه است؛ عمداً وارد میانگین نشد",
  },
  {
    id: "BARETOO",
    name: "باره‌تو",
    url: "https://baretoo.com/%D9%87%D8%B2%DB%8C%D9%86%D9%87-%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A8%D8%A7%D8%B1%D8%A8%D8%B1%DB%8C-%D8%A8%DB%8C%D9%86-%D8%B4%D9%87%D8%B1%DB%8C/",
    category: "private",
    scope: "باربری بین‌شهری — فرمول نرخ‌گذاری",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "فقط فرمول (نرخ پایه × مسافت + هزینه ثابت) دارد، نه عدد مطلق",
  },
  {
    id: "EMDADYAR24",
    name: "امدادیار ۲۴",
    url: "https://emdadyar24.com/",
    category: "private",
    scope: "یدک‌کش و مکانیک سیار تهران",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "استعلام قیمت فقط تلفنی — جدول عمومی ندارد",
  },
  {
    id: "EMDADIE",
    name: "امدادیه",
    url: "https://www.emdadie.ir/",
    category: "private",
    scope: "امداد خودرو شبانه‌روزی تهران",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "استعلام قیمت فقط تلفنی — جدول عمومی ندارد",
  },
  {
    id: "UTRAVS",
    name: "یوتراوز (راهنمای حمل موتورسیکلت)",
    url: "https://utravs.com/umag/Travel-Guide/transporting-a-motorcycle-by-bus",
    category: "private",
    scope: "حمل موتورسیکلت با اتوبوس بین‌شهری، ۱۴۰۳",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "تنها منبع عددی منتشرشده برای حمل موتورسیکلت؛ کهنه (۱۴۰۳) و روش حمل متفاوت است",
  },
  {
    id: "MOTORCLUB",
    name: "موتورکلاب (پرسش و پاسخ کاربران)",
    url: "https://www.motorclub.ir/?post=1068",
    category: "private",
    scope: "نرخ نقل‌شده کاربران برای حمل موتورسیکلت تهران–تبریز",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "نرخ نقل‌قولی کاربر، نه تعرفه رسمی شرکت؛ اطمینان پایین",
  },

  /* ───────── دسته ۳: شرکت‌های پریمیوم ───────── */
  {
    id: "IRANIANEMDAD",
    name: "امداد خودرو (دامنه فارسی) — تعرفه ۱۴۰۴",
    url: "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
    category: "premium",
    scope: "تهران — چهار گروه خودرو، تخصصی خودروی لوکس و شاسی‌بلند",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "غنی‌ترین منبع پروژه: تنها جایی که نرخ توقف ساعتی، رمپ هر طبقه، ورودی طرح ترافیک و ایاب‌وذهاب لوکس را عدد داده است",
  },
  {
    id: "MERCEDESKHODRO",
    name: "مرسدس خودرو — تعرفه جرثقیل امداد خودرو",
    url: "https://mercedeskhodro.ir/tariff-for-car-rescue-crane/",
    category: "premium",
    scope: "خدمات تخصصی خودروی آلمانی",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "فقط عوامل مؤثر بر قیمت را توضیح می‌دهد (شب، تعطیلات، جاده صعب‌العبور)؛ عددی منتشر نکرده",
  },
  {
    id: "GHATARBAR",
    name: "قطاربار",
    url: "https://ghatarbar.ir/prices/",
    category: "premium",
    scope: "بسته‌بندی و حمل ریلی موتورسیکلت",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "فقط هزینه بسته‌بندی است، نه حمل؛ برای مقایسه سقف بازار موتورسیکلت مفید است",
  },
] as const satisfies readonly MarketProvider[]

export type MarketProviderId = (typeof marketProviders)[number]["id"]

const providerIndex = new Map<string, MarketProvider>(
  marketProviders.map((p) => [p.id, p as MarketProvider]),
)

export function getProvider(id: MarketProviderId): MarketProvider {
  const found = providerIndex.get(id)
  if (!found) throw new Error(`منبع ناشناخته: ${id}`)
  return found
}

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۳ — مشاهدات خام
   ═══════════════════════════════════════════════════════════════════════════
   هر سطر = یک عدد که واقعاً روی سایت آن شرکت منتشر شده است.
   همه مبالغ به تومان. درصدها عدد خام درصد (۲۰ یعنی ۲۰٪). نسبت‌ها ضریب. */

export type MarketObservation = {
  provider: MarketProviderId
  service: MarketServiceKey
  metric: MarketMetricKey
  value: number
  /** گروه خودرویی که این عدد به آن مربوط است */
  group?: string
  /** متن دقیق منتشرشده روی سایت */
  quote?: string
}

export const marketObservations: MarketObservation[] = [
  /* ─────────────────────────────────────────────────────────────────────────
     امداد خودرو کشوری ۱۵۹۳ — نرخ مصوب اتحادیه ۱۴۰۴  [official]
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "EMDAD1593", service: "towTruck", metric: "costAt10Km", value: 900_000, quote: "نیسان یدک کش — ورودی تا ۱۰ کیلومتر حمل" },
  { provider: "EMDAD1593", service: "towTruck", metric: "perKm", value: 25_000, quote: "کیلومتر اضافه" },
  { provider: "EMDAD1593", service: "wheelLift", metric: "costAt10Km", value: 1_000_000, quote: "نیسان چرخ گیر — ورودی تا ۱۰ کیلومتر" },
  { provider: "EMDAD1593", service: "wheelLift", metric: "perKm", value: 25_000 },
  { provider: "EMDAD1593", service: "flatbed", metric: "costAt10Km", value: 1_800_000, quote: "کامیونت خودرو سوار — ورودی تا ۱۰ کیلومتر" },
  { provider: "EMDAD1593", service: "flatbed", metric: "perKm", value: 30_000 },
  { provider: "EMDAD1593", service: "repair", metric: "baseFee", value: 800_000, quote: "تعمیر در محل با ورودی" },
  { provider: "EMDAD1593", service: "roadside", metric: "baseFee", value: 450_000, quote: "خدمات فنی بالینی (تعمیر سیار)" },
  { provider: "EMDAD1593", service: "towTruck", metric: "nightPct", value: 20, quote: "کلیه هزینه ها از ساعت ۲۴ الی ۶ بامداد ۲۰ درصد افزایش خواهند یافت" },
  { provider: "EMDAD1593", service: "flatbed", metric: "nightPct", value: 20 },
  { provider: "EMDAD1593", service: "towTruck", metric: "trafficPct", value: 40, quote: "جاده های صعب العبور و یک طرفه مشابه چالوس و هراز در ایام خاص ۴۰ درصد اضافه" },

  /* ─────────────────────────────────────────────────────────────────────────
     امدادکار (mdotcar) — نرخ مصوب اتحادیه  [official]
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "MDOTCAR", service: "flatbed", metric: "baseFee", value: 1_500_000, group: "گروه اول (پراید، ۲۰۶، ۴۰۵، سمند، ال۹۰)", quote: "حمل با کفی خودروبر — ورودی ۱٬۵۰۰٬۰۰۰" },
  { provider: "MDOTCAR", service: "flatbed", metric: "baseFee", value: 2_000_000, group: "گروه چهارم (بنز شاسی، لندکروزر، لکسوس)", quote: "حمل با کفی خودروبر — ورودی ۲ میلیون" },
  { provider: "MDOTCAR", service: "repair", metric: "arrivalFlat", value: 450_000, group: "گروه اول", quote: "ایاب و ذهاب ۴۵۰ هزار تومان — اجرت تعمیر توافقی" },
  { provider: "MDOTCAR", service: "repair", metric: "arrivalFlat", value: 500_000, group: "گروه سوم" },
  { provider: "MDOTCAR", service: "battery", metric: "arrivalFlat", value: 400_000, group: "گروه اول", quote: "باطری به باطری / تعویض فیوز / عیب یابی — ایاب و ذهاب ۴۰۰ هزار تومان" },
  { provider: "MDOTCAR", service: "battery", metric: "arrivalFlat", value: 450_000, group: "گروه دوم" },
  { provider: "MDOTCAR", service: "battery", metric: "arrivalFlat", value: 500_000, group: "گروه سوم" },
  { provider: "MDOTCAR", service: "roadside", metric: "arrivalFlat", value: 400_000, quote: "تعمیرات فوری — ایاب و ذهاب ۴۰۰ هزار تومان" },
  { provider: "MDOTCAR", service: "towTruck", metric: "nightPct", value: 25, quote: "ارائه خدمات امدادی در شیفت شب (ساعت ۲۱ الی ۶ صبح) مبلغ ۲۵٪ به جمع کل قیمت اضافه می شود" },
  { provider: "MDOTCAR", service: "flatbed", metric: "nightPct", value: 20, quote: "کفی خودروبر: ۱۲ شب تا ۶ صبح ۲۰ درصد" },
  { provider: "MDOTCAR", service: "towTruck", metric: "trafficPct", value: 20, quote: "حمل با نیسان جرثقیل: ترافیک سنگین ۲۰ درصد" },
  { provider: "MDOTCAR", service: "flatbed", metric: "trafficPct", value: 20, quote: "برف و باران: ۲۰٪" },
  { provider: "MDOTCAR", service: "repair", metric: "trafficPct", value: 30, quote: "جاده‌های کوهستانی: ۳۰ درصد" },
  { provider: "MDOTCAR", service: "towTruck", metric: "undergroundParkingFee", value: 70_000, quote: "خارج نمودن خودرو در طبقه منفی یک، مبلغ ۷۰ هزار تومان" },

  /* ─────────────────────────────────────────────────────────────────────────
     سنجاق — قیمت میانه بازار خصوصی، آذر ۱۴۰۴  [private]
     مقادیر = میانه بازه منتشرشده
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "SANJAGH", service: "towTruck", metric: "baseFee", value: 656_500, quote: "خودروی سبک — ورودی ۵۶۵٬۰۰۰ تا ۷۴۸٬۰۰۰" },
  { provider: "SANJAGH", service: "towTruck", metric: "perKm", value: 25_200, quote: "حمل خودرو سبک — هر کیلومتر ۲۱٬۷۰۰ تا ۲۸٬۷۰۰" },
  { provider: "SANJAGH", service: "wheelLift", metric: "baseFee", value: 885_500, quote: "خودروی نیمه سنگین — ورودی ۷۶۱٬۰۰۰ تا ۱٬۰۱۰٬۰۰۰" },
  { provider: "SANJAGH", service: "wheelLift", metric: "perKm", value: 35_350, quote: "حمل خودروی نیمه سنگین — هر کیلومتر ۳۰٬۴۰۰ تا ۴۰٬۳۰۰" },
  { provider: "SANJAGH", service: "flatbed", metric: "baseFee", value: 1_510_000, quote: "خودرو با کفی — ورودی ۱٬۳۰۰٬۰۰۰ تا ۱٬۷۲۰٬۰۰۰" },
  { provider: "SANJAGH", service: "flatbed", metric: "perKm", value: 50_500, quote: "حمل خودرو با کفی — هر کیلومتر ۴۳٬۵۰۰ تا ۵۷٬۵۰۰" },
  { provider: "SANJAGH", service: "flatbed", metric: "nightPct", value: 20, quote: "۱۲ شب تا ۶ صبح شامل شرایط ویژه می شود — کل کار ۲۰٪" },
  { provider: "SANJAGH", service: "flatbed", metric: "trafficPct", value: 20, quote: "بارندگی، ترافیک سنگین، جاده های کوهستانی، بار و اضافه وزن — کل کار ۲۰٪" },
  { provider: "SANJAGH", service: "suv", metric: "suvRatio", value: 1.349, quote: "محاسبه از داده منتشرشده: ورودی نیمه‌سنگین ۸۸۵٬۵۰۰ ÷ ورودی سبک ۶۵۶٬۵۰۰" },
  { provider: "SANJAGH", service: "suv", metric: "suvRatio", value: 1.403, quote: "محاسبه از داده منتشرشده: کیلومتری نیمه‌سنگین ۳۵٬۳۵۰ ÷ کیلومتری سبک ۲۵٬۲۰۰" },

  /* ─────────────────────────────────────────────────────────────────────────
     آچاره  [private]
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "ACHAREH", service: "towTruck", metric: "baseFee", value: 850_000, group: "خودروی ایرانی" },
  { provider: "ACHAREH", service: "towTruck", metric: "perKm", value: 25_000, group: "خودروی ایرانی" },
  { provider: "ACHAREH", service: "towTruck", metric: "baseFee", value: 950_000, group: "خودروی چینی" },
  { provider: "ACHAREH", service: "towTruck", metric: "perKm", value: 30_000, group: "خودروی چینی" },
  { provider: "ACHAREH", service: "luxury", metric: "baseFee", value: 1_100_000, group: "ژاپنی / کره‌ای / آلمانی" },
  { provider: "ACHAREH", service: "luxury", metric: "perKm", value: 40_000, group: "ژاپنی / کره‌ای / آلمانی" },
  { provider: "ACHAREH", service: "flatbed", metric: "baseFee", value: 2_500_000, group: "همه خودروها", quote: "کفی خودروبر — ورودی ۲٬۵۰۰٬۰۰۰" },
  { provider: "ACHAREH", service: "flatbed", metric: "perKm", value: 35_000 },
  { provider: "ACHAREH", service: "suv", metric: "baseFee", value: 1_100_000, group: "وانت / نیسان" },
  { provider: "ACHAREH", service: "suv", metric: "perKm", value: 30_000, group: "وانت / نیسان" },
  { provider: "ACHAREH", service: "luxury", metric: "luxuryRatio", value: 1.294, quote: "محاسبه: ۱٬۱۰۰٬۰۰۰ ÷ ۸۵۰٬۰۰۰" },
  { provider: "ACHAREH", service: "suv", metric: "suvRatio", value: 1.294, quote: "محاسبه: ۱٬۱۰۰٬۰۰۰ ÷ ۸۵۰٬۰۰۰" },

  /* ─────────────────────────────────────────────────────────────────────────
     امدادها  [private]
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "EMDADHA", service: "towTruck", metric: "baseFee", value: 850_000 },
  { provider: "EMDADHA", service: "towTruck", metric: "perKm", value: 35_000 },

  /* ─────────────────────────────────────────────────────────────────────────
     یدک‌کش (yadak-kesh.ir)  [private]
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "YADAKKESH", service: "towTruck", metric: "baseFee", value: 800_000, group: "گروه یک (پراید، پژو، ریو، رانا، ساینا، تیبا)" },
  { provider: "YADAKKESH", service: "towTruck", metric: "perKm", value: 30_000, group: "گروه یک" },
  { provider: "YADAKKESH", service: "towTruck", metric: "baseFee", value: 900_000, group: "گروه دو (دنا، تارا، شاهین، ال۹۰، مزدا۳، چینی‌ها)" },
  { provider: "YADAKKESH", service: "towTruck", metric: "perKm", value: 35_000, group: "گروه دو" },
  { provider: "YADAKKESH", service: "luxury", metric: "baseFee", value: 1_200_000, group: "گروه سه (همه خودروهای خارجی)", quote: "کیلومتری ۴۰ هزار تومان و ورودی ۱٬۲۰۰٬۰۰۰ تومان" },
  { provider: "YADAKKESH", service: "luxury", metric: "perKm", value: 40_000, group: "گروه سه" },
  { provider: "YADAKKESH", service: "suv", metric: "baseFee", value: 1_500_000, group: "شاسی‌بلند با چرخ‌گیر", quote: "کیلومتری ۵۰ هزار تومان و ورودی ۱٬۵۰۰٬۰۰۰ تومان" },
  { provider: "YADAKKESH", service: "suv", metric: "perKm", value: 50_000, group: "شاسی‌بلند" },
  { provider: "YADAKKESH", service: "towTruck", metric: "undergroundParkingFee", value: 300_000, quote: "هزینه یدک کشیدن خودرو از پارکینگ ها در طبقات منفی تا سطح جاده ۳۰۰ هزار تومان" },
  { provider: "YADAKKESH", service: "luxury", metric: "luxuryRatio", value: 1.5, quote: "محاسبه: ورودی ۱٬۲۰۰٬۰۰۰ ÷ ۸۰۰٬۰۰۰" },
  { provider: "YADAKKESH", service: "luxury", metric: "luxuryRatio", value: 1.333, quote: "محاسبه: کیلومتری ۴۰٬۰۰۰ ÷ ۳۰٬۰۰۰" },
  { provider: "YADAKKESH", service: "suv", metric: "suvRatio", value: 1.875, quote: "محاسبه: ورودی ۱٬۵۰۰٬۰۰۰ ÷ ۸۰۰٬۰۰۰" },
  { provider: "YADAKKESH", service: "suv", metric: "suvRatio", value: 1.667, quote: "محاسبه: کیلومتری ۵۰٬۰۰۰ ÷ ۳۰٬۰۰۰" },

  /* ─────────────────────────────────────────────────────────────────────────
     امداد خودرو تهران  [private]
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "EMDADCARTEHRAN", service: "towTruck", metric: "undergroundParkingFee", value: 250_000, quote: "هر رمپ معمولاً حدود ۲۵۰ هزار تومان هزینه دارد" },

  /* ─────────────────────────────────────────────────────────────────────────
     هوم‌سرویز  [private]
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "HOMESERVIZE", service: "intercity", metric: "baseFee", value: 3_000_000, quote: "حمل خودرو با کفی ۲٬۰۰۰٬۰۰۰ تا ۴٬۰۰۰٬۰۰۰ (میانه بازه)" },
  { provider: "HOMESERVIZE", service: "towTruck", metric: "baseFee", value: 750_000, quote: "حمل با نیسان ۵۰۰٬۰۰۰ تا ۱٬۰۰۰٬۰۰۰ (میانه بازه)" },

  /* ─────────────────────────────────────────────────────────────────────────
     حمل موتورسیکلت  [private — داده ضعیف]
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "UTRAVS", service: "motorcycle", metric: "baseFee", value: 500_000, quote: "حمل موتورسیکلت با اتوبوس ۳۰۰٬۰۰۰ تا ۷۰۰٬۰۰۰ (۱۴۰۳، میانه بازه)" },
  { provider: "MOTORCLUB", service: "motorcycle", metric: "baseFee", value: 600_000, quote: "تهران–تبریز حدود ۶۰۰٬۰۰۰ بدون بیمه (نقل‌قول کاربر)" },
  { provider: "GHATARBAR", service: "motorcycle", metric: "baseFee", value: 2_200_000, quote: "بسته‌بندی موتورسیکلت ۱٬۹۰۰٬۰۰۰ تا ۲٬۵۰۰٬۰۰۰ (فقط بسته‌بندی، نه حمل)" },

  /* ─────────────────────────────────────────────────────────────────────────
     امداد خودرو (دامنه فارسی) — تعرفه ۱۴۰۴  [premium]
     غنی‌ترین منبع: تنها جایی که توقف ساعتی و رمپ هر طبقه را عدد داده
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "IRANIANEMDAD", service: "towTruck", metric: "baseFee", value: 700_000, group: "نیسان جرثقیل" },
  { provider: "IRANIANEMDAD", service: "towTruck", metric: "perKm", value: 30_000, group: "نیسان جرثقیل" },
  { provider: "IRANIANEMDAD", service: "flatbed", metric: "baseFee", value: 1_800_000, group: "گروه یک" },
  { provider: "IRANIANEMDAD", service: "flatbed", metric: "baseFee", value: 2_000_000, group: "گروه دو" },
  { provider: "IRANIANEMDAD", service: "flatbed", metric: "perKm", value: 35_000, group: "گروه دو" },
  { provider: "IRANIANEMDAD", service: "luxury", metric: "baseFee", value: 3_000_000, group: "گروه سه (بنز، بی‌ام‌و، سوناتا، اسپورتیج، لکسوس سواری)", quote: "ورودی ۳٬۰۰۰٬۰۰۰ تومان، کیلومتری ۵۵٬۰۰۰ تومان" },
  { provider: "IRANIANEMDAD", service: "luxury", metric: "perKm", value: 55_000, group: "گروه سه" },
  { provider: "IRANIANEMDAD", service: "luxury", metric: "arrivalFlat", value: 600_000, group: "گروه سه", quote: "ایاب و ذهاب ۶۰۰٬۰۰۰ تومان" },
  { provider: "IRANIANEMDAD", service: "suv", metric: "baseFee", value: 3_000_000, group: "گروه چهار (بنز شاسی، لندکروز، موهاوی، پاژن، هایلوکس)" },
  { provider: "IRANIANEMDAD", service: "suv", metric: "perKm", value: 55_000, group: "گروه چهار" },
  { provider: "IRANIANEMDAD", service: "suv", metric: "arrivalFlat", value: 700_000, group: "گروه چهار", quote: "ایاب و ذهاب ۷۰۰٬۰۰۰ تومان" },
  { provider: "IRANIANEMDAD", service: "flatbed", metric: "undergroundParkingFee", value: 300_000, quote: "رمپ پارکینگ هر طبقه جهت حمل ۳۰۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "wheelLift", metric: "waitingPerHour", value: 300_000, quote: "هرساعت توقف نیسان چرخگیر ۳۰۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "flatbed", metric: "waitingPerHour", value: 500_000, quote: "هرساعت توقف خودروبر ۵۰۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "battery", metric: "baseFee", value: 600_000, group: "خودروی خارجی", quote: "باطری به باطری خارجی ۶۰۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "battery", metric: "baseFee", value: 650_000, group: "شاسی بلند", quote: "باطری به باطری شاسی بلند ۶۵۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "repair", metric: "baseFee", value: 550_000, group: "ایرانی", quote: "تعویض زاپاس ایرانی ۵۵۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "repair", metric: "baseFee", value: 600_000, group: "خارجی", quote: "تعویض زاپاس خارجی ۶۰۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "repair", metric: "baseFee", value: 700_000, group: "شاسی بلند", quote: "پنچری شاسی بلند ۷۰۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "roadside", metric: "baseFee", value: 500_000, quote: "۱۰ لیتر بنزین + ایاب و ذهاب ۵۰۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "luxury", metric: "luxuryRatio", value: 1.5, quote: "محاسبه: ورودی گروه سه ۳٬۰۰۰٬۰۰۰ ÷ گروه دو ۲٬۰۰۰٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "luxury", metric: "luxuryRatio", value: 1.571, quote: "محاسبه: کیلومتری ۵۵٬۰۰۰ ÷ ۳۵٬۰۰۰" },
  { provider: "IRANIANEMDAD", service: "suv", metric: "suvRatio", value: 1.5, quote: "محاسبه: ورودی گروه چهار ۳٬۰۰۰٬۰۰۰ ÷ گروه دو ۲٬۰۰۰٬۰۰۰" },
]

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۴ — موتور آماری
   ═══════════════════════════════════════════════════════════════════════════
   کمینه، بیشینه، میانه، میانگین و انحراف معیار به‌صورت خودکار محاسبه می‌شوند.
   هیچ عددی دستی وارد نمی‌شود. */

export type MarketStats = {
  /** تعداد مشاهدات */
  n: number
  /** تعداد شرکت‌های متمایز */
  companies: number
  /** شناسه شرکت‌های شرکت‌کننده */
  companyIds: string[]
  /** آدرس صفحه تعرفه شرکت‌های شرکت‌کننده */
  sourceUrls: string[]
  min: number
  max: number
  median: number
  mean: number
  /** انحراف معیار نمونه — فقط وقتی n ≥ 3 معنا دارد، در غیر این صورت null */
  stdev: number | null
  values: number[]
}

function median(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}

/** آمار یک مجموعه مشاهده */
export function summarize(observations: MarketObservation[]): MarketStats | null {
  if (observations.length === 0) return null

  const values = observations.map((o) => o.value)
  const sorted = [...values].sort((a, b) => a - b)
  const mean = values.reduce((s, v) => s + v, 0) / values.length

  let stdev: number | null = null
  if (values.length >= 3) {
    const variance =
      values.reduce((s, v) => s + (v - mean) ** 2, 0) / (values.length - 1)
    stdev = Math.sqrt(variance)
  }

  const companyIds = Array.from(new Set(observations.map((o) => o.provider)))

  return {
    n: values.length,
    companies: companyIds.length,
    companyIds,
    sourceUrls: companyIds.map((id) => getProvider(id as MarketProviderId).url),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    median: median(sorted),
    mean,
    stdev,
    values: sorted,
  }
}

export type ObservationFilter = {
  services?: MarketServiceKey[]
  metrics?: MarketMetricKey[]
  categories?: MarketCategory[]
  providers?: MarketProviderId[]
}

/** فیلتر مشاهدات خام */
export function selectObservations(
  filter: ObservationFilter,
): MarketObservation[] {
  return marketObservations.filter((o) => {
    if (filter.services && !filter.services.includes(o.service)) return false
    if (filter.metrics && !filter.metrics.includes(o.metric)) return false
    if (filter.providers && !filter.providers.includes(o.provider)) return false
    if (filter.categories) {
      const cat = getProvider(o.provider).category
      if (!filter.categories.includes(cat)) return false
    }
    return true
  })
}

/** آمار یک شاخص با فیلتر دلخواه */
export function statsFor(filter: ObservationFilter): MarketStats | null {
  return summarize(selectObservations(filter))
}

/**
 * مقایسه سه‌گانه یک شاخص: رسمی در برابر خصوصی در برابر پریمیوم.
 * این تابع قلب سیاست «هرگز فقط تعرفه رسمی» است.
 */
export type CategoryComparison = {
  services: MarketServiceKey[]
  metrics: MarketMetricKey[]
  official: MarketStats | null
  private: MarketStats | null
  premium: MarketStats | null
  /** بازار واقعی = خصوصی + پریمیوم. مبنای پیش‌فرض‌های ما. */
  realMarket: MarketStats | null
  /** اختلاف درصدی میانه بازار خصوصی نسبت به میانه تعرفه رسمی */
  privateVsOfficialPct: number | null
}

export function compareCategories(
  services: MarketServiceKey[],
  metrics: MarketMetricKey[],
): CategoryComparison {
  const base = { services, metrics }
  const official = statsFor({ ...base, categories: ["official"] })
  const priv = statsFor({ ...base, categories: ["private"] })
  const premium = statsFor({ ...base, categories: ["premium"] })
  const realMarket = statsFor({ ...base, categories: ["private", "premium"] })

  const privateVsOfficialPct =
    official && priv && official.median !== 0
      ? ((priv.median - official.median) / official.median) * 100
      : null

  return {
    services,
    metrics,
    official,
    private: priv,
    premium,
    realMarket,
    privateVsOfficialPct,
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۵ — گزارش‌گیری
   ═══════════════════════════════════════════════════════════════════════════ */

/** خلاصه پوشش تحقیق — برای صفحه شفافیت و برای گزارش به‌روزرسانی */
export function researchCoverage() {
  const withTable = marketProviders.filter((p) => p.hasPublishedTable)
  const byCategory = (c: MarketCategory) =>
    marketProviders.filter((p) => p.category === c)

  return {
    totalProviders: marketProviders.length,
    providersWithPublishedTable: withTable.length,
    providersWithoutTable: marketProviders.length - withTable.length,
    official: byCategory("official").length,
    private: byCategory("private").length,
    premium: byCategory("premium").length,
    totalObservations: marketObservations.length,
    researchedOn: marketProviders[0].researchedOn,
  }
}

/** جدول متنی مقایسه سه دسته — برای چاپ در گزارش به‌روزرسانی */
export function comparisonReport(
  rows: Array<{
    label: string
    services: MarketServiceKey[]
    metrics: MarketMetricKey[]
  }>,
): string {
  const fmt = (n: number | null | undefined) =>
    n === null || n === undefined ? "—" : Math.round(n).toLocaleString("en-US")

  const lines: string[] = [
    "| شاخص | رسمی (میانه) | خصوصی (میانه) | پریمیوم (میانه) | خصوصی/رسمی | n خصوصی | انحراف معیار خصوصی |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ]

  for (const row of rows) {
    const c = compareCategories(row.services, row.metrics)
    lines.push(
      `| ${row.label} | ${fmt(c.official?.median)} | ${fmt(c.private?.median)} | ${fmt(
        c.premium?.median,
      )} | ${
        c.privateVsOfficialPct === null
          ? "—"
          : `${c.privateVsOfficialPct > 0 ? "+" : ""}${c.privateVsOfficialPct.toFixed(0)}٪`
      } | ${c.private?.n ?? 0} | ${fmt(c.private?.stdev)} |`,
    )
  }

  return lines.join("\n")
}
