/**
 * pricing/defaults.ts — مقادیر پیش‌فرض کارخانه
 * ════════════════════════════════════════════════
 * تنها مسئولیت: نگهداری اعداد پیش‌فرض اولیه.
 *
 * ⚠️ مدیر محترم: برای تغییر قیمت‌ها این فایل را دست نزنید.
 * همه این اعداد از پنل مدیریت قیمت (آدرس /admin/pricing) قابل ویرایش‌اند.
 * این فایل فقط وقتی استفاده می‌شود که هنوز هیچ تغییری ذخیره نکرده باشید،
 * یا وقتی دکمه «بازگرداندن به پیش‌فرض کارخانه» را بزنید.
 *
 * منبع اعداد: مهاجرت خودکار از موتور قدیم (config/pricing.ts نسخه ۴)
 * تاریخ تحقیق بازار: ۱۴۰۵/۰۵/۱۲
 */

import type {
  CoefficientTables,
  DistanceBand,
  FallbackStep,
  GeneralSettings,
  InspectionRules,
  InsuranceRules,
  PricingConfig,
  RegionalEstimate,
  ServiceDefinition,
  WaybillRules,
} from "./types"
import { defaultCityTariffs, TEHRAN_ENTRY_FEE_DEFAULT } from "./data/city-tariffs"

/** نسخه ساختار داده. اگر عوض شود، تنظیمات ذخیره‌شده به‌صورت خودکار مهاجرت می‌کنند. */
export const SCHEMA_VERSION = 1

/* ──────────────────────────────────────────────────────────
   تنظیمات عمومی
   ────────────────────────────────────────────────────────── */

export const defaultGeneral: GeneralSettings = {
  currency: "تومان",

  cityPerKm: 43_000,
  intercityPerKm: 26_000,
  minimumCharge: 600_000,
  maxDistanceKm: 1_500,

  nightCoefficient: 1.25,
  nightFromHour: 22,
  nightToHour: 6,
  holidayCoefficient: 1.25,
  trafficCoefficient: 1.2,

  freeWaitingMinutes: 15,
  waitingPerMinute: 6_500,
  parkingFee: 350_000,
  loadingFee: 450_000,
  extraStopFee: 350_000,
  cityEntryFee: TEHRAN_ENTRY_FEE_DEFAULT,

  vatPercent: 9,
  vatEnabled: false,

  roundingEnabled: true,
  roundTo: 50_000,
  roundingMode: "nearest",

  rangeSpreadPercent: 12,
  globalAdjustmentPercent: 0,
  tariffVsDistanceWarnPercent: 25,

  avgSpeedCityKmh: 30,
  avgSpeedIntercityKmh: 65,
}

/* ──────────────────────────────────────────────────────────
   سرویس‌ها — مهاجرت‌شده از pricingBook قدیم
   ────────────────────────────────────────────────────────── */

const ALL_CARS = [
  "sedan",
  "suv",
  "pickup",
  "van",
  "lux",
  "sport",
  "classic",
  "electric",
  "commercial",
] as const

