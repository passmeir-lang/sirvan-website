/**
 * pricing/motorcycle-parity.ts — قاعده «حمل موتورسیکلت با کفی = حمل خودرو با کفی»
 * ═══════════════════════════════════════════════════════════════════════════
 * دستور کارفرما: نرخ حمل موتورسیکلت با کفی باید برابر همان نرخ حمل خودرو با
 * کفی باشد و در هیچ حالتی ارزان‌تر نشود.
 *
 * پیاده‌سازی: سرویس «حمل موتورسیکلت» هیچ عدد مستقلی ندارد؛ همه‌ی میدان‌های
 * قیمتی‌اش از سرویس مرجع «کفی خودروبر» آینه می‌شود. یعنی اگر فردا نرخ کفی
 * عوض شود، موتورسیکلت خودکار همان عدد را می‌گیرد و امکان جدا افتادن این دو
 * از هم وجود ندارد.
 *
 * سه لایه محافطت:
 *   ۱) پیش‌فرض کارخانه (defaults.ts) — اعداد همان اعداد کفی است.
 *   ۲) مهاجرت پیکربندی (migrate.ts) — هر پیکربندی ذخیره‌شده در KV و هر ویرایش
 *      پنل، هنگام خواندن از این تابع رد می‌شود.
 *   ۳) موتور قیمت (engine.ts) — درست پیش از محاسبه هم یک بار اعمال می‌شود؛
 *      پس حتی پیکربندی دست‌ساز هم نمی‌تواند موتور را ارزان‌تر اعلام کند.
 *
 * ضریب نوع خودرو هم قفل دارد: ضریب «موتورسیکلت» هرگز از ضریب «سواری معمولی»
 * کمتر نمی‌شود، وگرنه با اعداد یکسان هم قیمت نهایی موتور کمتر درمی‌آمد.
 */

import type { CoefficientEntry, ServiceDefinition } from "./types"

export const MOTORCYCLE_SERVICE_ID = "motorcycle"
export const PARITY_REFERENCE_SERVICE_ID = "kafi"

export const MOTORCYCLE_VEHICLE_ID = "motorcycle"
export const PARITY_REFERENCE_VEHICLE_ID = "sedan"

export const MOTORCYCLE_PARITY_RULE =
  "نرخ حمل موتورسیکلت با کفی برابر نرخ حمل خودرو با کفی است و ارزان‌تر نمی‌شود — دستور کارفرما."

export const MOTORCYCLE_PARITY_NOTE =
  "قیمت این سرویس عیناً از سرویس «کفی خودروبر» می‌آید (قیمت پایه، نرخ کیلومتری، حداقل، سقف، ضریب و جدول تعرفه شهرها). " +
  "از پنل عدد جداگانه‌ای برایش تعیین نمی‌شود؛ برای تغییر نرخ، سرویس کفی را ویرایش کنید."

export const MOTORCYCLE_COEFFICIENT_HELP =
  "ضریب موتورسیکلت هم‌تراز «سواری معمولی» قفل است تا حمل موتور با کفی ارزان‌تر از حمل خودرو با کفی درنیاید."

/** میدان‌هایی که مو‌به‌مو از سرویس کفی کپی می‌شوند */
export const PARITY_MIRRORED_FIELDS = [
  "basePrice",
  "perKm",
  "minPrice",
  "maxPrice",
  "coefficient",
  "useCityTariff",
  "intercityCapable",
  "needsDestination",
  "needsCondition",
  "waybillApplies",
  "insuranceApplies",
] as const

