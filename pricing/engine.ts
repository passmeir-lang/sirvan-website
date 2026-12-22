/**
 * pricing/engine.ts — هماهنگ‌کننده موتور قیمت (فاز ۱۱ و ۱۲)
 * ═══════════════════════════════════════════════════════
 * تنها مسئولیت: تصمیم بگیرد «قیمت پایه از کدام منبع بیاید»، بعد کار را
 * به calculator.ts بسپارد.
 *
 * زنجیره جایگزین (قابل تغییر از پنل):
 *   ۱) جدول تعرفه دستی شهرها
 *   ۲) محاسبه کیلومتری
 *   ۳) تخمین استانی
 * هر کدام را مدیر می‌تواند خاموش کند.
 */

import { buildEstimate, type PriceBasis } from "./calculator"
import { normalizeCityName } from "./cities"
import { calculateDistancePrice } from "./distance"
import { formatMoney } from "./format"
import { isRoadsideTariffService, roadsideLaborWarning } from "./roadside-tariff"
import { findService, guardedServices, visibleServices } from "./services"
import {
  CAP_INCLUDES_SEPARATE_SERVICES,
  TEHRAN_LOCAL_PRICE_CAP,
  tehranCapApplies,
  tehranLocalTransportCap,
} from "./local-rules"
import { compareTariffWithDistance, lookupCityTariff } from "./tariff-table"
import type { TripScope } from "./trip-scope"
import type {
  EstimateRequest,
  EstimateResult,
  EstimateWarning,
  PricingConfig,
  PricingSourceId,
  RegionalEstimate,
  ServiceDefinition,
} from "./types"

export const pricingSourceLabels: Record<PricingSourceId, string> = {
  "city-tariff": "جدول تعرفه دستی شهرها",
  "distance-engine": "محاسبه بر اساس کیلومتر",
  "regional-estimate": "تخمین بر اساس ضریب استان",
}

function sourceEnabled(config: PricingConfig, source: PricingSourceId): boolean {
  const step = config.fallbackChain.find((s) => s.source === source)
  return step ? step.enabled : true
}

/** پیدا کردن تخمین استانی از روی متن مقصد (مثلاً «فلان شهر، خراسان رضوی») */
function findRegionalEstimate(
  estimates: RegionalEstimate[],
  destination: string | null | undefined,
): RegionalEstimate | undefined {
  if (!destination) return undefined
  const target = normalizeCityName(destination)
  return estimates.find(
    (r) => r.enabled && target.includes(normalizeCityName(r.province)),
  )
}

/**
 * تصمیم‌گیری درباره منبع قیمت پایه.
 * خروجی این تابع به calculator.ts داده می‌شود.
 */