export const defaultServices: ServiceDefinition[] = [
  {
    id: "kafi",
    title: "کفی خودروبر",
    description: "امن‌ترین روش حمل — خودرو کاملاً روی کفی، بدون تماس با جاده",
    href: "/khodrobar/",
    basePrice: 3_500_000,
    perKm: 43_000,
    minPrice: 3_500_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 1,
    color: "#F5A623",
    emergency: false,
    etaMinutes: 30,
    supportedVehicles: [...ALL_CARS],
    intercityCapable: true,
    needsDestination: true,
    needsCondition: true,
    useCityTariff: true,
    waybillApplies: true,
    insuranceApplies: true,
    notes: "سرویس اصلی مجموعه. جدول تعرفه شهرها روی این سرویس فعال است.",
  },
  {
    id: "expert-flatbed",
    title: "همراه با کارشناس",
    description: "کفی خودروبر + کارشناس خودرو — خودرو پیش از حمل کارشناسی و مستند می‌شود",
    href: "/services/expert-flatbed/",
    basePrice: 3_500_000,
    perKm: 43_000,
    minPrice: 3_500_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 2,
    color: "#8B5CF6",
    emergency: false,
    etaMinutes: 45,
    supportedVehicles: [...ALL_CARS],
    intercityCapable: true,
    needsDestination: true,
    needsCondition: true,
    useCityTariff: true,
    waybillApplies: true,
    insuranceApplies: true,
    inspectionApplies: true,
    notes:
      "سرویس پرمیوم مجموعه. هزینه حمل و کارمزد کارشناسی جداگانه محاسبه می‌شوند و در صورت سفارش هم‌زمان، تخفیف بسته اعمال می‌شود. اعداد کارشناسی در بخش «کارشناسی» پنل قابل ویرایش است.",
  },
  {
    id: "intercity",
    title: "حمل خودرو بین‌شهری",
    description: "حمل درب‌به‌درب بین شهرها با بارنامه و بیمه حمل",
    href: "/services/haml-beynshahri/",
    basePrice: 3_500_000,
    perKm: 26_000,
    minPrice: 3_500_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 3,
    color: "#2F80ED",
    emergency: false,
    etaMinutes: 90,
    supportedVehicles: [...ALL_CARS],
    intercityCapable: true,
    needsDestination: true,
    needsCondition: true,
    useCityTariff: true,
    waybillApplies: true,
    insuranceApplies: true,
    inspectionApplies: true,
    notes: "برای مقاصد خارج از استان تهران. اولویت با جدول تعرفه است. کارشناسی خودرو برای خرید از شهر دیگر روی این سرویس هم فعال است.",
  },
  {
    id: "yadak",
    title: "یدک‌کش",
    description: "برای جابه‌جایی کوتاه خودروهای سالم یا انتقال به تعمیرگاه",
    href: "/services/yadak-kesh/",
    basePrice: 800_000,
    perKm: 30_000,
    minPrice: 1_150_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 4,
    color: "#27AE60",
    emergency: false,
    etaMinutes: 25,
    supportedVehicles: ["sedan", "suv", "pickup", "van"],
    intercityCapable: false,
    needsDestination: true,
    needsCondition: true,
    useCityTariff: false,
    waybillApplies: false,
    insuranceApplies: false,
    notes: "حداکثر ۶۰ کیلومتر توصیه می‌شود.",
  },
  {
    id: "emdad",
    title: "امداد خودرو سیار",
    description: "اعزام امدادگر برای عیب‌یابی و رفع خرابی در محل",
    href: "/services/emdad-khodro/",
    basePrice: 600_000,
    perKm: null,
    minPrice: 600_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 5,
    color: "#D93025",
    emergency: true,
    etaMinutes: 20,
    supportedVehicles: [...ALL_CARS],
    intercityCapable: false,
    needsDestination: false,
    needsCondition: false,
    useCityTariff: false,
    waybillApplies: false,
    insuranceApplies: false,
    inspectionApplies: false,
  },
  {
    id: "battery",
    title: "باتری‌به‌دست سیار",
    description: "استارت با باتری کمکی یا تعویض باتری در محل",
    href: "/services/emdad-khodro/",
    basePrice: 600_000,
    perKm: null,
    minPrice: 600_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 6,
    color: "#F2C94C",
    emergency: true,
    etaMinutes: 20,
    supportedVehicles: [...ALL_CARS],
    intercityCapable: false,
    needsDestination: false,
    needsCondition: false,
    useCityTariff: false,
    waybillApplies: false,
    insuranceApplies: false,
  },
  {
    id: "repair",
    title: "تعمیر اضطراری در محل",
    description: "مکانیک سیار برای خرابی‌های قابل رفع در محل",
    href: "/services/emdad-khodro/",
    basePrice: 950_000,
    perKm: null,
    minPrice: 950_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 7,
    color: "#9B51E0",
    emergency: true,
    etaMinutes: 30,
    supportedVehicles: [...ALL_CARS],
    intercityCapable: false,
    needsDestination: false,
    needsCondition: false,
    useCityTariff: false,
    waybillApplies: false,
    insuranceApplies: false,
  },
  {
    id: "winch",
    title: "رهاسازی و وینچ",
    description: "خارج کردن خودرو از گل، برف، کانال یا پارکینگ",
    href: "/services/emdad-khodro/",
    basePrice: 1_500_000,
    perKm: null,
    minPrice: 1_500_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 8,
    color: "#EB5757",
    emergency: true,
    etaMinutes: 40,
    supportedVehicles: [...ALL_CARS],
    intercityCapable: false,
    needsDestination: false,
    needsCondition: false,
    useCityTariff: false,
    waybillApplies: false,
    insuranceApplies: false,
  },
  {
    id: "motorcycle",
    title: "حمل موتورسیکلت",
    description: "حمل امن موتور روی کفی با مهار مخصوص",
    href: "/khodrobar/",
    basePrice: 750_000,
    perKm: 27_000,
    minPrice: 1_000_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 9,
    color: "#56CCF2",
    emergency: false,
    etaMinutes: 35,
    supportedVehicles: ["motorcycle"],
    intercityCapable: true,
    needsDestination: true,
    needsCondition: false,
    useCityTariff: false,
    waybillApplies: true,
    insuranceApplies: false,
    inspectionApplies: false,
    notes: "تعرفه جدول شهرها مخصوص خودرو است، برای موتور محاسبه کیلومتری انجام می‌شود.",
  },
]

