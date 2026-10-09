/**
 * pricing/yadak.ts — موتور قیمت اختصاصی «یدک‌کش» (نسخه تعرفه پنج‌گروهی)
 * ════════════════════════════════════════════════════════════════════════════
 * فرمول واحد و بدون استثنا:
 *
 *     قیمت حمل = ورودی گروه تعرفه + (مسافت واقعی جاده × کیلومتری همان گروه)
 *
 * سپس — و فقط سپس — مواردی که خود نرخ‌نامه یا سیاست صریح شرکت اجازه داده:
 *
 *   + اضافه‌بهای شرایط ویژه   (درصد جمع‌شدنی روی «ورودی + مسیر» و بس)
 *   + خدمات عملیاتی         (پارکینگ، معطلی مازاد، توقف اضافه)
 *   − تخفیف رزرو
 *   + افزودنی اختیاری         (کارشناسی خودرو — دقیقاً یک بار، بدون هیچ ضریب)
 *
 * چه چیزهایی عمداً حذف شدند؟
 *   • اضافه‌بهای «نوع خودرو» — خود گروه‌بندی نرخ‌نامه دقیقاً همین کار را می‌کند.
 *     نگه داشتنش یعنی دو بار پول گرفتن بابت یک واقعیت.
 *   • نرخ کیلومتری عمومی — هر گروه نرخ مستقل خودش را دارد.
 *   • حداقل هزینه حمل پیش‌فرض — خود ورودی گروه کف قیمت است.
 *   • معیار «تعطیل رسمی» — چنین ردیفی در نرخ‌نامه وجود ندارد.
 *
 * گروه پنجم، مدل ناشناس، و بار/اضافه‌وزن هرگز عدد نمی‌گیرند؛ مستقیم به استعلام می‌روند.
 *
 * ⚠️ هیچ عددی در این فایل ثابت نیست. همه از `rules` (پنل مدیریت ← یدک‌کش) می‌آید.
 */

import { formatMoney } from "./format"
import { INSPECTION_FLAT_FEE } from "./inspection"
import type { TripScope } from "./trip-scope"
import { matchVehicle, type VehicleMatch, type YadakVehicle } from "./vehicle-catalog"
import {
  findTariffGroup,
  findTariffVariant,
  tariffRate,
  YADAK_SPECIAL_CONDITIONS,
  YADAK_TARIFF_GROUPS,
  type YadakConditionId,
  type YadakSpecialCondition,
  type YadakTariffColumn,
  type YadakTariffGroup,
  type YadakTariffGroupId,
} from "./yadak-tariff"
import type {
  EstimateRequest,
  EstimateWarning,
  Money,
  Percent,
  PriceLayer,
  YadakKeshRules,
  YadakModifierId,
  YadakSurcharge,
} from "./types"

/* ════════════════════════════════════════════════════════════
   خروجی محاسبه
   ════════════════════════════════════════════════════════════ */

export type YadakDistanceDetail = {
  /** مسافتی که واقعاً در نرخ کیلومتری ضرب شد */
  chargeableKm: number
  /** مسافت خام پیش از قاعده گرد کردن */
  rawKm: number
  /** همیشه صفر در مدل نرخ‌نامه — نرخ‌نامه کیلومتر رایگان ندارد */
  includedKm: number
  amount: Money
  breakdownText: string
  effectivePerKm: Money
  /** قاعده گرد کردنی که اعمال شد — برای نمایش شفاف به مشتری */
  roundingText: string
}

export type YadakModifierHit = {
  id: YadakModifierId
  label: string
  percent: Percent
  amount: Money
  source: string
}

/** دلیل‌های مجاز برای رفتن به مسیر استعلام */
export type YadakQuoteReason =
  "group-5" | "unknown-model" | "model-not-selected" | "cargo" | "needs-review"

export type YadakQuote = {
  required: true
  reason: YadakQuoteReason
  title: string
  message: string
  source: string
}

export type YadakResolvedGroup = {
  id: YadakTariffGroupId
  label: string
  entryFee: Money
  perKm: Money
  variantLabel: string | null
  source: string
  /** ستون نرخ‌نامه: یدک‌کش (نیسان جرثقیل) یا کفی خودروبر */
  column: YadakTariffColumn
}

export type YadakEstimate = {
  layers: PriceLayer[]
  formulaParts: string[]
  numberParts: string[]
  explanation: string[]
  warnings: EstimateWarning[]

  transportTotal: Money
  addOnTotal: Money
  total: Money

  /* ── اجزای مبلغ، برای گزارش سلامت قیمت ── */
  baseFee: Money
  distance: YadakDistanceDetail
  vehicleSurcharge: Money
  vehicleLabel: string
  conditionSurcharge: Money
  conditionLabel: string
  modifierAmount: Money
  modifierPercent: Percent
  modifiers: YadakModifierHit[]
  operationalTotal: Money
  discountAmount: Money
  selectedAddOns: Array<{ id: string; title: string; amount: Money }>

  variableAmount: Money
  minChargeApplied: boolean
  maxChargeApplied: boolean

  /* ── مخصوص نسخه پنج‌گروهی ── */

  /** اگر پر باشد، هیچ عددی قابل اعلام نیست و همه مبالغ صفرند */
  quote: YadakQuote | null
  /** گروه تعرفه‌ای که خودکار تشخیص داده شد */
  tariffGroup: YadakResolvedGroup | null
  /** خودروی شناسایی‌شده */
  vehicleModel: { id: string; brand: string; model: string } | null
  /** وضعیت تطابق مدل */
  vehicleMatch: VehicleMatch
  /** مسافتی که واقعاً فاکتور شد */
  billedDistanceKm: number
}

/* ════════════════════════════════════════════════════════════
   کمک‌کننده‌ها
   ════════════════════════════════════════════════════════════ */