export function resolveBasis(
  config: PricingConfig,
  service: ServiceDefinition,
  request: EstimateRequest,
): PriceBasis {
  const cur = config.general.currency
  const money = (n: number) => formatMoney(n, cur)
  const notes: EstimateWarning[] = []
  const distanceKm = Math.max(0, request.distanceKm || 0)

  /* ── ۱) جدول تعرفه دستی ──────────────────────────────── */

  if (
    sourceEnabled(config, "city-tariff") &&
    service.useCityTariff &&
    request.intercity
  ) {
    const hit = lookupCityTariff(
      config.cities,
      request.originCity,
      request.destinationCity,
      true,
    )
    if (hit.matched && hit.city) {
      if (hit.city.confidence !== "high") {
        notes.push({
          level: "warning",
          message:
            `قیمت شهر «${hit.city.city}» با اطمینان ${hit.city.confidence === "medium" ? "متوسط" : "پایین"} ` +
            `از برگه تعرفه خوانده شده است. لطفاً در بخش «شهرها» بررسی کنید.`,
        })
      }
      if (hit.city.priceMax && hit.city.priceMax > hit.city.basePrice) {
        notes.push({
          level: "info",
          message:
            `برگه تعرفه برای «${hit.city.city}» یک بازه داده است: ` +
            `${money(hit.city.basePrice)} تا ${money(hit.city.priceMax)}. کف بازه مبنا قرار گرفته است.`,
        })
      }
      return {
        source: "city-tariff",
        sourceLabel: pricingSourceLabels["city-tariff"],
        basePrice: hit.basePrice,
        baseExplain: hit.reason,
        baseSourceValue: `جدول تعرفه ← ${hit.city.city} (${hit.city.province}) = ${money(hit.rawBasePrice)}`,
        baseEditableField: `شهرها ← ${hit.city.city} ← قیمت پایه حرکت`,
        includesDistance: true,
        matchedCity: hit.city,
        notes,
      }
    }
    if (request.destinationCity) {
      notes.push({ level: "info", message: hit.reason })
    }
  }

  /* ── ۲) محاسبه کیلومتری ─────────────────────────────── */

  if (
    sourceEnabled(config, "distance-engine") &&
    (distanceKm > 0 || !request.intercity)
  ) {
    return {
      source: "distance-engine",
      sourceLabel: pricingSourceLabels["distance-engine"],
      basePrice: service.basePrice,
      baseExplain: `هزینه پایه اعزام سرویس «${service.title}». مسافت جداگانه حساب می‌شود.`,
      baseSourceValue: `سرویس‌ها ← ${service.title} ← قیمت پایه = ${money(service.basePrice)}`,
      baseEditableField: `سرویس‌ها ← ${service.title} ← قیمت پایه`,
      includesDistance: false,
      notes,
    }
  }

  /* ── ۳) تخمین استانی ────────────────────────────────── */

  if (sourceEnabled(config, "regional-estimate")) {
    const region = findRegionalEstimate(config.regionalEstimates, request.destinationCity)
    if (region) {
      notes.push({
        level: "warning",
        message:
          `این مقصد در جدول تعرفه نبود و مسافت دقیق هم در دسترس نیست. ` +
          `مبلغ بر اساس میانگین استان «${region.province}» تخمین زده شد — قبل از قول دادن به مشتری تأیید بگیرید.`,
      })
      const amount = Math.round(region.estimatedBasePrice * region.coefficient)
      return {
        source: "regional-estimate",
        sourceLabel: pricingSourceLabels["regional-estimate"],
        basePrice: amount,
        baseExplain: `میانگین تعرفه استان «${region.province}» مبنا قرار گرفت.`,
        baseSourceValue: `تخمین استانی ← ${region.province} = ${money(region.estimatedBasePrice)} × ${region.coefficient}`,
        baseEditableField: `زنجیره جایگزین ← تخمین استانی ← ${region.province}`,
        includesDistance: true,
        notes,
      }
    }
  }

  /* ── آخرین پناهگاه ─────────────────────────────────── */

  notes.push({
    level: "error",
    message:
      "هیچ‌کدام از روش‌های قیمت‌گذاری قابل استفاده نبود. فقط هزینه پایه سرویس اعمال شد. " +
      "لطفاً مقصد را در جدول شهرها ثبت کنید یا مسافت را مشخص کنید.",
  })

  return {
    source: "distance-engine",
    sourceLabel: pricingSourceLabels["distance-engine"],
    basePrice: service.basePrice,
    baseExplain: `فقط هزینه پایه سرویس «${service.title}».`,
    baseSourceValue: `سرویس‌ها ← ${service.title} ← قیمت پایه`,
    baseEditableField: `سرویس‌ها ← ${service.title} ← قیمت پایه`,
    includesDistance: false,
    notes,
  }
}

/**
 * اعمال قفل‌های نرخ‌نامه پیش از محاسبه — نه بعد از آن.
 * ════════════════════════════════════════════════════
 *   • تعمیر در محل با ایاب و ذهاب ۵۰۰٬۰۰۰ تومانی سند حساب می‌شود.
 */
function guardedConfig(config: PricingConfig): PricingConfig {
  return {
    ...config,
    services: guardedServices(config.services),
  }
}

/**
 * محاسبه یک برآورد کامل.
 * اگر از جدول تعرفه استفاده شود، محاسبه کیلومتری هم انجام می‌شود
 * تا دو عدد مقایسه شوند و در صورت اختلاف زیاد هشدار داده شود (فاز ۱۱).
 */