/* ──────────────────────────────────────────────────────────
   پله‌های مسافت
   معادل ساده‌شده منطق قدیمی longDistanceThresholdKm=300 / longDistanceMultiplier=0.85
   ────────────────────────────────────────────────────────── */

export const defaultDistanceBands: DistanceBand[] = [
  { id: "b1", fromKm: 0, toKm: 20, perKm: 43_000, label: "۰ تا ۲۰ کیلومتر — داخل شهر", enabled: true },
  { id: "b2", fromKm: 20, toKm: 50, perKm: 38_000, label: "۲۰ تا ۵۰ کیلومتر — حومه", enabled: true },
  { id: "b3", fromKm: 50, toKm: 100, perKm: 32_000, label: "۵۰ تا ۱۰۰ کیلومتر — حومه دور", enabled: true },
  { id: "b4", fromKm: 100, toKm: 300, perKm: 26_000, label: "۱۰۰ تا ۳۰۰ کیلومتر — بین‌شهری", enabled: true },
  { id: "b5", fromKm: 300, toKm: null, perKm: 22_000, label: "بیش از ۳۰۰ کیلومتر — مسیر بلند", enabled: true },
]

/* ──────────────────────────────────────────────────────────
   بیمه — درصد فعلی مجموعه ۰٫۱۵٪ از ارزش خودرو است
   ────────────────────────────────────────────────────────── */

const B = 1_000_000_000
const M = 1_000_000

export const defaultInsurance: InsuranceRules = {
  enabled: true,
  defaultFee: 500_000,
  brackets: [
    { id: "i1", fromValue: 0, toValue: 300 * M, percent: 0.15, minFee: 300_000, maxFee: 0, label: "تا ۳۰۰ میلیون تومان", enabled: true },
    { id: "i2", fromValue: 300 * M, toValue: 700 * M, percent: 0.15, minFee: 300_000, maxFee: 0, label: "۳۰۰ تا ۷۰۰ میلیون تومان", enabled: true },
    { id: "i3", fromValue: 700 * M, toValue: 1 * B, percent: 0.15, minFee: 400_000, maxFee: 0, label: "۷۰۰ میلیون تا ۱ میلیارد تومان", enabled: true },
    { id: "i4", fromValue: 1 * B, toValue: 2 * B, percent: 0.15, minFee: 500_000, maxFee: 0, label: "۱ تا ۲ میلیارد تومان", enabled: true },
    { id: "i5", fromValue: 2 * B, toValue: null, percent: 0.15, minFee: 700_000, maxFee: 0, label: "بیش از ۲ میلیارد تومان", enabled: true },
  ],
}

/* ──────────────────────────────────────────────────────────
   بارنامه
   ────────────────────────────────────────────────────────── */

