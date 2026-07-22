/**
 * ═══════════════════════════════════════════════════════════════
 * پیکربندی کامل قیمت‌گذاری برآوردگر هوشمند
 * ═══════════════════════════════════════════════════════════════
 * تمام فرمول‌ها، ضرایب و نرخ‌های سایت فقط از همین فایل خوانده می‌شوند.
 * هیچ عدد قیمتی در هیچ فایل دیگری هاردکد نشده است.
 * برای به‌روزرسانی تعرفه‌ها فقط همین فایل را ویرایش کنید.
 */

export type VehicleTypeId =
  "sedan" | "suv" | "pickup" | "van" | "lux" | "sport" | "classic" | "electric"

export type ConditionId = "running" | "not-running" | "accident" | "low-clearance"

export type TimingId = "immediate" | "scheduled"

export const pricingConfig = {
  /** واحد پول نمایش‌داده‌شده */
  currency: "تومان",

  /** هزینه پایه اعزام کفی (تهران و کرج) */
  baseCallout: 1_200_000,

  /** حداقل مبلغ هر سرویس — حتی برای مسیرهای خیلی کوتاه */
  minCharge: 1_800_000,

  /** نرخ هر کیلومتر حمل داخل‌شهری */
  perKmCity: 40_000,

  /** نرخ هر کیلومتر حمل بین‌شهری */
  perKmIntercity: 30_000,

  /** ضریب نوع خودرو */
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

  /** پهنای بازه قیمت اعلامی (± درصد) */
  rangeSpreadPct: 12,

  /** گرد کردن قیمت‌ها به نزدیک‌ترین مضرب */
  roundTo: 50_000,

  /** سرعت متوسط حرکت کفی — برای برآورد زمان سفر */
  avgSpeedCityKmh: 30,
  avgSpeedIntercityKmh: 65,

  /** زمان تقریبی رسیدن کفی به محل (دقیقه) */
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

/** محاسبه بازه قیمت و زمان سفر — تنها نقطه محاسبه قیمت در کل سایت */
export function calculateEstimate(input: EstimateInput): EstimateResult {
  const perKm = input.intercity ? pricingConfig.perKmIntercity : pricingConfig.perKmCity
  const raw =
    (pricingConfig.baseCallout + input.distanceKm * perKm) *
    pricingConfig.vehicleFactors[input.vehicle] *
    pricingConfig.conditionFactors[input.condition] *
    pricingConfig.timingFactors[input.timing]

  const base = Math.max(raw, pricingConfig.minCharge)
  const spread = pricingConfig.rangeSpreadPct / 100

  const speed = input.intercity
    ? pricingConfig.avgSpeedIntercityKmh
    : pricingConfig.avgSpeedCityKmh

  return {
    priceLow: roundPrice(base * (1 - spread)),
    priceHigh: roundPrice(base * (1 + spread)),
    travelMinutes: Math.round((input.distanceKm / speed) * 60),
  }
}