/** یک سرویس موتورسیکلت می‌سازد که قیمتش آینه‌ی سرویس مرجع کفی است */
export function mirrorKafiPricing(
  motorcycle: ServiceDefinition,
  reference: ServiceDefinition,
): ServiceDefinition {
  return {
    ...motorcycle,
    basePrice: reference.basePrice,
    perKm: reference.perKm,
    minPrice: reference.minPrice,
    maxPrice: reference.maxPrice,
    coefficient: reference.coefficient,
    useCityTariff: reference.useCityTariff,
    intercityCapable: reference.intercityCapable,
    needsDestination: reference.needsDestination,
    needsCondition: reference.needsCondition,
    waybillApplies: reference.waybillApplies,
    insuranceApplies: reference.insuranceApplies,
  }
}

/** سرویس موتورسیکلت را با سرویس کفی هم‌نرخ می‌کند */
export function normalizeMotorcycleParity(services: ServiceDefinition[]): ServiceDefinition[] {
  const reference = services.find((s) => s.id === PARITY_REFERENCE_SERVICE_ID)
  if (!reference) return services
  return services.map((s) => (s.id === MOTORCYCLE_SERVICE_ID ? mirrorKafiPricing(s, reference) : s))
}

/** ضریب موتورسیکلت هرگز کمتر از ضریب سواری معمولی نمی‌ماند */
export function normalizeMotorcycleCoefficient(vehicle: CoefficientEntry[]): CoefficientEntry[] {
  const reference = vehicle.find((c) => c.id === PARITY_REFERENCE_VEHICLE_ID)
  if (!reference) return vehicle
  return vehicle.map((c) => {
    if (c.id !== MOTORCYCLE_VEHICLE_ID) return c
    if (c.enabled && c.value >= reference.value) return c
    return {
      ...c,
      value: Math.max(c.value, reference.value),
      enabled: true,
      help: MOTORCYCLE_COEFFICIENT_HELP,
    }
  })
}

/** آشکارساز انحراف برای پنل مدیریت */
export function checkMotorcycleParity(
  services: ServiceDefinition[],
  vehicleCoefficients?: CoefficientEntry[],
): string[] {
  const issues: string[] = []
  const moto = services.find((s) => s.id === MOTORCYCLE_SERVICE_ID)
  if (!moto) return issues

  const reference = services.find((s) => s.id === PARITY_REFERENCE_SERVICE_ID)
  if (!reference) {
    issues.push("سرویس «کفی خودروبر» پیدا نشد؛ نرخ مرجع حمل موتورسیکلت قابل قفل کردن نیست.")
    return issues
  }

  const numeric: Array<[string, number | null, number | null]> = [
    ["قیمت پایه", moto.basePrice, reference.basePrice],
    ["نرخ کیلومتری", moto.perKm, reference.perKm],
    ["حداقل مبلغ", moto.minPrice, reference.minPrice],
    ["سقف مبلغ", moto.maxPrice, reference.maxPrice],
    ["ضریب سرویس", moto.coefficient, reference.coefficient],
  ]
  for (const [label, own, ref] of numeric) {
    if ((own ?? 0) !== (ref ?? 0)) {
      issues.push(
        `${label} «حمل موتورسیکلت» با سرویس کفی برابر نیست (${own ?? 0} در برابر ${ref ?? 0}).`,
      )
    }
  }
  if (moto.useCityTariff !== reference.useCityTariff) {
    issues.push(
      "جدول تعرفه شهرها برای حمل موتورسیکلت و کفی یکسان نیست؛ در مسیرهای بین‌شهری دو قیمت متفاوت می‌دهند.",
    )
  }

  const vehicles = vehicleCoefficients ?? []
  const motoCoef = vehicles.find((c) => c.id === MOTORCYCLE_VEHICLE_ID)
  const refCoef = vehicles.find((c) => c.id === PARITY_REFERENCE_VEHICLE_ID)
  if (motoCoef && refCoef && (!motoCoef.enabled || motoCoef.value < refCoef.value)) {
    issues.push(
      `ضریب «موتورسیکلت» (${motoCoef.value}) از ضریب «سواری معمولی» (${refCoef.value}) کمتر است؛ حمل موتور ارزان‌تر درمی‌آید.`,
    )
  }
  return issues
}