export const defaultWaybill: WaybillRules = {
  enabled: true,
  mode: "fixed",
  fixedAmount: 200_000,
  percent: 0,
  perKm: 0,
  minAmount: 0,
  maxAmount: 0,
  intercityOnly: true,
}

/* ──────────────────────────────────────────────────────────
   ضرایب
   ────────────────────────────────────────────────────────── */

/* ────────────────────────────────────────────
   کارشناسی خودرو — سرویس «همراه با کارشناس»

   مبنای اعداد (تحقیق بازار کارشناسی خودروی ایران):
   • کارشناسی سیار رنگ و بدنه در تهران: حدود ۸۵۰ هزار تا ۱٫۵ میلیون تومان
   • کارشناسی جامع (بدنه + فنی + دیاگ): حدود ۲ تا ۳ میلیون تومان
   • خودروهای بالای ۴ میلیارد: عرف بازار ۰٫۱٪ ارزش خودروست
   • کارشناسی خودروی وارداتی: به دلیل کنترل VIN، سوابق خارجی و گمرک گران‌تر است
   • تخفیف بسته: چون کارشناس و کفی در یک اعزام می‌روند، هزینه سفر دوبار نمی‌شود
   ──────────────────────────────────────────── */

export const defaultInspection: InspectionRules = {
  enabled: true,
  baseFee: 1_200_000,
  minFee: 1_400_000,
  maxFee: 0,

  types: [
    {
      id: "zero-km",
      label: "خودروی صفر کیلومتر",
      description:
        "کنترل تحویل خودروی صفر از نمایندگی: تطابق شماره شاسی و موتور با قرارداد، ضخامت رنگ کارخانه، خط و خش حمل، کارکرد زیر ۵۰ کیلومتر، سلامت تجهیزات و کامل بودن مدارک و لوازم همراه.",
      surcharge: 300_000,
      coefficient: 1,
      checkpoints: 96,
      durationMinutes: 45,
      enabled: true,
    },
    {
      id: "used",
      label: "خودروی کارکرده",
      description:
        "کارشناسی کامل خودروی دست دوم: ضخامت‌سنجی تمام قطعات بدنه، تشخیص تعویضی و صافکاری، تست دیاگ موتور و گیربکس، بررسی شاسی، تعلیق، ترمز و استعلام دستکاری کیلومترشمار.",
      surcharge: 800_000,
      coefficient: 1,
      checkpoints: 168,
      durationMinutes: 75,
      enabled: true,
    },
    {
      id: "imported",
      label: "خودروی وارداتی",
      description:
        "علاوه بر کارشناسی کامل، کنترل VIN و سوابق خارجی خودرو، تطابق مدارک گمرکی و ترخیص، بررسی تغییرات فنی مخصوص بازار ایران و تأمین قطعات یدکی.",
      surcharge: 1_500_000,
      coefficient: 1.15,
      checkpoints: 192,
      durationMinutes: 100,
      enabled: true,
    },
    {
      id: "luxury",
      label: "خودروی لوکس و کلاسیک",
      description:
        "کارشناسی تخصصی خودروی لوکس: بررسی اصالت قطعات، کنترل سوابق سرویس رسمی، سامانه‌های الکترونیکی پیچیده، تعلیق بادی و ارزش‌گذاری دقیق بازار.",
      surcharge: 2_200_000,
      coefficient: 1.25,
      checkpoints: 210,
      durationMinutes: 120,
      enabled: true,
    },
  ],

  valueBrackets: [
    {
      id: "iv-1",
      fromValue: 0,
      toValue: 1_000_000_000,
      extraFee: 0,
      percentOfValue: 0,
      label: "تا ۱ میلیارد تومان",
      enabled: true,
    },
    {
      id: "iv-2",
      fromValue: 1_000_000_000,
      toValue: 2_500_000_000,
      extraFee: 300_000,
      percentOfValue: 0,
      label: "۱ تا ۲٫۵ میلیارد تومان",
      enabled: true,
    },
    {
      id: "iv-3",
      fromValue: 2_500_000_000,
      toValue: 4_000_000_000,
      extraFee: 800_000,
      percentOfValue: 0,
      label: "۲٫۵ تا ۴ میلیارد تومان",
      enabled: true,
    },
    {
      id: "iv-4",
      fromValue: 4_000_000_000,
      toValue: null,
      extraFee: 0,
      percentOfValue: 0.1,
      label: "بالای ۴ میلیارد تومان",
      enabled: true,
    },
  ],

  vehicleClassCoefficients: [
    { id: "sedan", label: "سواری", value: 1, help: "حالت مبنای کارشناسی.", enabled: true },
    { id: "suv", label: "شاسی‌بلند", value: 1.1, help: "قطعات بیشتر و زیربندی بزرگ‌تر — زمان بازدید بیشتر.", enabled: true },
    { id: "pickup", label: "وانت / پیکاپ", value: 1.1, help: "بررسی اتاق بار و شاسی جداگانه لازم است.", enabled: true },
    { id: "van", label: "ون / مینی‌بوس", value: 1.15, help: "تعداد قطعات بدنه و صندلی بالاتر.", enabled: true },
    { id: "lux", label: "خودروی لوکس", value: 1.3, help: "مسئولیت سنگین‌تر و نیاز به کارشناس متخصص برند.", enabled: true },
    { id: "sport", label: "خودروی اسپرت", value: 1.3, help: "موتور و تعلیق خاص، نیاز به دیاگ اختصاصی.", enabled: true },
    { id: "classic", label: "خودروی کلاسیک", value: 1.35, help: "اصالت‌سنجی قطعات و ارزش‌گذاری تخصصی می‌خواهد.", enabled: true },
    { id: "electric", label: "خودروی برقی", value: 1.25, help: "تست سلامت باتری و سامانه شارژ تخصصی است.", enabled: true },
    { id: "commercial", label: "خودروی سنگین / تجاری", value: 1.4, help: "بازدید شاسی، محورها و سوابق کاری زمان‌بر است.", enabled: true },
    { id: "motorcycle", label: "موتورسیکلت", value: 0.7, help: "قطعات کمتر و بازدید سریع‌تر.", enabled: true },
  ],

  writtenReportFee: 450_000,
  photoReportFee: 250_000,
  photoReportIncluded: true,

  dealerPickupFee: 600_000,
  auctionPickupFee: 900_000,

  priorityCoefficient: 1.25,
  priorityFee: 400_000,

  weekendCoefficient: 1.1,
  holidayCoefficient: 1.2,
  nightCoefficient: 1.15,

  freeTravelKm: 30,
  travelPerKm: 18_000,
  travelMaxFee: 3_500_000,

  bundleDiscountPercent: 15,
  bundleDiscountMax: 1_500_000,
  bundleDiscountTarget: "inspection",
}

