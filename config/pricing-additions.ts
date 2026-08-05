
/**
 * config/pricing-additions.ts
 * =====================================================================
 * این فایل را کپی نکنید — این یک راهنمای مهاجرت است.
 * هر بخش [A]–[M] یک تغییر هدفمند در config/pricing.ts است.
 * =====================================================================
 */

// ─────────────────────────────────────────────────────────────
// [A] ADD TO TOP OF config/pricing.ts  (after existing imports)
// ─────────────────────────────────────────────────────────────
// import { findBaseRoute } from "@/pricing/base-routes"


// ─────────────────────────────────────────────────────────────
// [B] ADD to RateKey union  (after | "tollPerKmIntercity")
// ─────────────────────────────────────────────────────────────
/*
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
*/


// ─────────────────────────────────────────────────────────────
// [C] ADD to sharedRates  (before closing })
// ─────────────────────────────────────────────────────────────
const SHARED_RATES_ADDITIONS = {
  // ── Dispatch tariff additions (v4) ──────────────────────────
  cityPickupFee: {
    value: 4_000_000,
    description: "ورودیه تهران — هزینه ثابت جمع‌آوری در داخل تهران",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "تعرفه رسمی حمل‌ونقل 1405/04/25",
  },
  intercityIncludedKm: {
    value: 0,
    description: "کیلومتر مشمول تعرفه — 0 یعنی قیمت پایه تمام مسیر را پوشش می‌دهد",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "قیمت جدول تعرفه کل مسیر را شامل می‌شود",
  },
  extraKmRate: {
    value: 55_000,
    description: "نرخ هر کیلومتر اضافه بیش از includedKm (تومان)",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "نرخ کیلومتر واقعی بازار",
  },
  insuranceFixed: {
    value: 500_000,
    description: "بیمه حمل ثابت — در حالت Fixed استفاده می‌شود",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "مبلغ بیمه ثابت پیش‌فرض",
  },
  insurancePct: {
    value: 0.15,
    description: "درصد ارزش خودرو برای محاسبه بیمه (0.15 = 0.15%)",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "نرخ استاندارد بیمه حمل‌ونقل",
  },
  insuranceMin: {
    value: 300_000,
    description: "حداقل مبلغ بیمه در حالت Automatic",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "کف بیمه برای خودروهای کم‌ارزش",
  },
  waybillFixed: {
    value: 200_000,
    description: "هزینه بارنامه رسمی — حالت Fixed",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "تعرفه رسمی بارنامه",
  },
  waybillPct: {
    value: 0,
    description: "درصد بارنامه از کل مبلغ — حالت Percentage (0 = غیرفعال)",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "در حالت پیش‌فرض استفاده نمی‌شود",
  },
  waybillPerKm: {
    value: 0,
    description: "بارنامه بر اساس مسافت — حالت per_distance (0 = غیرفعال)",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "در حالت پیش‌فرض استفاده نمی‌شود",
  },
  commercialMultiplier: {
    value: 1.6,
    description: "ضریب خودروهای تجاری و سنگین",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "هزینه اضافه برای خودروهای سنگین",
  },
  importedMultiplier: {
    value: 1.5,
    description: "ضریب خودروهای وارداتی لوکس",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "هزینه اضافه برای خودروهای وارداتی",
  },
  steepParkingFee: {
    value: 350_000,
    description: "هزینه ثابت پارکینگ شیب‌دار (علاوه بر ضریب)",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "هزینه اضافه برای استخراج از پارکینگ شیب‌دار",
  },
  companyAdjustmentPct: {
    value: 0,
    description: "درصد تعدیل قیمت توسط شرکت (+/- درصد از کل)",
    lastUpdated: "1405/04/25",
    editable: true,
    reason: "تنظیم رقابتی قیمت",
  },
}


// ─────────────────────────────────────────────────────────────
// [D] ADD after sharedRates export
// ─────────────────────────────────────────────────────────────
export const dispatchConfig = {
  /** حالت محاسبه بیمه: fixed | percentage | automatic */
  insuranceMode: "automatic" as "fixed" | "percentage" | "automatic",
  /** حالت محاسبه بارنامه: fixed | percentage | per_distance */
  waybillMode: "fixed" as "fixed" | "percentage" | "per_distance",
} as const


// ─────────────────────────────────────────────────────────────
// [E] VehicleTypeId — ADD after | "electric"
// ─────────────────────────────────────────────────────────────
/*
  | "commercial"
  | "imported"
*/


// ─────────────────────────────────────────────────────────────
// [F] ConditionId — FULL REPLACEMENT of existing line
// ─────────────────────────────────────────────────────────────
export type ConditionId =
  | "running"
  | "not-running"
  | "locked-wheels"
  | "no-wheels"
  | "accident"
  | "low-clearance"
  | "steep-parking"


