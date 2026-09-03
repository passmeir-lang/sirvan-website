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
  DocumentFeeRules,
  FallbackStep,
  GeneralSettings,
  InspectionRules,
  InsuranceRules,
  PricingConfig,
  RegionalEstimate,
  ServiceDefinition,
  WaybillRules,
  YadakAddOn,
  YadakKeshRules,
  YadakModifier,
  YadakSurcharge,
} from "./types"
import { defaultCityTariffs, TEHRAN_ENTRY_FEE_DEFAULT } from "./data/city-tariffs"
import { defaultSpecialVehicles } from "./data/special-vehicle-defaults"
import { INSPECTION_FLAT_FEE } from "./inspection"
import { MOTORCYCLE_PARITY_NOTE, normalizeMotorcycleCoefficient } from "./motorcycle-parity"
import { ROADSIDE_DISPATCH_FEE, ROADSIDE_LABOR_NOTE } from "./roadside-tariff"
import { guardedServices } from "./services"
import {
  cloneSpecialConditions,
  cloneTariffGroups,
  YADAK_SPECIAL_CONDITIONS,
  YADAK_TARIFF_DOCUMENT,
} from "./yadak-tariff"
import { cloneVehicleCatalog } from "./vehicle-catalog"

export { defaultSpecialVehicles } from "./data/special-vehicle-defaults"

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
  maxRangeSpreadPercent: 10,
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
    categories: ["transport", "roadside"],
    subgroupId: "haml",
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
    categories: ["transport"],
    subgroupId: null,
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
      "سرویس پرمیوم مجموعه. هزینه حمل و کارمزد کارشناسی جداگانه محاسبه می‌شوند؛ کارمزد کارشناسی در هر مسافت و هر شرایطی ۳٬۵۰۰٬۰۰۰ تومان ثابت است و از پنل قابل تغییر نیست (ثابت INSPECTION_FLAT_FEE در pricing/inspection.ts).",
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
    categories: ["transport"],
    subgroupId: null,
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
    // منبع: برگه تعرفه انجمن امداد خودرو تهران و البرز ۱۴۰۴، ستون «نیسان جرثقیل»، گروه اول.
    // این سه عدد فقط برای نمایش در کارت سرویس و مقایسه هستند؛ محاسبه واقعی از config.yadakKesh می‌آید.
    basePrice: 1_200_000,
    perKm: 50_000,
    minPrice: 1_200_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 4,
    categories: ["transport", "roadside"],
    subgroupId: "haml",
    color: "#27AE60",
    emergency: false,
    etaMinutes: 25,
    supportedVehicles: ["sedan", "suv", "pickup", "van", "lux"],
    intercityCapable: false,
    needsDestination: true,
    needsCondition: true,
    useCityTariff: false,
    waybillApplies: false,
    insuranceApplies: false,
    notes:
      "حداکثر ۶۰ کیلومتر توصیه می‌شود. قیمت این سرویس با مدل اختصاصی جمع‌شدنی یدک‌کش محاسبه می‌شود؛ بخش «یدک‌کش» در پنل را ببینید.",
  },
  {
    id: "emdad",
    title: "امداد خودرو سیار",
    description: "اعزام امدادگر برای عیب‌یابی و رفع خرابی در محل — ایاب و ذهاب ثابت، اجرت توافقی",
    href: "/services/emdad-khodro/",
    // نرخ‌نامه انجمن، ستون «اجرت خدمات ← تعمیرات فوری»: ایاب و ذهاب ۵۰۰٬۰۰۰ تومان،
    // اجرت عیب‌یابی «توافقی». پس همان یک عدد هم کف است و هم سقف.
    // (عدد قبلی ۶۰۰٬۰۰۰ بود؛ ۱۰۰٬۰۰۰ تومان بیشتر از سند.)
    basePrice: ROADSIDE_DISPATCH_FEE,
    perKm: null,
    minPrice: ROADSIDE_DISPATCH_FEE,
    maxPrice: ROADSIDE_DISPATCH_FEE,
    coefficient: 1,
    visible: true,
    priority: 5,
    categories: ["roadside"],
    subgroupId: null,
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
    notes: ROADSIDE_LABOR_NOTE,
  },
  {
    id: "battery",
    title: "باتری‌به‌دست سیار",
    description: "استارت با باتری کمکی یا تعویض باتری در محل — ایاب و ذهاب ثابت، اجرت توافقی",
    href: "/services/emdad-khodro/",
    // همان خانه سند: «باطری به باطری / تعویض فیوز» — ایاب و ذهاب ۵۰۰٬۰۰۰ تومان،
    // اجرت «توافقی». (عدد قبلی ۶۰۰٬۰۰۰ بود؛ ۱۰۰٬۰۰۰ تومان بیشتر از سند.)
    basePrice: ROADSIDE_DISPATCH_FEE,
    perKm: null,
    minPrice: ROADSIDE_DISPATCH_FEE,
    maxPrice: ROADSIDE_DISPATCH_FEE,
    coefficient: 1,
    visible: true,
    priority: 6,
    categories: ["roadside"],
    subgroupId: null,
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
    notes: ROADSIDE_LABOR_NOTE,
  },
  {
    id: "repair",
    title: "تعمیر اضطراری در محل",
    description: "مکانیک سیار برای خرابی‌های قابل رفع در محل — ایاب و ذهاب ثابت، اجرت توافقی",
    href: "/services/emdad-khodro/",
    // نرخ‌نامه انجمن، ستون «تعمیر» (تعویض قطعات، پنچرگیری و تعویض زاپاس):
    // ایاب و ذهاب ۵۰۰٬۰۰۰ تومان و اجرت تعمیر «توافقی».
    // (عدد قبلی ۹۵۰٬۰۰۰ بود؛ ۴۵۰٬۰۰۰ تومان بیشتر از سند محاسبه می‌شد.)
    basePrice: ROADSIDE_DISPATCH_FEE,
    perKm: null,
    minPrice: ROADSIDE_DISPATCH_FEE,
    maxPrice: ROADSIDE_DISPATCH_FEE,
    coefficient: 1,
    visible: true,
    priority: 7,
    categories: ["roadside"],
    subgroupId: null,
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
    notes: ROADSIDE_LABOR_NOTE,
  },
  {
    id: "winch",
    title: "رهاسازی و وینچ",
    description: "خارج کردن خودرو از گل، برف، کانال یا پارکینگ",
    href: "/services/emdad-khodro/",
    // رهاسازی و وینچ در نرخ‌نامه انجمن هیچ ستونی ندارد؛ عدد زیر «سیاست شرکت» است
    // نه تعرفه. پس نه با سند تطبیق داده می‌شود و نه با قفل ۵۰۰٬۰۰۰ تومانی تعمیر در محل.
    basePrice: 1_500_000,
    perKm: null,
    minPrice: 1_500_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 8,
    categories: ["roadside"],
    subgroupId: null,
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
    notes:
      "این سرویس در نرخ‌نامه انجمن نیامده است؛ قیمتش سیاست داخلی شرکت است و از پنل قابل تغییر است.",
  },
  {
    id: "motorcycle",
    title: "حمل موتورسیکلت",
    description: "حمل امن موتور روی کفی با مهار مخصوص — با همان نرخ حمل خودرو با کفی",
    href: "/khodrobar/",
    /*
     * ⚠️ این اعداد باید عیناً برابر سرویس «کفی خودروبر» باشند.
     * قاعده کارفرما: حمل موتورسیکلت با کفی ارزان‌تر از حمل خودرو با کفی نیست.
     * (اعداد قبلی: پایه ۷۵۰٬۰۰۰، کیلومتری ۲۷٬۰۰۰، حداقل ۱٬۰۰۰٬۰۰۰ — خیلی ارزان‌تر از کفی.)
     * قفل نهایی در pricing/motorcycle-parity.ts است؛ اگر نرخ کفی عوض شود،
     * موتور خودکار همان عدد را می‌گیرد و این اعداد فقط نمای پنل‌اند.
     */
    basePrice: 3_500_000,
    perKm: 43_000,
    minPrice: 3_500_000,
    maxPrice: 0,
    coefficient: 1,
    visible: true,
    priority: 9,
    categories: ["transport"],
    subgroupId: null,
    color: "#56CCF2",
    emergency: false,
    etaMinutes: 35,
    supportedVehicles: ["motorcycle"],
    intercityCapable: true,
    needsDestination: true,
    // همه‌ی این کلیدها هم از سرویس کفی آینه شده‌اند: همان جدول تعرفه شهرها،
    // همان پرسش وضعیت خودرو و همان بیمه حمل؛ وگرنه دو قیمت متفاوت درمی‌آمد.
    needsCondition: true,
    useCityTariff: true,
    waybillApplies: true,
    insuranceApplies: true,
    inspectionApplies: false,
    notes: MOTORCYCLE_PARITY_NOTE,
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

/* ──────────────────────────────────────────────
   بارنامه و بیمه‌نامه بر پایه ارزش خودرو

   دستور مالک: «مبلغ بارنامه و بیمه‌نامه براساس ارزش ماشین تعیین
   می‌شود. هر ۱ میلیارد، ۵۰۰ هزار تومن.»

   دو تصمیم که صریح ثبت می‌شوند تا بعداً قابل بازبینی باشند:
     ۱) این مبلغ «مجموع بارنامه + بیمه‌نامه» در نظر گرفته شده، نه هرکدام
        جداگانه. اگر منظور هرکدام جداگانه باشد، کافیست feePerStep را
        در پنل روی ۱٬۰۰۰٬۰۰۰ بگذارید — هیچ کدی عوض نمی‌شود.
     ۲) پله ناکامل به بالا گرد می‌شود (ceil)؛ یعنی خودروی ۱٫۲ میلیاردی
        ۲ پله حساب می‌شود. حالت نسبتی هم از پنل قابل انتخاب است.
   ──────────────────────────────���─────────────── */

export const defaultDocumentFees: DocumentFeeRules = {
  enabled: true,
  label: "بارنامه و بیمه‌نامه",
  valueStep: 1_000_000_000,
  feePerStep: 500_000,
  stepRounding: "ceil",
  minAmount: 0,
  maxAmount: 0,
  defaultVehicleValue: 800_000_000,
  replacesInsuranceAndWaybill: true,
  source: "دستور مالک — هر ۱ میلیارد تومان ارزش خودرو، ۵۰۰ هزار تومان",
}

/* ──────────────────────────────────────────────────────────
   ضرایب
   ────────────────────────────────────────────────────────── */

/* ───────────────────────────────────────────
   کارشناسی خودرو — سرویس «همراه با کارشناس»

   ⚠️ نرخ ثابت — دستور صریح کارفرما:
   کارمزد کارشناسی در هر مسافت و هر شرایطی ۳٬۵۰۰٬۰۰۰ تومان است و نباید
   بیشتر محاسبه شود. برای همین، همه‌ی اعداد این بخش عمداً بی‌اثر شده‌اند:

   • پایه و کف و سقف، هر سه برابر INSPECTION_FLAT_FEE — سقف یعنی قفلِ «بیشتر نشود»
   • اضافه‌بهای نوع کارشناسی، پله‌های ارزش خودرو و ضریب کلاس خودرو → صفر / ۱
   • گزارش کتبی و گزارش تصویری → داخل همین مبلغ، رایگان
   • اعزام کارشناس (شعاع رایگان و نرخ کیلومتری) → صفر؛ مسافت بی‌اثر است
   • فوریت، آخر هفته، تعطیل رسمی و شب → ضریب ۱ و مبلغ صفر
   • تخفیف بسته → صفر؛ مشتری باید دقیقاً همین عدد را ببیند، نه کمتر و نه بیشتر

   متن و چک‌لیست انواع کارشناسی نگه داشته شده، چون دامنه‌ی کار را به مشتری
   توضیح می‌دهد — ولی روی مبلغ هیچ اثری ندارد. تنها جای تغییر عدد،
   ثابت INSPECTION_FLAT_FEE در pricing/inspection.ts است.
   ─────────────────────────────────────────── */

export const defaultInspection: InspectionRules = {
  enabled: true,

  /* نرخ ثابت: پایه = کف = سقف. سقف برابر نرخ ثابت یعنی هیچ مسیری بالاتر نمی‌رود. */
  baseFee: INSPECTION_FLAT_FEE,
  minFee: INSPECTION_FLAT_FEE,
  maxFee: INSPECTION_FLAT_FEE,

  types: [
    {
      id: "zero-km",
      label: "خودروی صفر کیلومتر",
      description:
        "کنترل تحویل خودروی صفر از نمایندگی: تطابق شماره شاسی و موتور با ����رارداد، ضخامت رنگ کارخانه، خط و خش حمل، کارکرد زیر ۵۰ کیلومتر، سلامت تجهیزات و کامل بودن مدارک و لوازم همراه.",
      surcharge: 0,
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
      surcharge: 0,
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
      surcharge: 0,
      coefficient: 1,
      checkpoints: 192,
      durationMinutes: 100,
      enabled: true,
    },
    {
      id: "luxury",
      label: "خودروی لوکس و کلاسیک",
      description:
        "کارشناسی تخصصی خودروی لوکس: بررسی اصالت قطعات، کنترل سوابق سرویس رسمی، سامانه‌های الکترونیکی پیچیده، تعلیق بادی و ارزش‌گذاری دقیق بازار.",
      surcharge: 0,
      coefficient: 1,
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
      extraFee: 0,
      percentOfValue: 0,
      label: "۱ تا ۲٫۵ میلیارد تومان",
      enabled: true,
    },
    {
      id: "iv-3",
      fromValue: 2_500_000_000,
      toValue: 4_000_000_000,
      extraFee: 0,
      percentOfValue: 0,
      label: "۲٫۵ تا ۴ میلیارد تومان",
      enabled: true,
    },
    {
      id: "iv-4",
      fromValue: 4_000_000_000,
      toValue: null,
      extraFee: 0,
      percentOfValue: 0,
      label: "بالای ۴ میلیارد تومان",
      enabled: true,
    },
  ],

  vehicleClassCoefficients: [
    { id: "sedan", label: "سواری", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
    { id: "suv", label: "شاسی‌بلند", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
    { id: "pickup", label: "وانت / پیکاپ", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
    { id: "van", label: "ون / مینی‌بوس", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
    { id: "lux", label: "خودروی لوکس", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
    { id: "sport", label: "خودروی اسپرت", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
    { id: "classic", label: "خودروی کلاسیک", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
    { id: "electric", label: "خودروی برقی", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
    { id: "commercial", label: "خودروی سنگین / تجاری", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
    { id: "motorcycle", label: "موتورسیکلت", value: 1, help: "نرخ کارشناسی ثابت است؛ این ضریب بی‌اثر است و روی ۱ می‌ماند.", enabled: true },
  ],

  writtenReportFee: 0,
  photoReportFee: 0,
  photoReportIncluded: true,

  dealerPickupFee: 0,
  auctionPickupFee: 0,

  priorityCoefficient: 1,
  priorityFee: 0,

  weekendCoefficient: 1,
  holidayCoefficient: 1,
  nightCoefficient: 1,

  freeTravelKm: 0,
  travelPerKm: 0,
  travelMaxFee: 0,

  bundleDiscountPercent: 0,
  bundleDiscountMax: 0,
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

/* ────────────────────────────────────────────────────────
   یدک‌کش — مدل اختصاصی جمع‌شدنی
   ────────────────────────────────────────────────────────

   منبع اعداد (قانون کاری شماره ۱ و ۲ — هیچ عددی از حافظه حدس نزده‌ایم):
     «نرخ‌نامه انجمن امداد خودرو (جرثقیل‌داران و امدادگران) استان تهران و البرز — سال ۱۴۰۴»
     صفحه ۱، جدول اصلی، ستون «نیسان جرثقیل» (نه ستون «کفی خودروبر»).

     ورودی گروه اول ــــــــ ۱٬۲۰۰٬۰۰۰ تومان  → baseFee
     نرخ کیلومتری گروه اول ـ ۵۰٬۰۰۰ تومان     → perKm
     شرایط ویژه ـــــــــــ برف/باران ۲۰٪، ترافیک سنگین ۲۰٪،
                               ۱۲ شب تا ۶ صبح ۲۰٪، جاده کوهستانی ۳۰٪

   ⚠️ درباره واحد اعداد جدول (اطمینان: متوسط):
     جدول اعداد را به «هزار تومان» می‌نویسد و این را صریح چاپ نکرده است.
     مبنای استنباط: در همان ستون، گروه سوم با «۲م» (دو میلیون) نوشته شده و
     دقیقاً بین ۱٬۵۰۰ و ۲٬۴۰۰ قرار دارد؛ پس ۱٬۵۰۰ = ۱٬۵۰۰٬۰۰۰ تومان.

   ⚠️ ابهام ثبت‌شده (اطمینان: پایین):
     نام فایل منبع «۱۴۰۵» است ولی تیتر چاپ‌شده داخل سند «سال ۱۴۰۴» است.
     ما به تیتر چاپ‌شده اعتماد کردیم. مالک باید تأیید کند.

   ⚠️ گروه پنجم جدول (بنز/BMW شاسی، لکزوس، لندکروز، موهاوی …) «توافقی» است.
     پس عددی برای آن اختراع نکردیم؛ فقط سقف ایمن کارفرما (۵۰۰٬۰۰۰) را گزاشتیم.
   ────────────────────────────────────────────────────��─── */

/** منبع رسمی تعرفه یدک‌کش — در هر لایه قیمت به مشتری و مدیر نشان داده می‌شود */
export const YADAK_TARIFF_SOURCE =
  "نرخ‌نامه انجمن امداد خودرو استان تهران و البرز — سال ۱۴۰۴ — صفحه ۱، ستون «نیسان جرثقیل»، پنج گروه خودرو"

/** تاریخ اعتبار تعرفه یدک‌کش طبق تیتر چاپ‌شده داخل سند */
export const YADAK_TARIFF_EFFECTIVE_DATE = "سال ۱۴۰۴ (طبق تیتر چاپ‌شده داخل سند)"

/**
 * بازنشسته شد (نسخه تعرفه پنج‌گروهی).
 *
 * قبلاً یک «اضافه‌بهای نوع خودرو» روی قیمت پایه می‌نشست. در حالی که خود نرخ‌نامه
 * تفاوت نوع خودرو را قبلاً در گروه‌بندی لحاظ کرده است، پس آن لایه یک دوباره‌شماری آشکار بود.
 * حالا صفر است و موتور قیمت هرگز سراغش نمی‌رود.
 */
export const YADAK_MAX_VEHICLE_SURCHARGE = 0

/**
 * ضریب فشرده‌سازی اختلاف گروه‌های برگه تعرفه تا سقف کارفرما.
 *
 *   بیشترین اختلاف ورودی در ستون نیسان جرثقیل:
 *     گروه چهارم (۲٬۴۰۰٬۰۰۰) − گروه اول (۱٬۲۰۰٬۰۰۰) = ۱٬۲۰۰٬۰۰۰
 *   ضریب = ۵۰۰٬۰۰۰ ÷ ۱٬۲۰۰٬۰۰۰ ≈ ۰٫۴۲
 *
 * پس ترتیب گروه‌های برگه تعرفه حفظ می‌شود ولی دامنه آن درون سقف کارفرما فشرده می‌شود.
 */
/**
 * بازنشسته شد. قبلاً اختلاف گروه‌های نرخ‌نامه را «فشرده» می‌کرد
 * تا در سقف ۵۰۰٬۰۰۰ جا شود — یعنی دقیقاً همان «تخت کردن گروه‌ها در یک ضریب»
 * که نباید اتفاق می‌افتاد. صفر شد تا هیچ کدِ قدیمی نتواند دوباره فعالش کند.
 */
export const YADAK_VEHICLE_COMPRESSION_FACTOR = 0

/**
 * جدول بازنشسته «اضافه‌بهای نوع خودرو».
 *
 * همه مبالغ صفرند و همه خاموشند. ردیف‌ها فقط مانده‌اند تا پیکربندی‌های
 * قدیمی ذخیره‌شده در Cloudflare KV هنگام مهاجرت خطا ندهند.
 * موتور قیمت این جدول را نمی‌خواند.
 */
export const defaultYadakVehicleSurcharges: YadakSurcharge[] = [
  {
    id: "sedan",
    label: "سواری معمولی",
    amount: 0,
    help: "بازنشسته — تفاوت نوع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
  {
    id: "pickup",
    label: "وانت / پیکاپ",
    amount: 0,
    help: "بازنشسته — تفاوت نوع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
  {
    id: "suv",
    label: "شاسی‌بلند / کراس‌اوور",
    amount: 0,
    help: "بازنشسته — تفاوت نوع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
  {
    id: "electric",
    label: "خودروی برقی",
    amount: 0,
    help: "بازنشسته — تفاوت نوع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
  {
    id: "van",
    label: "ون / مینی‌بوس سبک",
    amount: 0,
    help: "بازنشسته — تفاوت نوع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
  {
    id: "lux",
    label: "خودروی لوکس / وارداتی گران",
    amount: 0,
    help: "بازنشسته — تفاوت نوع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
  {
    id: "sport",
    label: "خودروی اسپورت",
    amount: 0,
    help: "بازنشسته — تفاوت نوع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
  {
    id: "classic",
    label: "خودروی کلاسیک",
    amount: 0,
    help: "بازنشسته — تفاوت نوع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
  {
    id: "commercial",
    label: "خودروی تجاری سبک",
    amount: 0,
    help: "بازنشسته — تفاوت نوع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
  {
    id: "motorcycle",
    label: "موتورسیکلت",
    amount: 0,
    help: "بازنشسته — تفاوت ��وع خودرو از پیش در گروه‌بندی نرخ‌نامه دیده شده است.",
    source: "بازنشسته در نسخه تعرفه پنج‌گروهی",
    confidence: "high",
    enabled: false,
  },
]

export const defaultYadakConditionSurcharges: YadakSurcharge[] = [
  {
    id: "running",
    label: "سالم و روشن",
    amount: 0,
    help: "لایه سیاست شرکت، جدا از نرخ‌نامه. پیش‌فرض خاموش و صفر است تا برآورد دقیقاً برابر نرخ‌نامه باشد. مالک می‌تواند آن را روشن کند، ولی آن مبلغ به نرخ‌نامه مستند نیست.",
    source: "سیاست شرکت — در نرخ‌نامه ردیفی برای وضعیت خودرو وجود ندارد",
    confidence: "high",
    enabled: false,
  },
  {
    id: "not-running",
    label: "خاموش ولی چرخ‌ها آزاد",
    amount: 0,
    help: "لایه سیاست شرکت، جدا از نرخ‌نامه. پیش‌فرض خاموش و صفر است تا برآورد دقیقاً برابر نرخ‌نامه باشد. مالک می‌تواند آن را روشن کند، ولی آن مبلغ به نرخ‌نامه مستند نیست.",
    source: "سیاست شرکت — در نرخ‌نامه ردیفی برای وضعیت خودرو وجود ندارد",
    confidence: "high",
    enabled: false,
  },
  {
    id: "low-clearance",
    label: "خودروی خیلی کوتاه",
    amount: 0,
    help: "لایه سیاست شرکت، جدا از ��رخ‌نامه. پیش‌فرض خاموش و صفر است تا برآورد دقیقاً برابر نرخ‌نامه باشد. مالک می‌تواند آن را روشن کند، ولی آن مبلغ به نرخ‌نامه مستند نیست.",
    source: "سیاست شرکت — در نرخ‌نامه ردیفی برای وضعیت خودرو وجود ندارد",
    confidence: "high",
    enabled: false,
  },
  {
    id: "locked-wheels",
    label: "چرخ‌ها قفل شده",
    amount: 0,
    help: "لایه سیاست شرکت، جدا از نرخ‌نامه. پیش‌فرض خاموش و صفر است تا برآورد دقیقاً برابر نرخ‌نامه باشد. مالک می‌تواند آن را روشن کند، ولی آن مبلغ به نرخ‌نامه مستند نیست.",
    source: "سیاست شرکت — در نرخ‌نامه ردیفی برای وضعیت خودرو وجود ندارد",
    confidence: "high",
    enabled: false,
  },
  {
    id: "accident",
    label: "تصادفی سنگین",
    amount: 0,
    help: "لایه سیاست شرکت، جدا از نرخ‌نامه. پیش‌فرض خاموش و صفر است تا برآورد دقیقاً برابر نرخ‌نامه باشد. مالک می‌تواند آن را روشن کند، ولی آن مبلغ به نرخ‌نامه مستند نیست.",
    source: "سیاست شرکت — در نرخ‌نامه ردیفی برای وضعیت خودرو وجود ندارد",
    confidence: "high",
    enabled: false,
  },
  {
    id: "no-wheels",
    label: "بدون چرخ / فاقد لاستیک",
    amount: 0,
    help: "لایه سیاست شرکت، جدا از نرخ‌نامه. پیش‌فرض خاموش و صفر است تا برآورد دقیقاً برابر نرخ‌نامه باشد. مالک می‌تواند آن را روشن کند، ولی آن مبلغ به نرخ‌نامه مستند نیست.",
    source: "سیاست شرکت — در نرخ‌نامه ردیفی برای وضعیت خودرو وجود ندارد",
    confidence: "high",
    enabled: false,
  },
]

/**
 * آینه مشتق‌شده از شرایط ویژه نرخ‌نامه.
 *
 * منبع واحد حقیقت `YADAK_SPECIAL_CONDITIONS` در `pricing/yadak-tariff.ts` است؛
 * این آرایه فقط همان داده را در قالب قدیمی بازنشر می‌دهد تا پیکربندی‌های
 * ذخیره‌شده در KV نشکنند. هیچ عددی اینجا دوباره تایپ نشده است.
 *
 * توجه: ردیف «تعطیل رسمی» حذف شد، چون نرخ‌نامه چنین ردیفی ندارد
 * و ساختن معیار تعرفه‌ای که در سند نیست ممنوع است.
 */
export const defaultYadakModifiers: YadakModifier[] = YADAK_SPECIAL_CONDITIONS.filter(
  (condition) => condition.mode === "percent",
).map((condition) => ({
  id: condition.id as YadakModifier["id"],
  label: condition.label,
  percent: condition.percent,
  applies: condition.enabled,
  help: condition.help,
  source: `نرخ‌نامه — صفحه ${condition.page}، ردیف «${condition.printedText}»`,
  confidence: condition.confidence,
}))

export const defaultYadakAddOns: YadakAddOn[] = [
  {
    id: "expert-inspection",
    title: "کارشناسی خودرو",
    description:
      "حضور کارشناس فنی مس��قل در محل، بررسی بدنه و موتور و دیاگ، و ارائه گزارش رسمی. این یک سرویس مستقل از حمل است، یک بار به فاکتور اضافه می‌شود و هیچ درصد یا ضریبی روی آن اعمال نمی‌شود.",
    amount: INSPECTION_FLAT_FEE,
    defaultSelected: false,
    enabled: true,
    source: "دستور صریح کارفرما — قانون کاری شماره ۶",
    confidence: "high",
  },
]

/**
 * پیش‌فرض کامل قواعد یدک‌کش.
 * همه این اعداد از پنل مدیریت قیمت → بخش «یدک‌کش» قابل ویرایش‌اند.
 */
export const defaultYadakKesh: YadakKeshRules = {
  enabled: true,
  serviceId: "yadak",

  /* ── تعرفه پنج گروهی — تنها منبع قیمت حمل ── */
  groups: cloneTariffGroups(),
  vehicles: cloneVehicleCatalog(),
  specialConditions: cloneSpecialConditions(),
  document: YADAK_TARIFF_DOCUMENT,

  /**
   * نرخ‌نامه نمی‌گوید کسر کیلومتر را چطور حساب کنیم.
   * انتخاب ما: گرد کردن رو به بالا به کیلومتر کامل — همان رویه مرسوم رانندگان.
   * این یک تصمیم پیاده‌سازی است، نه حکم نرخ‌نامه، پس از پنل قابل تغییر است.
   */
  distanceRounding: {
    mode: "ceil",
    stepKm: 1,
    minimumKm: 0,
    source: "تصمیم پیاده‌سازی — نرخ‌نامه درباره گرد کردن مسافت ساکت است",
  },

  /**
   * نرخ‌نامه نمی‌گوید درصدهای شرایط ویژه روی هم جمع می‌شوند یا نه.
   * انتخاب ما: جمع جبری (نه ضرب در هم) با سقف maxCombinedModifierPercent.
   * جمع جبری مانع انفجار مرکب می‌شود: ۲۰٪ و ۲۰٪ و ۳۰٪ می‌شود ۷۰٪،
   * نه ×۱٫۲ ×۱٫۲ ×۱٫۳ که ۸۷٪ می‌شد.
   */
  modifierStacking: "sum",
  modifierBase: "tariff-only",

  /* ── فیلدهای قدیمی — فقط برای سازگاری با KV ── */

  /** مرآت ورودی گروه اول؛ موتور قیمت از آن استفاده نمی‌کند */
  baseFee: 1_200_000,
  includedKm: 0,
  perKm: 50_000,
  distanceBands: [],

  /**
   * صفر شد. قبلاً ۱٬۲۰۰٬۰۰۰ بود، دقیقاً برابر ورودی گروه اول؛
   * این یعنی «حداقل + ورودی» دو بار حساب می‌شد. حالا خود ورودی گروه کف قیمت است.
   */
  minTransportCharge: 0,
  maxTransportCharge: 0,
  maxRecommendedKm: 60,

  vehicleSurcharges: defaultYadakVehicleSurcharges,
  maxVehicleSurcharge: YADAK_MAX_VEHICLE_SURCHARGE,

  conditionSurcharges: defaultYadakConditionSurcharges,
  maxConditionSurcharge: 500_000,

  modifiers: defaultYadakModifiers,
  maxCombinedModifierPercent: 50,
  nightFromHour: 0,
  nightToHour: 6,

  parkingFee: 350_000,
  parkingApplies: true,
  freeWaitingMinutes: 15,
  waitingPerMinute: 6_500,
  extraStopFee: 350_000,

  useCityTariff: false,
  insuranceApplies: false,
  waybillApplies: false,
  loadingFeeApplies: false,
  vatApplies: false,

  scheduledDiscountPercent: 5,
  maxScheduledDiscount: 200_000,

  addOns: defaultYadakAddOns,

  /**
   * بازه قیمت — پیش‌فرض صفر.
   *
   * گروه تعرفه قط��ی است، مسافت مسیریاب قطعی است، درصدها قطعی اند.
   * پس دلیلی برای ±۸٪ اختراعی وجود ندارد. فقط اجزای واقعاً مبهم
   * (معطلی، توقف اضافه، یا مسافت تخمینی وقتی مسیریاب نداریم) بازه می‌سازند.
   */
  /*
   * گرد کردن مبلغ نهایی — صفر، یعنی دقیقاً عدد نرخ‌نامه.
   *
   * مثال زنده: گروه یک، ۲۵ کیلومتر، ساعت ۰۰ تا ۰۶ →
   * (۱٬۲۰۰٬۰۰۰ + ۱٬۲۵۰٬۰۰۰) × ۱٫۲ = ۲٬۹۴۰٬۰۰۰ تومان. با گرد کردن
   * عمومی سایت، این عدد ۲٬۹۵۰٬۰۰۰ می‌شد و آن ۱۰٬۰۰۰ تومان به هیچ
   * ردیفی از سند قابل ردیابی نبود.
   */
  priceRoundTo: 0,

  rangeSpreadPercent: 0,
  maxRangeSpreadPercent: 5,

  tariffSource: YADAK_TARIFF_SOURCE,
  tariffEffectiveDate: YADAK_TARIFF_EFFECTIVE_DATE,
  confidence: "high",
  notes:
    "قیمت حمل دقیقاً از پنج گروه نرخ‌نامه می‌آید: ورودی گروه + (مسافت واقعی × کیلومتری گروه). " +
    "گروه خودرو از روی مدل انتخابی مشتری تعیین می‌شود، نه از روی حدس لوکس بودن یا شاسی‌بلند بودن. " +
    "ستون کناری «کفی خودروبر» است و عددهای آن (۲٬۰۰۰٬۰۰۰ تا ۳٬۵۰۰٬۰۰۰) عمداً در موتور یدک‌کش استفاده نشده است. " +
    "دقت کنید: ور��دی کفی گروه چهارم در نرخ‌نامه دقیقاً ۳٬۵۰۰٬۰۰۰ است و این عدد هیچ ربطی به مبلغ «کارشناسی خودرو» ندارد؛ این دو را با هم اشتباه نکنید. " +
    "تعطیل رسمی، بیمه، بارنامه، تعرفه شهری، بارگیری، مالیات، حداقل و حداکثر در این نرخ‌نامه وجود ندارند؛ پس هر کدام یا خاموش‌اند یا به‌عنوان سیاست شرکت علامت‌گذاری شده‌اند. " +
    "گروه پنجم (لکسوس، لندکروز، بنز شاسی …) «توافقی» است و هرگز عدد خودکار نمی‌گیرد.",
}

export function createDefaultConfig(): PricingConfig {
  return structuredClone({
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date(0).toISOString(),
    label: "پیش‌فرض کارخانه",
    general: defaultGeneral,
    // قفل‌های نرخ‌نامه روی پیش‌فرض کارخانه هم اعمال می‌شوند تا هیچ نسخه‌ای از برنامه
    // با تعمیر در محل گران‌تر از سند یا موتور ارزان‌تر از کفی بالا نیاید.
    services: guardedServices(defaultServices),
    cities: defaultCityTariffs,
    distanceBands: defaultDistanceBands,
    insurance: defaultInsurance,
    waybill: defaultWaybill,
    documentFees: defaultDocumentFees,
    inspection: defaultInspection,
    yadakKesh: defaultYadakKesh,
    specialVehicles: defaultSpecialVehicles,
    coefficients: {
      ...defaultCoefficients,
      // ضریب موتورسیکلت هرگز کمتر از سواری معمولی نمی‌ماند.
      vehicle: normalizeMotorcycleCoefficient(defaultCoefficients.vehicle),
    },
    fallbackChain: defaultFallbackChain,
    regionalEstimates: defaultRegionalEstimates,
  })
}