export const defaultCoefficients: CoefficientTables = {
  vehicle: [
    { id: "sedan", label: "سواری معمولی", value: 1, help: "پراید، پژو، سمند، تیبا و مشابه. مبنای قیمت‌گذاری است و بهتر است ۱ بماند.", enabled: true },
    { id: "suv", label: "شاسی‌بلند", value: 1.15, help: "وزن و ابعاد بیشتر، مهار دشوارتر. ۱٫۱۵ یعنی ۱۵٪ گران‌تر.", enabled: true },
    { id: "pickup", label: "وانت / پیکاپ", value: 1.15, help: "مشابه شاسی‌بلند از نظر وزن و فضای اشغالی روی کفی.", enabled: true },
    { id: "van", label: "ون / مینی‌بوس", value: 1.2, help: "طول بیشتر از کفی استاندارد می‌گیرد.", enabled: true },
    { id: "lux", label: "خودروی لوکس", value: 1.35, help: "ریسک خسارت بالا، نیاز به مهار و راننده مجرب.", enabled: true },
    { id: "sport", label: "خودروی اسپرت", value: 1.35, help: "ارتفاع کم از زمین؛ نیاز به رمپ مخصوص.", enabled: true },
    { id: "classic", label: "خودروی کلاسیک", value: 1.35, help: "ارزش بالا و قطعات غیرقابل جایگزینی.", enabled: true },
    { id: "electric", label: "خودروی برقی", value: 1.35, help: "وزن باتری بالا و ملاحظات ایمنی حمل.", enabled: true },
    { id: "commercial", label: "خودروی سنگین / تجاری", value: 1.6, help: "کامیونت، مینی‌بوس و مشابه — نیاز به کفی سنگین.", enabled: true },
    { id: "motorcycle", label: "موتورسیکلت", value: 1, help: "موتور فضای کمی می‌گیرد؛ ضریب اضافه ندارد.", enabled: true },
  ],
  condition: [
    { id: "running", label: "��وشن می‌شود و حرکت می‌کند", value: 1, help: "حالت عادی. بدون هزینه اضافه.", enabled: true },
    { id: "not-running", label: "روشن نمی‌شود", value: 1.25, help: "نیاز به وینچ برای بالا کشیدن روی کفی.", enabled: true },
    { id: "accident", label: "تصادفی سنگین", value: 1.35, help: "مهار ویژه، زمان بارگیری بیشتر و ریسک بالاتر.", enabled: true },
    { id: "low-clearance", label: "ارتفاع کم از زمین", value: 1.15, help: "نیاز به رمپ بلند و زمان بیشتر.", enabled: true },
    { id: "locked-wheels", label: "چرخ‌ها قفل است", value: 1.3, help: "نیاز به جک و سامانه کمکی برای جابه‌جایی.", enabled: true },
    { id: "no-wheels", label: "فاقد چرخ", value: 1.5, help: "سخت‌ترین حالت بارگیری.", enabled: true },
  ],
  timing: [
    { id: "immediate", label: "اعزام فوری", value: 1, help: "الان اعزام می‌شود. بدون تخ��یف.", enabled: true },
    { id: "scheduled", label: "رزرو برای زمان دیگر", value: 0.95, help: "برنامه‌ریزی ناوگان راحت‌تر می‌کند — ۵٪ تخفیف.", enabled: true },
  ],
}

