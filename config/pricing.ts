/**
 * ═══════════════════════════════════════════════════════════
 * پیکربندی کامل قیمت‌گذاری — تنها منبع اعداد قیمت در کل سایت
 * ═══════════════════════════════════════════════════════════
 * هیچ عدد قیمتی در هیچ فایل دیگری هاردکد نشده است.
 * برای به‌روزرسانی تعرفه‌ها فقط همین فایل را ویرایش کنید.
 *
 * بخش ۱: تنظیمات مشترک (ضرایب خودرو، وضعیت، زمان‌بندی، شبانه)
 * بخش ۲: مدل قیمت‌گذاری مستقل هر سرویس (servicePricing)
 * بخش ۳: موتور محاسبه با ریز صورت‌حساب (calculateServiceEstimate)
 */

export type VehicleTypeId =
  "sedan" | "suv" | "pickup" | "van" | "lux" | "sport" | "classic" | "electric"

export type ConditionId = "running" | "not-running" | "accident" | "low-clearance"

export type TimingId = "immediate" | "scheduled"

/* ────────── بخش ۱ — تنظیمات مشترک ────────── */

export const pricingConfig = {
  /** واحد پول نمایش‌داده‌شده */
  currency: "تومان",

  /** هزینه پایه اعزام کفی (تهران و کرج) — سازگاری با نسخه قبلی */
  baseCallout: 1_200_000,

  /** حداقل مبلغ هر سرویس کفی — سازگاری با نسخه قبلی */
  minCharge: 1_800_000,

  /** نرخ هر کیلومتر حمل داخل‌شهری کفی — سازگاری با نسخه قبلی */
  perKmCity: 40_000,

  /** نرخ هر کیلومتر حمل بین‌شهری کفی — سازگاری با نسخه قبلی */
  perKmIntercity: 30_000,

  /** ضریب نوع خودرو — مشترک بین همه سرویس‌های حمل */
  vehicleFactors: {
    sedan: 1,
    suv: 1.15,
    pickup: 1.15,
    van: 1.3,
    lux: 1.4,
    sport: 1.45,
    classic: 1.4,
    electric: 1.2,
  } satisfies Record<VehicleTypeId, number>,

  /** ضریب وضعیت خودرو */
  conditionFactors: {
    running: 1,
    "not-running": 1.25,
    accident: 1.35,
    "low-clearance": 1.15,
  } satisfies Record<ConditionId, number>,

  /** ضریب زمان‌بندی (اعزام فوری / رزرو از قبل) */
  timingFactors: {
    immediate: 1,
    scheduled: 0.95,
  } satisfies Record<TimingId, number>,

  /** ضریب اعزام شبانه (۲۲ تا ۶ صبح) */
  nightFactor: 1.15,

  /** ساعات شبانه — شروع و پایان (۲۴ساعته) */
  nightHours: { from: 22, to: 6 },

  /** پهنای بازه قیمت اعلامی (± درصد) */
  rangeSpreadPct: 12,

  /** گرد کردن قیمت‌ها به نزدیک‌ترین مضرب */
  roundTo: 50_000,

  /** سرعت متوسط حرکت — برای برآورد زمان سفر وقتی مسیریاب آنلاین در دسترس نیست */
  avgSpeedCityKmh: 30,
  avgSpeedIntercityKmh: 65,

  /** زمان تقریبی رسیدن امدادگر به محل (دقیقه) */
  pickupMinutes: {
    tehran: 30,
    karaj: 45,
    other: 90,
  },
} as const

export type PricingConfig = typeof pricingConfig

/** گرد کردن مبلغ به نزدیک‌ترین مضرب پیکربندی‌شده */
export function roundPrice(value: number): number {
  return Math.round(value / pricingConfig.roundTo) * pricingConfig.roundTo
}

/* ────────── بخش ۲ — مدل قیمت‌گذاری مستقل هر سرویس ────────── */

export type EstimatorServiceId =
  "kafi" | "yadak" | "emdad" | "battery" | "repair" | "winch" | "motorcycle" | "intercity"

/** گزینه سوال اختصاصی هر سرویس (نوع مشکل، نوع موتورسیکلت، شرایط رهاسازی و...) */
export type ServiceExtraOption = {
  id: string
  label: string
  hint?: string
  /** ضریب روی کل مبلغ */
  factor?: number
  /** مبلغ ثابت افزوده‌شده */
  adder?: number
}