export function estimate(
  config: PricingConfig,
  request: EstimateRequest,
): EstimateResult | null {
  const cfg = guardedConfig(config)
  const service = findService(cfg.services, request.serviceId)
  if (!service) return null

  /*
   * یکسان‌سازی دامنه سفر: اگر tripScope (از مختصات) آمده باشد، پرچم intercity
   * از روی آن بازنویسی می‌شود. بنابراین انتخاب سرویس «بین‌شهری» برای یک
   * مسیر داخل تهران دیگر بارنامه/بیمه‌نامه یا تعرفه بین‌شهری فعال نمی‌کند.
   */
  const tripScope: TripScope =
    request.tripScope ?? (request.intercity ? "intercity" : "local")
  request = { ...request, tripScope, intercity: tripScope === "intercity" }

  const basis = resolveBasis(cfg, service, request)
  const result = buildEstimate(cfg, service, request, basis)

  if (basis.source === "city-tariff" && request.distanceKm > 0) {
    const distanceBasis: PriceBasis = {
      source: "distance-engine",
      sourceLabel: pricingSourceLabels["distance-engine"],
      basePrice: service.basePrice,
      baseExplain: "محاسبه موازی برای مقایسه با جدول تعرفه.",
      baseSourceValue: "محاسبه موازی",
      baseEditableField: "—",
      includesDistance: false,
      notes: [],
    }
    const distanceResult = buildEstimate(cfg, service, request, distanceBasis)
    result.distanceEngineTotal = distanceResult.total

    const cmp = compareTariffWithDistance(
      result.total,
      distanceResult.total,
      config.general.tariffVsDistanceWarnPercent,
    )
    if (cmp.warning) {
      result.warnings.push({ level: "warning", message: cmp.warning })
      result.explanation.push(
        `مقایسه: محاسبه کیلومتری برای این مسیر ${formatMoney(distanceResult.total, config.general.currency)} می‌شد.`,
      )
    }
  }

  /*
   * «اجرت تعمیر توافقی» سند: عددی برایش نمی‌سازیم، ولی مشتری باید بداند
   * مبلغ اعلام‌شده فقط ایاب و ذهاب است و اجرت پس از عیب‌یابی توافق می‌شود.
   */
  if (isRoadsideTariffService(service.id)) {
    result.warnings.push(roadsideLaborWarning())
  }

  result.tripScope = tripScope
  applyTehranCap(result, service.id, tripScope, config.general.currency, request.distanceKm)

  return result
}

/**
 * سقف برآورد داخل تهران (۵٬۰۰۰٬۰۰۰ تومان)
 * ════════════════════════════════════════
 * ترتیب درست: اول برآورد واقعی کامل ساخته می‌شود (پایه، مسافت، اضافه‌بها،
 * کف، مالیات، گرد کردن و بازه)، بعد فقط بخش «حمل» بازهٔ نهایی به سقف
 * محدود می‌شود. کارشناسی خودرو و افزودنی‌های جداگانه یدک‌کش طبق
 * CAP_INCLUDES_SEPARATE_SERVICES جداگانه نمایش داده می‌شوند.
 * سفر بین‌شهری و سفر داخل شهرهای دیگر هرگز سقف نمی‌خورند.
 */