/* ──────────────────────────────────────────────────────────
   زنجیره جایگزین و تخمین استانی
   ────────────────────────────────────────────────────────── */

export const defaultFallbackChain: FallbackStep[] = [
  { source: "city-tariff", enabled: true, label: "۱) جدول تعرفه دستی شهرها" },
  { source: "distance-engine", enabled: true, label: "۲) محاسبه بر اساس کیلومتر" },
  { source: "regional-estimate", enabled: true, label: "۳) تخمین بر اساس ضریب استان" },
]

/** میانگین تعرفه هر استان — از روی همین جدول شهرها محاسبه می‌شود */
function buildRegionalEstimates(): RegionalEstimate[] {
  const byProvince = new Map<string, number[]>()
  for (const c of defaultCityTariffs) {
    if (c.zone !== "intercity") continue
    const list = byProvince.get(c.province) ?? []
    list.push(c.basePrice)
    byProvince.set(c.province, list)
  }
  return [...byProvince.entries()]
    .map(([province, prices]) => ({
      province,
      estimatedBasePrice: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length / 500_000) * 500_000,
      coefficient: 1,
      enabled: true,
    }))
    .sort((a, b) => a.province.localeCompare(b.province, "fa"))
}

export const defaultRegionalEstimates: RegionalEstimate[] = buildRegionalEstimates()

/* ──────────────────────────────────────────────────────────
   پیکربندی کامل پیش‌فرض
   ────────────────────────────────────────────────────────── */

/** یک کپی تازه و مستقل از پیکربندی پیش‌فرض می‌سازد */
export function createDefaultConfig(): PricingConfig {
  return structuredClone({
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date(0).toISOString(),
    label: "پیش‌فرض کارخانه",
    general: defaultGeneral,
    services: defaultServices,
    cities: defaultCityTariffs,
    distanceBands: defaultDistanceBands,
    insurance: defaultInsurance,
    waybill: defaultWaybill,
    inspection: defaultInspection,
    coefficients: defaultCoefficients,
    fallbackChain: defaultFallbackChain,
    regionalEstimates: defaultRegionalEstimates,
  })
}