export type ServicePricingModel = {
  id: EstimatorServiceId
  /** نام نمایشی سرویس */
  title: string
  /** توضیح کوتاه برای کارت انتخاب سرویس */
  short: string
  /** صفحه لندینگ مرتبط — برای لینک‌سازی داخلی و سئو */
  href: string
  /** هزینه پایه اعزام/خدمت */
  baseCallout: number
  /** حداقل مبلغ سرویس */
  minCharge: number
  /** نرخ هر کیلومتر داخل‌شهری — صفر یعنی خدمت در محل و بدون هزینه مسافت */
  perKmCity: number
  /** نرخ هر کیلومتر بین‌شهری */
  perKmIntercity: number
  /** آیا این سرویس مقصد می‌خواهد؟ (خدمات در محل = false) */
  needsDestination: boolean
  /** آیا نوع خودرو پرسیده شود؟ */
  needsVehicle: boolean
  /** آیا وضعیت خودرو پرسیده شود؟ */
  needsCondition: boolean
  /** آیا مسیر بین‌شهری پشتیبانی می‌شود؟ */
  intercityCapable: boolean
  /** سوال اختصاصی اختیاری این سرویس */
  extra?: {
    label: string
    options: ServiceExtraOption[]
  }
  /** یادداشت شفافیت — زیر ریز صورت‌حساب نمایش داده می‌شود */
  note?: string
}