const money = (value: Money, currency: string) => formatMoney(value, currency)

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function groupNumber(value: unknown): string {
  return Math.round(safeNumber(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}

/**
 * جست‌وجوی یک اضافه‌بهای جمع‌شدنی در جدول، با احترام به سقف.
 * در مدل جدید فقط برای جدول «وضعیت خودرو» (سیاست شرکت) به کار می‌رود؛
 * جدول «نوع خودرو» بازنشسته شده و همه ردیف‌هایش خاموش و صفرند.
 */
export function lookupYadakSurcharge(
  table: YadakSurcharge[],
  id: string | null | undefined,
  cap: Money,
): { amount: Money; label: string; entry?: YadakSurcharge; capped: boolean } {
  if (!id) return { amount: 0, label: "—", capped: false }
  const entry = (table ?? []).find((row) => row.id === id)
  if (!entry) return { amount: 0, label: `«${id}» تعریف نشده`, capped: false }
  if (!entry.enabled) return { amount: 0, label: entry.label, entry, capped: false }

  const raw = Math.max(0, safeNumber(entry.amount))
  const limit = cap > 0 ? cap : Number.POSITIVE_INFINITY
  const amount = Math.min(raw, limit)
  return { amount, label: entry.label, entry, capped: amount < raw }
}

/**
 * قاعده گرد کردن مسافت.
 *
 * نرخ‌نامه درباره کسر کیلومتر ساکت است، پس این یک تصمیم پیاده‌سازی است
 * و از پنل مدیریت قابل تغییر است. متن برگشتی به مشتری نشان داده می‌شود.
 */
export function roundYadakDistance(
  rules: YadakKeshRules,
  distanceKm: number,
): { km: number; text: string } {
  const raw = Math.max(0, safeNumber(distanceKm))
  const rounding = rules.distanceRounding ?? {
    mode: "exact" as const,
    stepKm: 1,
    minimumKm: 0,
    source: "",
  }
  const step = Math.max(0, safeNumber(rounding.stepKm, 1)) || 1
  const minimum = Math.max(0, safeNumber(rounding.minimumKm, 0))

  let km = raw
  let text = "مسافت دقیقاً همان عدد مسیریاب است (بدون گرد کردن)"

  switch (rounding.mode) {
    case "ceil":
      km = Math.ceil(raw / step) * step
      text = `مسافت رو به بالا به مضرب ${round1(step)} کیلومتر گرد شد`
      break
    case "floor":
      km = Math.floor(raw / step) * step
      text = `مسافت رو به پایین به مضرب ${round1(step)} کیلومتر گرد شد`
      break
    case "nearest":
      km = Math.round(raw / step) * step
      text = `مسافت به نزدیک‌ترین مضرب ${round1(step)} کیلومتر گرد شد`
      break
    default:
      km = raw
  }

  if (minimum > 0 && km < minimum) {
    km = minimum
    text += ` و تا حداقل ${round1(minimum)} کیلومتر بالا آمد`
  }

  return { km: Math.max(0, round1(km)), text }
}

/**
 * هزینه مسیر یدک‌کش.
 *
 * در مدل نرخ‌نامه، نرخ کیلومتری از گروه تعرفه می‌آید و هیچ کیلومتر
 * رایگانی وجود ندارد. پله‌بندی دلخواه مدیر فقط وقتی خوانده می‌شود که
 * صریحاً تعریف شده باشد — و پیش‌فرض خالی است.
 */
export function calculateYadakDistance(
  rules: YadakKeshRules,
  distanceKm: number,
  perKmOverride?: Money,
): YadakDistanceDetail {
  const rounded = roundYadakDistance(rules, distanceKm)
  const km = rounded.km
  const rawKm = Math.max(0, safeNumber(distanceKm))

  if (km === 0) {
    return {
      chargeableKm: 0,
      rawKm,
      includedKm: 0,
      amount: 0,
      breakdownText: "بدون جابه‌جایی",
      effectivePerKm: 0,
      roundingText: rounded.text,
    }
  }

  const bands = (rules.distanceBands ?? [])
    .filter((band) => band.enabled)
    .sort((a, b) => a.fromKm - b.fromKm)
  const perKm = Math.max(0, safeNumber(perKmOverride ?? rules.perKm))

  if (bands.length === 0) {
    const amount = Math.round(km * perKm)
    return {
      chargeableKm: km,
      rawKm,
      includedKm: 0,
      amount,
      breakdownText: `${round1(km)} کیلومتر × ${groupNumber(perKm)}`,
      effectivePerKm: perKm,
      roundingText: rounded.text,
    }
  }

  // حالت پله‌ای اختیاری مدیر — هر کیلومتر با نرخ پله خودش
  let remaining = km
  let cursor = 0
  let amount = 0
  const parts: string[] = []

  for (const band of bands) {
    if (remaining <= 0) break
    const start = Math.max(band.fromKm, cursor)
    const end = band.toKm == null ? Number.POSITIVE_INFINITY : band.toKm
    if (end <= cursor) continue
    const span = Math.min(end - start, remaining)
    if (span <= 0) continue
    amount += Math.round(span * Math.max(0, safeNumber(band.perKm)))
    parts.push(`${round1(span)} کیلومتر × ${groupNumber(band.perKm)}`)
    remaining -= span
    cursor = start + span
  }

  if (remaining > 0) {
    const last = bands[bands.length - 1]
    amount += Math.round(remaining * Math.max(0, safeNumber(last.perKm)))
    parts.push(`${round1(remaining)} کیلومتر × ${groupNumber(last.perKm)}`)
  }

  return {
    chargeableKm: km,
    rawKm,
    includedKm: 0,
    amount,
    breakdownText: parts.join(" + "),
    effectivePerKm: km > 0 ? Math.round(amount / km) : 0,
    roundingText: rounded.text,
  }
}

/** آیا این لحظه در بازه شبانه نرخ‌نامه است؟ (۱۲ شب تا ۶ صبح) */
export function isYadakNight(rules: YadakKeshRules, date: Date = new Date()): boolean {
  const hour = date.getHours()
  const from = Math.max(0, Math.min(23, Math.round(safeNumber(rules.nightFromHour))))
  const to = Math.max(0, Math.min(23, Math.round(safeNumber(rules.nightToHour))))
  if (from === to) return false
  return from > to ? hour >= from || hour < to : hour >= from && hour < to
}

/** کدام شرایط ویژه در این سفارش علامت خورده است؟ */
function requestedConditions(
  request: EstimateRequest,
): Record<YadakConditionId, boolean> {
  return {
    weather: request.badWeather === true,
    traffic: request.heavyTraffic === true,
    night: request.night === true,
    mountain: request.mountainRoad === true,
    cargo: request.cargoLoad === true,
  }
}

/** افزودنی‌های انتخاب‌شده — هر کدام دقیقاً یک بار */
export function resolveYadakAddOns(
  rules: YadakKeshRules,
  selected: string[] | null | undefined,
): Array<{ id: string; title: string; amount: Money; description: string }> {
  const wanted = selected == null ? null : new Set(selected)
  const seen = new Set<string>()
  return (rules.addOns ?? [])
    .filter((addOn) => addOn.enabled)
    .filter((addOn) => (wanted ? wanted.has(addOn.id) : addOn.defaultSelected))
    .filter((addOn) => {
      // محافظ صریح قانون ۲۳: یک افزودنی هرگز دو بار جمع نمی‌شود
      if (seen.has(addOn.id)) return false
      seen.add(addOn.id)
      return true
    })
    .map((addOn) => ({
      id: addOn.id,
      title: addOn.title,
      /*
       * کارشناسی خودرو نرخ ثابت دارد و در هیچ شرایطی بیشتر از آن محاسبه نمی‌شود؛
       * حتی اگر عدد دیگری در تنظیمات افزودنی‌های یدک‌کش ثبت شده باشد.
       */
      amount:
        addOn.id === "expert-inspection"
          ? INSPECTION_FLAT_FEE
          : Math.max(0, Math.round(safeNumber(addOn.amount))),
      description: addOn.description,
    }))
    .filter((addOn) => addOn.amount > 0)
}

/** پایین‌ترین قیمت ممکن یدک‌کش (یا کفی) — برای نمایش «از … تومان» در صفحات سئو */
export function yadakStartingPrice(
  rules: YadakKeshRules,
  column: YadakTariffColumn = "nissan",
): Money {
  if (!rules?.enabled) return 0
  const fees = (rules.groups ?? [])
    .filter((group) => group.enabled && group.pricingMode === "formula")
    .map((group) => Math.max(0, safeNumber(tariffRate(group, null, column)?.entryFee)))
    .filter((fee) => fee > 0)
  if (fees.length === 0)
    return column === "nissan" ? Math.max(0, safeNumber(rules.baseFee)) : 0
  return Math.min(...fees)
}

/* ════════════════════════════════════════════════════════════
   تشخیص خودکار گروه تعرفه
   ════════════════════════════════════════════════════════════ */

/** متن‌های رسمی مسیر استعلام — در یک جا، قابل استفاده در همه رابط‌ها */
export const yadakQuoteMessages: Record<
  YadakQuoteReason,
  { title: string; message: string }
> = {
  "group-5": {
    title: "قیمت توافقی",
    message:
      "این نوع خودرو در گروه خودروهای توافقی قرار می‌گیرد و قیمت پس از بررسی شرایط حمل توسط کارشناس اعلام می‌شود.",
  },
  "unknown-model": {
    title: "مدل خودرو در فهرست تعرفه موجود نیست.",
    message:
      "نیاز به بررسی کارشناس — برای این خودرو در نرخ‌نامه ردیفی ثبت نشده است، پس عمداً هیچ عددی حدس نمی‌زنیم.",
  },
  "model-not-selected": {
    title: "مدل خودرو انتخاب نشده است",
    message:
      "برای محاسبه دقیق قیمت یدک‌کش، ابتدا برند و سپس مدل دقیق خودرو را انتخاب کنید. گروه تعرفه خودکار تشخیص داده می‌شود.",
  },
  cargo: {
    title: "بار یا اضافه‌وزن — نیازمند استعلام",
    message:
      "نرخ‌نامه برای حمل با بار یا اضافه‌وزن عدد ثابتی ندارد و آن را «توافقی» اعلام کرده است؛ پس قیمت باید توسط کارشناس اعلام شود.",
  },
  "needs-review": {
    title: "نیاز به بررسی کارشناس",
    message:
      "نرخ‌نامه گروه تعرفه این خودرو را به صورت قطعی مشخص نکرده است. طبق قاعده کاری، به جای حدس زدن، قیمت را کارشناس اعلام می‌کند.",
  },
}

export type YadakTariffResolution = {
  match: VehicleMatch
  vehicle: YadakVehicle | null
  group: YadakTariffGroup | null
  resolved: YadakResolvedGroup | null
  quote: YadakQuote | null
}

/**
 * تشخیص گروه تعرفه از روی مدل انتخابی مشتری.
 *
 * این تابع تنها جایی است که گروه تعیین می‌شود. هیچ قاعده حدسی مانند
 * «لوکس پس گروه ۴» یا «شاسی‌بلند پس گروه ۳» در کل پروژه وجود ندارد.
 */
export function resolveYadakTariff(
  rules: YadakKeshRules,
  request: EstimateRequest,
): YadakTariffResolution {
  const match = matchVehicle(rules.vehicles ?? [], request.vehicleModelId)
  const groups = rules.groups ?? []
  const column = tariffColumnFor(request.serviceId, rules)

  const quoteOf = (reason: YadakQuoteReason, source: string): YadakQuote => ({
    required: true,
    reason,
    ...yadakQuoteMessages[reason],
    source,
  })

  // بار و اضافه‌وزن قبل از هر چیز دیگری، چون نرخ‌نامه آن را توافقی کرده
  const cargoCondition = (rules.specialConditions ?? []).find((row) => row.id === "cargo")
  if (
    request.cargoLoad === true &&
    cargoCondition &&
    cargoCondition.enabled &&
    cargoCondition.mode === "quote"
  ) {
    return {
      match,
      vehicle: match.vehicle,
      group: null,
      resolved: null,
      quote: quoteOf(
        "cargo",
        `نرخ‌نامه — صفحه ${cargoCondition.page}، ردیف «${cargoCondition.printedText}»`,
      ),
    }
  }

  if (match.status === "not-selected") {
    return {
      match,
      vehicle: null,
      group: null,
      resolved: null,
      quote: quoteOf("model-not-selected", "فرم برآورد"),
    }
  }

  if (match.status === "unknown") {
    return {
      match,
      vehicle: null,
      group: null,
      resolved: null,
      quote: quoteOf("unknown-model", match.reason),
    }
  }

  if (
    match.status === "needs-review" ||
    !match.vehicle ||
    match.vehicle.tariffGroup == null
  ) {
    return {
      match,
      vehicle: match.vehicle,
      group: null,
      resolved: null,
      quote: quoteOf("needs-review", match.vehicle?.source ?? match.reason),
    }
  }

  const vehicle = match.vehicle
  const group = findTariffGroup(groups, vehicle.tariffGroup)

  if (!group || !group.enabled) {
    return {
      match,
      vehicle,
      group: group ?? null,
      resolved: null,
      quote: quoteOf(
        "needs-review",
        `گروه ${vehicle.tariffGroup} در پیکربندی فعلی غیرفعال یا حذف شده است`,
      ),
    }
  }

  // گروه پنجم — توافقی. هرگز عدد خودکار، هرگز سقوط به گروه چهارم.
  if (group.pricingMode === "quote") {
    return {
      match,
      vehicle,
      group,
      resolved: null,
      quote: quoteOf(
        "group-5",
        `نرخ‌نامه — صفحه ${group.provenance.page}، ${group.label} («${group.provenance.printedEntryText}»)`,
      ),
    }
  }

  // ردیف فرعی گروه — مثلاً «نیسان وانت بدون یخچال» که نرخ جدا دارد
  const variant = vehicle.variantId ? findTariffVariant(group, vehicle.variantId) : null

  const rate = tariffRate(group, variant, column)
  if (!rate) {
    return {
      match,
      vehicle,
      group,
      resolved: null,
      quote: quoteOf(
        "needs-review",
        `ستون «کفی خودروبر» برای ${group.label} در پیکربندی فعلی ثبت نشده است`,
      ),
    }
  }

  /*
   * کفی: خانه کفی «نیسان وانت بدون یخچال» در نرخ‌نامه خالی است، پس نرخ کفی
   * خود گروه اعمال می‌شود و برچسب ردیف فرعی هم نمایش داده نمی‌شود.
   */
  const variantApplies =
    variant != null && (column === "nissan" || variant.flatbed != null)

  const resolved: YadakResolvedGroup = {
    id: group.id,
    label: group.label,
    entryFee: Math.max(0, safeNumber(rate.entryFee)),
    perKm: Math.max(0, safeNumber(rate.perKm)),
    variantLabel: variantApplies ? variant!.label : null,
    column,
    source:
      column === "flatbed"
        ? `نرخ‌نامه — ستون «کفی خودروبر»، ${group.label}` +
          (variant && !variantApplies
            ? ` (خانه کفی ردیف «${variant.label}» خالی است؛ نرخ کفی همین گروه اعمال شد)`
            : variantApplies
              ? ` ← ردیف «${variant!.label}»`
              : "")
        : variant
          ? `نرخ‌نامه — ستون ${group.provenance.column}، ${group.label} ← ردیف «${variant.label}»`
          : `نرخ‌نامه — ستون ${group.provenance.column}، ${group.label}`,
  }

  return { match, vehicle, group, resolved, quote: null }
}

/* ════════════════════════════════════════════════════════════
   سازنده لایه‌ها
   ════════════════════════════════════════════════════════════ */

class YadakStack {
  readonly layers: PriceLayer[] = []
  total = 0

  add(layer: Omit<PriceLayer, "factor" | "runningTotal">): void {
    if (!Number.isFinite(layer.amount) || layer.amount === 0) return
    const amount = Math.round(layer.amount)
    this.total += amount
    this.layers.push({
      ...layer,
      amount,
      factor: 1,
      runningTotal: Math.round(this.total),
    })
  }

  setTo(
    layer: Omit<PriceLayer, "factor" | "runningTotal" | "amount">,
    newTotal: Money,
  ): boolean {
    const delta = Math.round(newTotal - this.total)
    if (delta === 0) return false
    this.total = Math.round(newTotal)
    this.layers.push({
      ...layer,
      amount: delta,
      factor: 1,
      runningTotal: Math.round(this.total),
    })
    return true
  }
}

/** خروجی خالی برای مسیر استعلام — همه مبالغ صفر */
function quoteOnlyEstimate(
  resolution: YadakTariffResolution,
  rules: YadakKeshRules,
  request: EstimateRequest,
): YadakEstimate {
  const quote = resolution.quote!
  const rounded = roundYadakDistance(rules, request.distanceKm ?? 0)

  return {
    layers: [],
    formulaParts: [],
    numberParts: [],
    explanation: [
      quote.message,
      `منبع این تصمیم: ${quote.source}`,
      "هیچ عددی تولید نشد — نه مبلغ، نه بازه، نه حداقل. این رفتار عمدی است.",
    ],
    warnings: [{ level: "info", message: `${quote.title} — ${quote.message}` }],

    transportTotal: 0,
    addOnTotal: 0,
    total: 0,

    baseFee: 0,
    distance: {
      chargeableKm: rounded.km,
      rawKm: Math.max(0, safeNumber(request.distanceKm)),
      includedKm: 0,
      amount: 0,
      breakdownText: "محاسبه نشد — قیمت این سفارش توافقی است",
      effectivePerKm: 0,
      roundingText: rounded.text,
    },
    vehicleSurcharge: 0,
    vehicleLabel: resolution.vehicle?.model ?? "—",
    conditionSurcharge: 0,
    conditionLabel: "—",
    modifierAmount: 0,
    modifierPercent: 0,
    modifiers: [],
    operationalTotal: 0,
    discountAmount: 0,
    selectedAddOns: [],

    variableAmount: 0,
    minChargeApplied: false,
    maxChargeApplied: false,

    quote,
    tariffGroup: null,
    vehicleModel: resolution.vehicle
      ? {
          id: resolution.vehicle.id,
          brand: resolution.vehicle.brand,
          model: resolution.vehicle.model,
        }
      : null,
    vehicleMatch: resolution.match,
    billedDistanceKm: 0,
  }
}

/* ════════════════════════════════════════════════════════════
   محاسبه اصلی
   ════════════════════════════════════════════════════════════ */

export function calculateYadakKesh(
  rules: YadakKeshRules,
  request: EstimateRequest,
  currency = "تومان",
  globalAdjustmentPercent = 0,
): YadakEstimate {
  const fmt = (value: number) => money(value, currency)
  const stack = new YadakStack()
  const formulaParts: string[] = []
  const numberParts: string[] = []
  const explanation: string[] = []
  const warnings: EstimateWarning[] = []

  /* ─── ۱) خودرو ← گروه تعرفه — پیش از هر محاسبه‌ای ─── */

  const resolution = resolveYadakTariff(rules, request)
  if (resolution.quote) return quoteOnlyEstimate(resolution, rules, request)

  const group = resolution.resolved!
  const vehicle = resolution.vehicle!

  explanation.push(
    `خودروی شما: ${vehicle.brand} ${vehicle.model} ← گروه تعرفه: ${group.label}` +
      (group.variantLabel ? ` (ردیف «${group.variantLabel}»)` : ""),
  )
  explanation.push(`منبع این گروه: ${group.source}`)

  if (vehicle.confidence !== "high") {
    warnings.push({
      level: "info",
      message:
        `نگاشت «${vehicle.model}» به ${group.label} با اطمینان کامل ثبت نشده است. ${vehicle.notes}`.trim(),
    })
  }

  /* ─── ۲) ورودی گروه ─── */

  const entryFee = group.entryFee
  const columnLabel = group.column === "flatbed" ? "کفی خودروبر" : "یدک‌کش"
  stack.add({
    id: "yadak-base",
    label:
      group.column === "flatbed" ? `ورودی کفی — ${group.label}` : `ورودی ${group.label}`,
    kind: "base",
    amount: entryFee,
    explain:
      `حق اعزام ثابت ${group.label} طبق نرخ‌نامه. این مبلغ پوشش حرکت خودروبر تا محل، بارگیری و مهاربندی است.` +
      (group.variantLabel ? ` ردیف اختصاصی «${group.variantLabel}» اعمال شد.` : ""),
    sourceValue: group.source,
    editableField: `یدک‌کش ← تعرفه گروه‌ها ← ${group.label} ← ورودی ${columnLabel}`,
  })
  formulaParts.push(`ورودی ${group.label}`)
  numberParts.push(fmt(entryFee))

  /* ─── ۳) هزینه مسیر — مسافت واقعی جاده × کیلومتری همین گروه ─── */

  const distance = calculateYadakDistance(rules, request.distanceKm ?? 0, group.perKm)
  if (distance.amount > 0) {
    stack.add({
      id: "yadak-distance",
      label: "هزینه مسیر",
      kind: "distance",
      amount: distance.amount,
      explain: `${distance.breakdownText} — ${distance.roundingText}. نرخ کیلومتری از ${group.label} گرفته شد، نه از یک نرخ عمومی.`,
      sourceValue: `${groupNumber(group.perKm)} تومان بر کیلومتر — ${group.source}`,
      editableField: `یدک‌کش ← تعرفه گروه‌ها ← ${group.label} ← کیلومتری ${columnLabel}`,
    })
    formulaParts.push("هزینه مسیر")
    numberParts.push(fmt(distance.amount))
  }

  /** مبنای درصدهای شرایط ویژه — دقیقاً «ورودی + مسیر» و لا غیر */
  const tariffSubtotal = entryFee + distance.amount

  /* ─── ۴) شرایط ویژه — جمع جبری، نه ضرب در هم ─── */

  const requested = requestedConditions(request)
  const stacking = rules.modifierStacking === "max" ? "max" : "sum"
  const activeConditions: YadakSpecialCondition[] = (
    rules.specialConditions ?? []
  ).filter(
    (condition) =>
      condition.enabled &&
      condition.mode === "percent" &&
      requested[condition.id] === true,
  )

  const rawPercent =
    stacking === "max"
      ? activeConditions.reduce(
          (top, condition) => Math.max(top, Math.max(0, safeNumber(condition.percent))),
          0,
        )
      : activeConditions.reduce(
          (sum, condition) => sum + Math.max(0, safeNumber(condition.percent)),
          0,
        )

  const percentCap = Math.max(0, safeNumber(rules.maxCombinedModifierPercent))
  const modifierPercent = percentCap > 0 ? Math.min(rawPercent, percentCap) : rawPercent
  const modifierAmount = Math.round((tariffSubtotal * modifierPercent) / 100)

  const modifiers: YadakModifierHit[] = activeConditions.map((condition) => {
    const share =
      rawPercent > 0 ? Math.max(0, safeNumber(condition.percent)) / rawPercent : 0
    return {
      id: condition.id as YadakModifierId,
      label: condition.label,
      percent: Math.max(0, safeNumber(condition.percent)),
      amount: Math.round(modifierAmount * share),
      source: `نرخ‌نامه — صفحه ${condition.page}، ردیف «${condition.printedText}»`,
    }
  })

  if (modifierAmount > 0) {
    const detail = modifiers.map((hit) => `${hit.label} ${hit.percent}٪`).join(" + ")
    stack.add({
      id: "yadak-conditions",
      label: `اضافه‌بهای شرایط خاص (${modifierPercent}٪)`,
      kind: "coefficient",
      amount: modifierAmount,
      explain:
        `${detail} — درصدها ${stacking === "max" ? "فقط بزرگترین مورد" : "جمع جبری"} حساب شدند، نه ضرب در هم. ` +
        `مبنای درصد فقط «ورودی + هزینه مسیر» (${fmt(tariffSubtotal)}) است؛ ` +
        `پارکینگ، معطلی و کارشناسی درصد نمی‌گیرند.` +
        (percentCap > 0 && rawPercent > percentCap
          ? ` جمع درصدها ${rawPercent}٪ می‌شد که به سقف ${percentCap}٪ کاهش یافت.`
          : ""),
      sourceValue: modifiers.map((hit) => hit.source).join(" | "),
      editableField: "یدک‌کش ← شرایط ویژه",
    })
    formulaParts.push("اضافه‌بهای شرایط خاص")
    numberParts.push(fmt(modifierAmount))

    if (percentCap > 0 && rawPercent > percentCap) {
      warnings.push({
        level: "info",
        message: `جمع درصدهای شرایط خاص (${rawPercent}٪) از سقف مجاز (${percentCap}٪) بیشتر بود و تا سقف کاهش یافت.`,
      })
    }
  }

  /* ─── ۵) لایه سیاست شرکت — وضعیت خودرو (پیش‌فرض خاموش) ─── */

  const condition = lookupYadakSurcharge(
    rules.conditionSurcharges ?? [],
    request.condition,
    Math.max(0, safeNumber(rules.maxConditionSurcharge)),
  )
  if (condition.amount > 0) {
    stack.add({
      id: "yadak-condition-state",
      label: `وضعیت خودرو: ${condition.label}`,
      kind: "addon",
      amount: condition.amount,
      explain:
        "این یک لایه سیاست شرکت است، نه ردیف نرخ‌نامه. مبلغ ثابت است، هیچ درصدی روی آن نمی‌رود و در گروه تعرفه اثر ندارد.",
      sourceValue: condition.entry?.source ?? "سیاست شرکت",
      editableField: "یدک‌کش ← وضعیت خودرو",
    })
    formulaParts.push("وضعیت خودرو")
    numberParts.push(fmt(condition.amount))
  }

  /* ─── ۶) خدمات عملیاتی ─── */

  let operationalTotal = 0
  let variableOperational = 0

  if (rules.parkingApplies && request.parking === true) {
    const parkingFee = Math.max(0, safeNumber(rules.parkingFee))
    if (parkingFee > 0) {
      operationalTotal += parkingFee
      stack.add({
        id: "yadak-parking",
        label: "خروج از پارکینگ یا طبقه منفی",
        kind: "addon",
        amount: parkingFee,
        explain:
          "خارج کردن خودرو از پارکینگ بسته وینچ دستی و زمان اضافه می‌خواهد. مبلغ ثابت است.",
        sourceValue: fmt(parkingFee),
        editableField: "یدک‌کش ← خدمات عملیاتی ← پارکینگ",
      })
      formulaParts.push("پارکینگ")
      numberParts.push(fmt(parkingFee))
    }
  }

  const waitingMinutes = Math.max(0, safeNumber(request.waitingMinutes))
  const freeMinutes = Math.max(0, safeNumber(rules.freeWaitingMinutes))
  const billableWaiting = Math.max(0, waitingMinutes - freeMinutes)
  if (billableWaiting > 0) {
    const waitingAmount = Math.round(
      billableWaiting * Math.max(0, safeNumber(rules.waitingPerMinute)),
    )
    if (waitingAmount > 0) {
      operationalTotal += waitingAmount
      variableOperational += waitingAmount
      stack.add({
        id: "yadak-waiting",
        label: "معطلی مازاد",
        kind: "addon",
        amount: waitingAmount,
        explain: `${Math.round(freeMinutes)} دقیقه معطلی رایگان است؛ ${Math.round(billableWaiting)} دقیقه مازاد محاسبه شد.`,
        sourceValue: `${groupNumber(rules.waitingPerMinute)} تومان بر دقیقه`,
        editableField: "یدک‌کش ← خدمات عملیاتی ← معطلی",
      })
      formulaParts.push("معطلی مازاد")
      numberParts.push(fmt(waitingAmount))
    }
  }

  const extraStops = Math.max(0, Math.round(safeNumber(request.extraStops)))
  if (extraStops > 0) {
    const stopAmount = extraStops * Math.max(0, safeNumber(rules.extraStopFee))
    if (stopAmount > 0) {
      operationalTotal += stopAmount
      variableOperational += stopAmount
      stack.add({
        id: "yadak-extra-stops",
        label: `توقف اضافه (${extraStops} مورد)`,
        kind: "addon",
        amount: stopAmount,
        explain: "هر توقف خارج از مبدأ و مقصد، مبلغ ثابتی دارد.",
        sourceValue: `${groupNumber(rules.extraStopFee)} تومان برای هر توقف`,
        editableField: "یدک‌کش ← خدمات عملیاتی ← توقف اضافه",
      })
      formulaParts.push("توقف اضافه")
      numberParts.push(fmt(stopAmount))
    }
  }

  /* ─── ۷) تخفیف رزرو ─── */

  let discountAmount = 0
  if (request.timing === "scheduled") {
    const percent = Math.max(0, safeNumber(rules.scheduledDiscountPercent))
    if (percent > 0) {
      const cap = Math.max(0, safeNumber(rules.maxScheduledDiscount))
      const raw = Math.round((stack.total * percent) / 100)
      discountAmount = cap > 0 ? Math.min(raw, cap) : raw
      if (discountAmount > 0) {
        stack.add({
          id: "yadak-scheduled-discount",
          label: `تخفیف رزرو قبلی (${percent}٪)`,
          kind: "discount",
          amount: -discountAmount,
          explain: `رزرو از پیش برنامه‌ریزی ناوگان را آسان می‌کند${cap > 0 ? `، تا سقف ${fmt(cap)}` : ""}.`,
          sourceValue: `${percent}٪`,
          editableField: "یدک‌کش ← تخفیف رزرو",
        })
        formulaParts.push("تخفیف رزرو")
        numberParts.push(`− ${fmt(discountAmount)}`)
      }
    }
  }

  /* ─── ۸) تعدیل کلی شرکت — فقط روی بخش حمل ─── */

  const adjustPercent = safeNumber(globalAdjustmentPercent)
  if (adjustPercent !== 0 && stack.total > 0) {
    const delta = Math.round((stack.total * adjustPercent) / 100)
    if (delta !== 0) {
      stack.add({
        id: "yadak-global-adjust",
        label: `تعدیل کلی شرکت (${adjustPercent}٪)`,
        kind: "coefficient",
        amount: delta,
        explain:
          "اهرم تعدیل کلی شرکت — یک سیاست تجاری است، نه ردیف نرخ‌نامه. فقط روی بخش حمل می‌نشیند، نه روی کارشناسی.",
        sourceValue: `${adjustPercent}٪`,
        editableField: "تنظیمات عمومی ← تعدیل کلی",
      })
      formulaParts.push("تعدیل کلی")
      numberParts.push(`${delta > 0 ? "+" : "−"} ${fmt(Math.abs(delta))}`)
    }
  }

  /* ─── ۹) کف و سقف ─── */

  let minChargeApplied = false
  let maxChargeApplied = false

  const minCharge = Math.max(0, safeNumber(rules.minTransportCharge))
  if (minCharge > 0 && stack.total < minCharge) {
    minChargeApplied = stack.setTo(
      {
        id: "yadak-min",
        label: "حداقل هزینه حمل",
        kind: "floor",
        explain:
          "این کف یک سیاست شرکت است، نه ردیف نرخ‌نامه. در پیکربندی پیش‌فرض صفر است، چون خود ورودی گروه کف واقعی قیمت است.",
        sourceValue: fmt(minCharge),
        editableField: "یدک‌کش ← حداقل هزینه حمل",
      },
      minCharge,
    )
    if (minChargeApplied) {
      formulaParts.push("حداقل هزینه")
      numberParts.push(fmt(minCharge))
      warnings.push({
        level: "info",
        message: `مبلغ محاسبه‌شده از حداقل پیکربندی‌شده (${fmt(minCharge)}) کمتر بود. دقت کنید که این کف در نرخ‌نامه وجود ندارد.`,
      })
    }
  }

  const maxCharge = Math.max(0, safeNumber(rules.maxTransportCharge))
  if (maxCharge > 0 && stack.total > maxCharge) {
    maxChargeApplied = stack.setTo(
      {
        id: "yadak-max",
        label: "سقف هزینه حمل",
        kind: "cap",
        explain: "مبلغ حمل به سقف پیکربندی‌شده محدود شد.",
        sourceValue: fmt(maxCharge),
        editableField: "یدک‌کش ← سقف هزینه حمل",
      },
      maxCharge,
    )
    if (maxChargeApplied) {
      formulaParts.push("سقف هزینه")
      numberParts.push(fmt(maxCharge))
    }
  }

  const transportTotal = Math.max(0, Math.round(stack.total))

  /* ─── ۱۰) افزودنی اختیاری — پس از کف و سقف، دقیقاً یک بار ─── */

  const selectedAddOns = resolveYadakAddOns(rules, request.selectedAddOns)
  let addOnTotal = 0
  for (const addOn of selectedAddOns) {
    addOnTotal += addOn.amount
    stack.add({
      id: `yadak-addon-${addOn.id}`,
      label: addOn.title,
      kind: addOn.id === "expert-inspection" ? "inspection" : "addon",
      amount: addOn.amount,
      explain: `${addOn.description} این مبلغ مستقل از حمل است: دقیقاً یک بار جمع می‌شود، هیچ درصدی روی آن نمی‌رود و گروه تعرفه را تغییر نمی‌دهد.`,
      sourceValue: fmt(addOn.amount),
      editableField: "یدک‌کش ← افزودنی‌ها",
    })
    formulaParts.push(addOn.title)
    numberParts.push(fmt(addOn.amount))
  }

  /* ─── ۱۱) بخش واقعاً مبهم — مبنای پهنای بازه ─── */

  /*
   * گروه تعرفه قطعی است. ورودی قطعی است. درصدها قطعی‌اند. کارشناسی قطعی است.
   * تنها چیزهایی که حقیقتاً ممکن است جابه‌جا شوند:
   *   • معطلی و توقف اضافه (در لحظه معلوم می‌شوند)
   *   • مسافت، فقط وقتی مسیریاب جواب نداده و عدد تخمینی است
   */
  const distanceIsMeasured = request.distanceIsMeasured !== false
  const variableAmount = variableOperational + (distanceIsMeasured ? 0 : distance.amount)

  if (!distanceIsMeasured && distance.amount > 0) {
    warnings.push({
      level: "info",
      message:
        "مسافت از مسیریاب واقعی خوانده نشد و تخمینی است؛ پس فقط همین بخش بازه می‌سازد.",
    })
  }

  /* ─── ۱۲) توضیحات و هشدارهای پایانی ─── */

  explanation.push(
    `فرمول حمل: ${fmt(entryFee)} (ورودی ${group.label}) + ${round1(distance.chargeableKm)} کیلومتر × ${groupNumber(group.perKm)} = ${fmt(tariffSubtotal)}`,
  )
  if (distance.rawKm !== distance.chargeableKm) {
    explanation.push(
      `مسافت مسیریاب: ${round1(distance.rawKm)} کیلومتر ← مسافت فاکتورشده: ${round1(distance.chargeableKm)} کیلومتر (${distance.roundingText}).`,
    )
  }
  explanation.push(
    "هیچ ضریب نوع خودرویی روی این مبلغ اعمال نشد؛ تفاوت خودروها از پیش در خود گروه تعرفه دیده شده است.",
  )

  if (
    group.column === "nissan" &&
    rules.maxRecommendedKm > 0 &&
    distance.chargeableKm > rules.maxRecommendedKm
  ) {
    warnings.push({
      level: "warning",
      message: `این مسیر از محدوده معمول یدک‌کش (${rules.maxRecommendedKm} کیلومتر) بیرون است. برای مسیرهای طولانی، کفی خودروبر ایمن‌تر و معمولاً مقرون‌به‌صرفه‌تر است.`,
    })
  }

  return {
    layers: stack.layers,
    formulaParts,
    numberParts,
    explanation,
    warnings,

    transportTotal,
    addOnTotal,
    total: Math.max(0, Math.round(stack.total)),

    baseFee: entryFee,
    distance,
    vehicleSurcharge: 0,
    vehicleLabel: `${vehicle.brand} ${vehicle.model}`,
    conditionSurcharge: condition.amount,
    conditionLabel: condition.label,
    modifierAmount,
    modifierPercent,
    modifiers,
    operationalTotal,
    discountAmount,
    selectedAddOns: selectedAddOns.map((addOn) => ({
      id: addOn.id,
      title: addOn.title,
      amount: addOn.amount,
    })),

    variableAmount,
    minChargeApplied,
    maxChargeApplied,

    quote: null,
    tariffGroup: group,
    vehicleModel: { id: vehicle.id, brand: vehicle.brand, model: vehicle.model },
    vehicleMatch: resolution.match,
    billedDistanceKm: distance.chargeableKm,
  }
}

/* ════════════════════════════════════════════════════════════
   بازرسی سلامت پیکربندی
   ════════════════════════════════════════════════════════════ */

/**
 * بازرسی منطقی پیکربندی یدک‌کش.
 *
 * فهرست متن‌های فارسی برمی‌گرداند. آرایه خالی یعنی هیچ ایرادی پیدا نشد.
 * همین تابع در پنل مدیریت، در `scripts/pricing-validate.mts` و در آزمون‌ها اجرا می‌شود.
 */
export function checkYadakKesh(rules: YadakKeshRules | undefined): string[] {
  const issues: string[] = []
  if (!rules) return ["پیکربندی یدک‌کش وجود ندارد."]
  if (!rules.enabled) return issues

  const groups = rules.groups ?? []
  const vehicles = rules.vehicles ?? []
  const conditions = rules.specialConditions ?? []

  /* ── ۱) پنج گروه باید سر جایشان باشند ── */

  for (const id of [1, 2, 3, 4, 5] as YadakTariffGroupId[]) {
    if (!groups.some((group) => group.id === id)) {
      issues.push(
        `گروه ${id} نرخ‌نامه حذف شده است. هر پنج گروه باید جداگانه باقی بمانند.`,
      )
    }
  }

  /* ── ۲) هر گروه فرمولی باید ورودی و کیلومتری مثبت داشته باشد ── */

  for (const group of groups) {
    if (group.pricingMode === "quote") {
      if (safeNumber(group.entryFee) !== 0 || safeNumber(group.perKm) !== 0) {
        issues.push(
          `${group.label} توافقی است ولی عدد گرفته. گروه توافقی باید ورودی و کیلومتری صفر داشته باشد.`,
        )
      }
      continue
    }
    if (!group.enabled) {
      issues.push(
        `${group.label} خاموش شده است؛ خودروهای این گروه به استعلام خواهند رفت.`,
      )
    }
    if (safeNumber(group.entryFee) <= 0) {
      issues.push(`ورودی ${group.label} صفر یا منفی است.`)
    }
    if (safeNumber(group.perKm) <= 0) {
      issues.push(`نرخ کیلومتری ${group.label} صفر یا منفی است.`)
    }
  }

  /* ── ۳) ترتیب صعودی گروه‌های ۱ تا ۴ ── */

  const ordered = groups
    .filter((group) => group.pricingMode === "formula")
    .slice()
    .sort((a, b) => a.id - b.id)
  for (let i = 1; i < ordered.length; i += 1) {
    if (safeNumber(ordered[i].entryFee) < safeNumber(ordered[i - 1].entryFee)) {
      issues.push(
        `ورودی ${ordered[i].label} از ${ordered[i - 1].label} کمتر است؛ ترتیب نرخ‌نامه به هم خورده.`,
      )
    }
    if (safeNumber(ordered[i].perKm) < safeNumber(ordered[i - 1].perKm)) {
      issues.push(`نرخ کیلومتری ${ordered[i].label} از ${ordered[i - 1].label} کمتر است.`)
    }
  }

  /* ── ۴) انحراف از مقدار منبع — هشدار، نه خطا ── */

  for (const group of groups) {
    const source = YADAK_TARIFF_GROUPS.find((row) => row.id === group.id)
    if (!source) continue
    if (source.entryFee !== safeNumber(group.entryFee)) {
      issues.push(
        `ورودی ${group.label}: مقدار منبع ${groupNumber(source.entryFee)} است ولی مقدار فعلی ${groupNumber(group.entryFee)} — این یک بازنویسی مالک است و باید دلیلش ثبت باشد.`,
      )
    }
    if (source.perKm !== safeNumber(group.perKm)) {
      issues.push(
        `کیلومتری ${group.label}: مقدار منبع ${groupNumber(source.perKm)} است ولی مقدار فعلی ${groupNumber(group.perKm)} — بازنویسی مالک.`,
      )
    }
  }

  /* ── ۵) کاتالوگ خودرو ── */

  if (vehicles.length === 0) {
    issues.push(
      "کاتالوگ خودرو خالی است؛ هیچ مدلی قابل تشخیص نیست و همه سفارش‌ها به استعلام می‌روند.",
    )
  }

  const seenIds = new Set<string>()
  const seenKeys = new Map<string, string>()
  for (const vehicle of vehicles) {
    if (seenIds.has(vehicle.id)) {
      issues.push(`شناسه خودروی تکراری: «${vehicle.id}»`)
    }
    seenIds.add(vehicle.id)

    if (
      vehicle.tariffGroup != null &&
      !groups.some((group) => group.id === vehicle.tariffGroup)
    ) {
      issues.push(
        `خودروی «${vehicle.model}» به گروه ${vehicle.tariffGroup} اشاره دارد که در پیکربندی نیست.`,
      )
    }
    if (vehicle.tariffGroup == null && !vehicle.needsReview) {
      issues.push(
        `خودروی «${vehicle.model}» گروه ندارد ولی برای بررسی علامت‌گذاری نشده است.`,
      )
    }
    if (vehicle.enabled && !vehicle.source.trim()) {
      issues.push(`خودروی «${vehicle.model}» منبع (provenance) ندارد.`)
    }

    for (const alias of [vehicle.model, ...vehicle.aliases]) {
      const key = alias.trim().toLowerCase()
      if (!key) continue
      const owner = seenKeys.get(key)
      if (owner && owner !== vehicle.id) {
        issues.push(
          `نام «${alias}» هم‌زمان به «${owner}» و «${vehicle.id}» نسبت داده شده است.`,
        )
      }
      seenKeys.set(key, vehicle.id)
    }
  }

  /* ── ۶) شرایط ویژه ── */

  const totalPercent = conditions
    .filter((row) => row.enabled && row.mode === "percent")
    .reduce((sum, row) => sum + Math.max(0, safeNumber(row.percent)), 0)
  const cap = Math.max(0, safeNumber(rules.maxCombinedModifierPercent))
  if (cap <= 0 && totalPercent > 0) {
    issues.push(
      `سقف جمع درصدهای شرایط خاص صفر است؛ بدون سقف، جمع همه شرایط می‌تواند تا ${totalPercent}٪ بالا برود.`,
    )
  }
  if (cap > 0 && cap > totalPercent && totalPercent > 0) {
    // سقف بالاتر از جمع ممکن — بی‌ضرر ولی بی‌اثر؛ فقط اطلاع‌رسانی لازم نیست
  }
  for (const row of conditions) {
    const source = YADAK_SPECIAL_CONDITIONS_LOOKUP.get(row.id)
    if (source && row.mode === "percent" && source.percent !== safeNumber(row.percent)) {
      issues.push(
        `شرایط «${row.label}»: مقدار منبع ${source.percent}٪ است ولی مقدار فعلی ${row.percent}٪ — بازنویسی مالک.`,
      )
    }
    if (row.id === "cargo" && row.mode !== "quote") {
      issues.push(
        "ردیف «بار و اضافه وزن» در نرخ‌نامه توافقی است و نباید به درصد ثابت تبدیل شود.",
      )
    }
  }

  /* ── ۷) محافظان ضد دوباره‌شماری ── */

  const liveVehicleSurcharge = (rules.vehicleSurcharges ?? []).find(
    (row) => row.enabled && Math.max(0, safeNumber(row.amount)) > 0,
  )
  if (liveVehicleSurcharge) {
    issues.push(
      `اضافه‌بهای نوع خودر�� «${liveVehicleSurcharge.label}» روشن است. این لایه بازنشسته است؛ تفاوت خودروها قبلاً در گروه‌بندی دیده شده و روشن کردنش یعنی دو بار پول گرفتن.`,
    )
  }
  if (Math.max(0, safeNumber(rules.maxVehicleSurcharge)) > 0) {
    issues.push(
      "سقف اضافه‌بهای نوع خودرو باید صفر بماند؛ این لایه در مدل پنج‌گروهی حذف شده است.",
    )
  }

  const cheapestEntry = ordered.length > 0 ? safeNumber(ordered[0].entryFee) : 0
  if (safeNumber(rules.minTransportCharge) > 0 && cheapestEntry > 0) {
    issues.push(
      `حداقل هزینه حمل (${groupNumber(rules.minTransportCharge)}) روشن است. چون ورودی گروه خودش کف قیمت است، این یعنی خطر دوباره‌شماری «حداقل + ورودی».`,
    )
  }
  if (safeNumber(rules.includedKm) > 0) {
    issues.push("کیلومتر رایگان (includedKm) در نرخ‌نامه وجود ندارد و باید صفر بماند.")
  }
  if ((rules.distanceBands ?? []).some((band) => band.enabled)) {
    issues.push(
      "پله‌بندی مسافت روشن است و نرخ کیلومتری گروه را کنار می‌زند. در مدل نرخ‌نامه باید خاموش بماند.",
    )
  }
  if (rules.vatApplies) {
    issues.push("مالیات برای یدک‌کش روشن است؛ نرخ‌نامه ردیف مالیات ندارد.")
  }
  if (rules.useCityTariff) {
    issues.push("تعرفه شهری برای یدک‌کش روشن است و با نرخ کیلومتری گروه تداخل دارد.")
  }

  /* ── ۸) افزودنی‌ها ── */

  const addOnIds = new Set<string>()
  for (const addOn of rules.addOns ?? []) {
    if (addOnIds.has(addOn.id)) {
      issues.push(`افزودنی تکراری «${addOn.id}» — خطر دو بار جمع شدن.`)
    }
    addOnIds.add(addOn.id)
    if (addOn.defaultSelected && addOn.id === "expert-inspection") {
      issues.push("کارشناسی خودرو باید پیش‌فرض خاموش باشد؛ این سرویس اختیاری است.")
    }
  }

  /* ── ۹) بازه قیمت ── */

  if (safeNumber(rules.rangeSpreadPercent) > safeNumber(rules.maxRangeSpreadPercent)) {
    issues.push("پهنای بازه از سقف مجاز خودش بیشتر است.")
  }
  if (safeNumber(rules.rangeSpreadPercent) > 5) {
    issues.push(
      `پهنای بازه ${rules.rangeSpreadPercent}٪ است. گروه تعرفه و مسافت قطعی‌اند؛ بازه پهن برای مشتری گمراه‌کننده است.`,
    )
  }

  /* ── ۱۰) سند منبع ── */

  const doc = rules.document
  if (!doc) {
    issues.push("مشخصات سند نرخ‌نامه (provenance) ثبت نشده است.")
  } else if (doc.verificationStatus !== "confirmed") {
    issues.push(
      `سال نرخ‌نامه قطعی نیست: متن چاپ‌شده «${doc.documentYear}» و نام فایل «${doc.filenameYear}». ${doc.verificationNote}`,
    )
  }

  return issues
}

/**
 * جست‌وجوی سریع مقدار منبع شرایط ویژه.
 *
 * عمداً از خود `YADAK_SPECIAL_CONDITIONS` ساخته می‌شود و هیچ درصدی اینجا دوباره
 * تایپ نشده است؛ وگرنه دو منبع حقیقت پیدا می‌کردیم.
 */
const YADAK_SPECIAL_CONDITIONS_LOOKUP = new Map<string, { percent: Percent }>(
  YADAK_SPECIAL_CONDITIONS.map((condition) => [
    condition.id,
    { percent: condition.percent },
  ]),
)

/** آیا ستون «کفی خودروبر» در گروه‌های پیکربندی فعلی ثبت شده است؟ */
function hasFlatbedColumn(rules: YadakKeshRules): boolean {
  return (rules.groups ?? []).some(
    (group) => group.pricingMode === "formula" && group.flatbed != null,
  )
}

/** این سرویس از کدام ستون نرخ‌نامه قیمت می‌گیرد؟ */
export function tariffColumnFor(
  serviceId: string | null | undefined,
  rules: YadakKeshRules | undefined,
): YadakTariffColumn {
  if (!rules || !serviceId) return "nissan"
  return (rules.flatbedServiceIds ?? []).includes(serviceId) ? "flatbed" : "nissan"
}

/**
 * آیا این سرویس باید با موتور گروه‌بندی نرخ‌نامه محاسبه شود؟
 *
 *   • یدک‌کش: همیشه (ستون «نیسان جرثقیل»).
 *   • کفی و «همراه با کارشناس»: فقط سفرهای داخل استان تهران و البرز
 *     (ستون «کفی خودروبر»). نرخ‌نامه فقط برای تهران و البرز است، پس سفر
 *     بین‌شهری کفی همچنان از جدول تعرفه شهرها و موتور عمومی قیمت می‌گیرد.
 *     تا وقتی مبدأ و مقصد معلوم نیست (tripScope خالی)، سفر محلی فرض می‌شود.
 */
export function usesYadakEngine(
  serviceId: string,
  rules: YadakKeshRules | undefined,
  tripScope?: TripScope | null,
): boolean {
  if (!rules || !rules.enabled) return false
  if (serviceId === rules.serviceId) return true
  if (!(rules.flatbedServiceIds ?? []).includes(serviceId)) return false
  if (tripScope === "intercity") return false
  return hasFlatbedColumn(rules)
}