// ─────────────────────────────────────────────────────────────
// [G] vehicleMultiplier switch — ADD after case "electric": block
// ─────────────────────────────────────────────────────────────
/*
    case "commercial":
      return rates.commercialMultiplier
    case "imported":
      return rates.importedMultiplier
*/


// ─────────────────────────────────────────────────────────────
// [H] vehicleLabels — ADD after electric entry
// ─────────────────────────────────────────────────────────────
/*
  commercial: "تجاری / سنگین",
  imported:   "وارداتی",
*/


// ─────────────────────────────────────────────────────────────
// [I] conditionFactors — ADD after "low-clearance": 1.15
// ─────────────────────────────────────────────────────────────
/*
  "locked-wheels": 1.3,
  "no-wheels":     1.5,
  "steep-parking": 1.2,
*/


// ─────────────────────────────────────────────────────────────
// [J] conditionLabels — ADD after "low-clearance" entry
// ─────────────────────────────────────────────────────────────
/*
  "locked-wheels": "چرخ قفل",
  "no-wheels":     "بدون چرخ",
  "steep-parking": "پارکینگ شیب‌دار",
*/


// ─────────────────────────────────────────────────────────────
// [K] pricingConfig.vehicleFactors — ADD after electric entry
// ─────────────────────────────────────────────────────────────
/*
  commercial: servicePricing.kafi.rates.commercialMultiplier,
  imported:   servicePricing.kafi.rates.importedMultiplier,
*/


// ─────────────────────────────────────────────────────────────
// [L] ServiceEstimateInput — ADD after arrivalDistanceKm field
// ─────────────────────────────────────────────────────────────
//   /** نام شهر مقصد برای جستجو در جدول تعرفه */
//   destinationCityName?: string
//   /** ارزش خودرو (تومان) — برای محاسبه بیمه خودکار */
//   vehicleValue?: number
//   /** آیا خودرو داخل تهران تحویل گرفته می‌شود؟ */
//   cityPickup?: boolean
//   /** آیا خودرو در پارکینگ شیب‌دار است؟ */
//   steepParking?: boolean


// ─────────────────────────────────────────────────────────────
// [M] calculateServiceEstimate — 4 integration points
// ─────────────────────────────────────────────────────────────
//
// POINT 1: Replace baseFee lookup with tariff table
// FIND:
//   const base = r.rates.baseFee
// REPLACE WITH:
//   const tariffRoute = input.destinationCityName
//     ? findBaseRoute(input.destinationCityName)
//     : undefined
//   const base = tariffRoute?.basePrice ?? r.rates.baseFee
//
// POINT 2: Add city pickup fee (after base calculation)
// ADD AFTER base const:
//   const cityPickupFee = (input.cityPickup ?? false)
//     ? r.rates.cityPickupFee ?? 0
//     : 0
//
// POINT 3: Add steep parking fee to addons
// FIND (in addons section):
//   const parkingFee = ...
// ADD AFTER:
//   const steepParkingFee = (input.steepParking ?? false)
//     ? (r.rates.steepParkingFee ?? 0)
//     : 0
//   // Add steepParkingFee to subtotal calculation
//
// POINT 4: After rawTotal, before return — add insurance, waybill, companyAdj
// FIND:
//   const rawTotal = subtotal * factor
// ADD AFTER:
//   const base2 = Math.max(rawTotal, r.minCharge ?? 0)
//   // Insurance
//   const iMode = dispatchConfig.insuranceMode
//   const insuranceFee =
//     iMode === "fixed"
//       ? (r.rates.insuranceFixed ?? 0)
//       : iMode === "percentage" && input.vehicleValue
//       ? Math.max((input.vehicleValue * (r.rates.insurancePct ?? 0.0015)), r.rates.insuranceMin ?? 0)
//       : iMode === "automatic" && input.vehicleValue
//       ? Math.max(input.vehicleValue * (r.rates.insurancePct ?? 0.0015), r.rates.insuranceMin ?? 0)
//       : 0
//   // Waybill
//   const wMode = dispatchConfig.waybillMode
//   const waybillFee =
//     wMode === "fixed"
//       ? (r.rates.waybillFixed ?? 0)
//       : wMode === "percentage"
//       ? base2 * (r.rates.waybillPct ?? 0)
//       : (input.serviceDistanceKm ?? 0) * (r.rates.waybillPerKm ?? 0)
//   // Company adjustment
//   const companyAdj = base2 * (r.rates.companyAdjustmentPct ?? 0)
//   const finalTotal = base2 + insuranceFee + waybillFee + cityPickupFee + companyAdj

export const DISPATCH_PRICING_VERSION = "4.0.0" as const