export const servicePricing: Record<EstimatorServiceId, ServicePricingModel> = {
  kafi: {
    id: "kafi",
    title: "کفی خودروبر",
    short: "امن‌ترین روش حمل — خودرو کاملاً روی کفی، بدون تماس با جاده",
    href: "/khodrobar/",
    baseCallout: 1_200_000,
    minCharge: 1_800_000,
    perKmCity: 40_000,
    perKmIntercity: 30_000,
    needsDestination: true,
    needsVehicle: true,
    needsCondition: true,
    intercityCapable: true,
  },
  yadak: {
    id: "yadak",
    title: "یدک‌کش",
    short: "برای جابه‌جایی کوتاه خودروهای سالم یا انتقال به تعمیرگاه",
    href: "/services/yadak-kesh/",
    baseCallout: 900_000,
    minCharge: 1_300_000,
    perKmCity: 32_000,
    perKmIntercity: 26_000,
    needsDestination: true,
    needsVehicle: true,
    needsCondition: true,
    intercityCapable: false,
    note: "برای مسیر بین‌شهری، خودروهای اتوماتیک، لوکس یا تصادفی، کفی خودروبر را توصیه می‌کنیم.",
  },
  emdad: {
    id: "emdad",
    title: "امداد خودرو سیار",
    short: "اعزام امدادگر برای عیب‌یابی و رفع خرابی در محل",
    href: "/services/emdad-khodro/",
    baseCallout: 700_000,
    minCharge: 700_000,
    perKmCity: 0,
    perKmIntercity: 12_000,
    needsDestination: false,
    needsVehicle: true,
    needsCondition: false,
    intercityCapable: false,
    extra: {
      label: "مشکل خودرو چیست؟",
      options: [
        {
          id: "start",
          label: "روشن نمی‌شود",
          hint: "باتری، استارت، سوخت‌رسانی",
          factor: 1,
        },
        { id: "overheat", label: "جوش آورده", hint: "سیستم خنک‌کاری", factor: 1.1 },
        { id: "tire", label: "پنچری / لاستیک", hint: "پنچرگیری سیار", factor: 0.9 },
        { id: "fuel", label: "بنزین تمام شده", hint: "سوخت‌رسانی سیار", factor: 0.9 },
        { id: "other", label: "سایر / نامشخص", hint: "عیب‌یابی در محل", factor: 1 },
      ],
    },
    note: "هزینه قطعات و تعمیر، جداگانه و با تأیید شما پیش از شروع کار اعلام می‌شود.",
  },
  battery: {
    id: "battery",
    title: "باتری‌به‌دست سیار",
    short: "استارت با باتری کمکی یا تعویض باتری در محل",
    href: "/services/emdad-khodro/",
    baseCallout: 400_000,
    minCharge: 400_000,
    perKmCity: 0,
    perKmIntercity: 0,
    needsDestination: false,
    needsVehicle: false,
    needsCondition: false,
    intercityCapable: false,
    extra: {
      label: "چه خدمتی نیاز دارید؟",
      options: [
        {
          id: "jumpstart",
          label: "استارت کمکی",
          hint: "باتری خوابیده — استارت با دستگاه",
          factor: 1,
        },
        {
          id: "replace",
          label: "تعویض باتری",
          hint: "هزینه خود باتری جداگانه محاسبه می‌شود",
          factor: 1.2,
        },
      ],
    },
    note: "قیمت خود باتری بر اساس برند و آمپر انتخابی، جداگانه و با فاکتور رسمی اعلام می‌شود.",
  },
  repair: {
    id: "repair",
    title: "تعمیر اضطراری در محل",
    short: "مکانیک سیار برای خرابی‌های قابل رفع در محل",
    href: "/services/emdad-khodro/",
    baseCallout: 850_000,
    minCharge: 850_000,
    perKmCity: 0,
    perKmIntercity: 12_000,
    needsDestination: false,
    needsVehicle: true,
    needsCondition: false,
    intercityCapable: false,
    extra: {
      label: "نوع خرابی؟",
      options: [
        { id: "electric", label: "برقی", hint: "دینام، استارت، سیم‌کشی", factor: 1 },
        {
          id: "mechanical",
          label: "مکانیکی",
          hint: "تسمه، واترپمپ، شیلنگ",
          factor: 1.15,
        },
        { id: "unknown", label: "نامشخص", hint: "عیب‌یابی در محل", factor: 1 },
      ],
    },
    note: "اگر خرابی در محل قابل رفع نباشد، هزینه اعزام در صورتحساب حمل با کفی لحاظ می‌شود.",
  },
  winch: {
    id: "winch",
    title: "رهاسازی و وینچ",
    short: "خارج کردن خودرو از گل، برف، کانال یا پارکینگ",
    href: "/services/emdad-khodro/",
    baseCallout: 1_400_000,
    minCharge: 1_400_000,
    perKmCity: 0,
    perKmIntercity: 12_000,
    needsDestination: false,
    needsVehicle: true,
    needsCondition: false,
    intercityCapable: false,
    extra: {
      label: "شرایط رهاسازی؟",
      options: [
        {
          id: "parking",
          label: "پارکینگ / زیرزمین",
          hint: "ارتفاع کم — جرثقیل مخصوص",
          factor: 1.3,
        },
        { id: "mud", label: "گل / ماسه", hint: "وینچ‌کشی استاندارد", factor: 1.15 },
        { id: "snow", label: "برف / یخبندان", hint: "تجهیزات زمستانی", factor: 1.2 },
        { id: "ditch", label: "کانال / پرتگاه", hint: "رهاسازی فنی سنگین", factor: 1.5 },
      ],
    },
  },
  motorcycle: {
    id: "motorcycle",
    title: "حمل موتورسیکلت",
    short: "حمل امن موتور روی کفی با مهار مخصوص",
    href: "/khodrobar/",
    baseCallout: 800_000,
    minCharge: 1_100_000,
    perKmCity: 28_000,
    perKmIntercity: 20_000,
    needsDestination: true,
    needsVehicle: false,
    needsCondition: false,
    intercityCapable: true,
    extra: {
      label: "نوع موتورسیکلت؟",
      options: [
        { id: "regular", label: "معمولی", hint: "تا ۲۵۰ سی‌سی", factor: 1 },
        {
          id: "heavy",
          label: "سنگین / کلکسیونی",
          hint: "مهار چندنقطه‌ای + پد محافظ",
          factor: 1.35,
        },
      ],
    },
  },
  intercity: {
    id: "intercity",
    title: "حمل خودرو بین‌شهری",
    short: "حمل درب‌به‌درب بین شهرها با بارنامه و بیمه حمل",
    href: "/services/haml-beynshahri/",
    baseCallout: 1_200_000,
    minCharge: 2_500_000,
    perKmCity: 40_000,
    perKmIntercity: 30_000,
    needsDestination: true,
    needsVehicle: true,
    needsCondition: true,
    intercityCapable: true,
  },
}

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

/* ────────── بخش ۳ — موتور محاسبه با ریز صورت‌حساب ────────── */

export type BreakdownLine = {
  id: string
  label: string
  /** مبلغ ثابت (تومان) */
  amount?: number
  /** برچسب ضریب، مثل «×۱٫۴» */
  factorLabel?: string
}

export type ServiceEstimateInput = {
  serviceId: EstimatorServiceId
  /** مسافت جاده‌ای کیلومتر — برای خدمات در محل صفر */
  distanceKm: number
  intercity: boolean
  vehicle?: VehicleTypeId | null
  condition?: ConditionId | null
  extraId?: string | null
  timing: TimingId
  /** اعزام شبانه (۲۲ تا ۶) */
  night?: boolean
}

export type ServiceEstimateResult = {
  lines: BreakdownLine[]
  priceLow: number
  priceHigh: number
  travelMinutes: number
  /** آیا حداقل تعرفه اعمال شد؟ */
  minChargeApplied: boolean
}

const faFactor = (n: number) =>
  `×${n.toLocaleString("fa-IR", { maximumFractionDigits: 2 })}`