export function applyTehranCap(
  result: EstimateResult,
  serviceId: string,
  scope: TripScope,
  currency: string,
  distanceKm: number = 0,
): void {
  const cap = tehranLocalTransportCap(distanceKm)
  const eligible = tehranCapApplies(serviceId, scope)
  const base = {
    eligible,
    applied: false,
    cap,
    uncappedTransport: 0,
    uncappedMax: result.priceHigh,
  }
  if (!eligible || result.quote) {
    result.tehranCap = base
    return
  }

  const separate = CAP_INCLUDES_SEPARATE_SERVICES
    ? 0
    : result.usedYadakEngine
      ? Math.max(0, result.addOnTotal || 0)
      : Math.max(0, (result.inspectionTotal || 0) - (result.bundleDiscount || 0))

  const tExp = Math.max(0, result.expectedPrice - separate)
  const tLow = Math.max(0, result.priceLow - separate)
  const tHigh = Math.max(0, result.priceHigh - separate)
  base.uncappedTransport = tExp

  if (tHigh <= cap) {
    result.tehranCap = base
    return
  }

  const newExp = Math.min(tExp, cap)
  const newLow = Math.min(tLow, newExp)
  const newHigh = cap
  const delta = newExp - tExp
  const money = (n: number) => formatMoney(n, currency)

  if (delta !== 0) {
    const newTotal = result.total + delta
    result.layers.push({
      id: "tehran-cap",
      label: "سقف برآورد داخل تهران",
      kind: "cap",
      amount: delta,
      factor: 1,
      runningTotal: newTotal,
      explain:
        `برآورد واقعی حمل ${money(tExp)} بود؛ برای سفر داخل شهر تهران ` +
        `مبلغ حمل حداکثر ${money(cap)} اعلام می‌شود.`,
      sourceValue: money(cap),
      editableField: "pricing/local-rules.ts ← TEHRAN_LOCAL_PRICE_CAP",
    })
    result.formula = result.formula.replace(
      " = برآورد نهایی",
      " − سقف داخل تهران = برآورد نهایی",
    )
    result.formulaWithNumbers = result.formulaWithNumbers.replace(
      / = [^=]+$/,
      ` − ${money(-delta)} = ${money(newTotal)}`,
    )
    result.total = newTotal
    result.expectedPrice = newTotal
  }
  if (result.transportTotal > cap) result.transportTotal = cap

  result.priceLow = newLow + separate
  result.priceHigh = newHigh + separate
  result.minEstimatedPrice = result.priceLow
  result.maxEstimatedPrice = result.priceHigh

  result.tehranCap = { ...base, applied: true }
  result.warnings.push({
    level: "info",
    message:
      `سقف برآورد داخل تهران اعمال شد: هزینه حمل داخل شهر تهران بیش از ${money(cap)} اعلام نمی‌شود ` +
      `(برآورد پیش از سقف: ${money(tLow)} تا ${money(tHigh)}).`,
  })
  result.explanation.push(
    `سقف داخل تهران: بازه حمل از ${money(tLow)}–${money(tHigh)} به ${money(newLow)}–${money(newHigh)} محدود شد.` +
      (separate > 0
        ? ` ${money(separate)} خدمات جداگانه (کارشناسی/افزودنی) جدا از سقف است.`
        : ""),
  )
}

/** محاسبه همه سرویس‌های ممکن — برای صفحه مقایسه */
export function estimateAll(
  config: PricingConfig,
  request: Omit<EstimateRequest, "serviceId">,
): EstimateResult[] {
  return visibleServices(config.services)
    .map((s) => estimate(config, { ...request, serviceId: s.id }))
    .filter((r): r is EstimateResult => r !== null)
}

/** مبلغ خام محاسبه کیلومتری — برای نمایش در پنل مدیریت */
export function distanceOnlyPrice(
  config: PricingConfig,
  distanceKm: number,
  perKmOverride?: number | null,
): number {
  return calculateDistancePrice(config.distanceBands, distanceKm, perKmOverride ?? null)
    .total
}

/* ════════════════════════════════════════════════════
   کمک‌کننده‌های زمان — برای پر کردن خودکار تیک‌های «شب» و «تعطیل»
   ════════════════════════════════════════════════════ */

/** آیا این لحظه در بازه شبانه تعریف‌شده در پنل قرار دارد؟ */
export function isNightTime(config: PricingConfig, date: Date = new Date()): boolean {
  const h = date.getHours()
  const { nightFromHour: from, nightToHour: to } = config.general
  if (from === to) return false
  return from > to ? h >= from || h < to : h >= from && h < to
}

/** آیا امروز جمعه است؟ (تعطیلات رسمی دیگر را اپراتور دستی تیک می‌زند) */
export function isWeeklyHoliday(date: Date = new Date()): boolean {
  return date.getDay() === 5
}
