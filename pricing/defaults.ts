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
    priority: 2,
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
    notes: "برای مقاصد خارج از استان تهران. اولویت با جدول تعرفه است.",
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
    priority: 3,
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
    priority: 4,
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
    priority: 5,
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
    priority: 6,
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
    priority: 7,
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
    priority: 8,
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
    { id: "running", label: "روشن می‌شود و حرکت می‌کند", value: 1, help: "حالت عادی. بدون هزینه اضافه.", enabled: true },
    { id: "not-running", label: "روشن نمی‌شود", value: 1.25, help: "نیاز به وینچ برای بالا کشیدن روی کفی.", enabled: true },
    { id: "accident", label: "تصادفی سنگین", value: 1.35, help: "مهار ویژه، زمان بارگیری بیشتر و ریسک بالاتر.", enabled: true },
    { id: "low-clearance", label: "ارتفاع کم از زمین", value: 1.15, help: "نیاز به رمپ بلند و زمان بیشتر.", enabled: true },
    { id: "locked-wheels", label: "چرخ‌ها قفل است", value: 1.3, help: "نیاز به جک و سامانه کمکی برای جابه‌جایی.", enabled: true },
    { id: "no-wheels", label: "فاقد چرخ", value: 1.5, help: "سخت‌ترین حالت بارگیری.", enabled: true },
  ],
  timing: [
    { id: "immediate", label: "اعزام فوری", value: 1, help: "الان اعزام می‌شود. بدون تخفیف.", enabled: true },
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
    coefficients: defaultCoefficients,
    fallbackChain: defaultFallbackChain,
    regionalEstimates: defaultRegionalEstimates,
  })
}