/** آیا زمان داده‌شده در بازه شبانه است؟ (پیش‌فرض: همین لحظه) */
export function isNightTime(date: Date = new Date()): boolean {
  const h = date.getHours()
  const { from, to } = pricingConfig.nightHours
  return h >= from || h < to
}

/**
 * محاسبه برآورد هر سرویس با ریز صورت‌حساب کامل —
 * تنها نقطه محاسبه قیمت در کل سایت. هرگز خطا نمی‌دهد.
 */
export function calculateServiceEstimate(
  input: ServiceEstimateInput,
): ServiceEstimateResult {
  const model = servicePricing[input.serviceId]
  const lines: BreakdownLine[] = []

  // ۱) هزینه پایه
  let subtotal = model.baseCallout
  lines.push({ id: "base", label: "هزینه پایه اعزام و خدمت", amount: model.baseCallout })

  // ۲) هزینه مسافت
  const perKm = input.intercity ? model.perKmIntercity : model.perKmCity
  if (perKm > 0 && input.distanceKm > 0) {
    const distanceCost = input.distanceKm * perKm
    subtotal += distanceCost
    lines.push({
      id: "distance",
      label: `هزینه مسافت (${Math.round(input.distanceKm).toLocaleString("fa-IR")} کیلومتر)`,
      amount: distanceCost,
    })
  }

  // ۳) ضریب نوع خودرو
  let factor = 1
  if (model.needsVehicle && input.vehicle) {
    const f = pricingConfig.vehicleFactors[input.vehicle]
    if (f !== 1) {
      factor *= f
      lines.push({ id: "vehicle", label: "ضریب نوع خودرو", factorLabel: faFactor(f) })
    }
  }

  // ۴) ضریب وضعیت خودرو
  if (model.needsCondition && input.condition) {
    const f = pricingConfig.conditionFactors[input.condition]
    if (f !== 1) {
      factor *= f
      lines.push({ id: "condition", label: "ضریب وضعیت خودرو", factorLabel: faFactor(f) })
    }
  }

  // ۵) سوال اختصاصی سرویس
  if (model.extra && input.extraId) {
    const opt = model.extra.options.find((o) => o.id === input.extraId)
    if (opt) {
      if (opt.factor && opt.factor !== 1) {
        factor *= opt.factor
        lines.push({
          id: "extra",
          label: `ضریب «${opt.label}»`,
          factorLabel: faFactor(opt.factor),
        })
      }
      if (opt.adder) {
        subtotal += opt.adder
        lines.push({ id: "extra-adder", label: opt.label, amount: opt.adder })
      }
    }
  }

  // ۶) زمان‌بندی (رزرو از قبل = تخفیف)
  const timingF = pricingConfig.timingFactors[input.timing]
  if (timingF !== 1) {
    factor *= timingF
    lines.push({
      id: "timing",
      label: "تخفیف رزرو زمان‌بندی‌شده",
      factorLabel: faFactor(timingF),
    })
  }

  // ۷) اعزام شبانه
  if (input.night && input.timing === "immediate") {
    factor *= pricingConfig.nightFactor
    lines.push({
      id: "night",
      label: "ضریب اعزام شبانه (۲۲ تا ۶)",
      factorLabel: faFactor(pricingConfig.nightFactor),
    })
  }

  const raw = subtotal * factor
  const minChargeApplied = raw < model.minCharge
  const base = Math.max(raw, model.minCharge)
  const spread = pricingConfig.rangeSpreadPct / 100

  const speed = input.intercity
    ? pricingConfig.avgSpeedIntercityKmh
    : pricingConfig.avgSpeedCityKmh

  return {
    lines,
    priceLow: roundPrice(base * (1 - spread)),
    priceHigh: roundPrice(base * (1 + spread)),
    travelMinutes: input.distanceKm > 0 ? Math.round((input.distanceKm / speed) * 60) : 0,
    minChargeApplied,
  }
}

/* ────────── سازگاری با نسخه قبلی (صفحه تعرفه‌ها و کدهای موجود) ────────── */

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

/** محاسبه ساده کفی — برای سازگاری با کدهای قبلی؛ از موتور جدید استفاده می‌کند */
export function calculateEstimate(input: EstimateInput): EstimateResult {
  const r = calculateServiceEstimate({
    serviceId: "kafi",
    distanceKm: input.distanceKm,
    intercity: input.intercity,
    vehicle: input.vehicle,
    condition: input.condition,
    timing: input.timing,
  })
  return { priceLow: r.priceLow, priceHigh: r.priceHigh, travelMinutes: r.travelMinutes }
}
