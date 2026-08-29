/**
 * pricing/yadak.ts — موتور قیمت اختصاصی «یدک‌کش»
 * ═══════════════════════════════════════════════════════════════════════════
 * تنها مسئولیت: محاسبه هزینه یدک‌کش به شکل «جمع‌شدنی» (additive) و قابل توضیح.
 *
 * چرا یدک‌کش موتور جدا دارد؟
 *   موتور عمومی (calculator.ts) قیمت را با زنجیره‌ای از ضرایب می‌ساخت:
 *       پایه × ضریب سرویس × ضریب خودرو × ضریب وضعیت × ضریب زمان × شب × تعطیل × ترافیک
 *   این الگو برای «کفی» قابل قبول است (چون قیمت پایه کفی بزرگ و مسیرمحور است)،
 *   ولی برای یدک‌کش سه مشکل جدی می‌ساخت:
 *     ۱) ضریب خودرو کل مبلغ (شامل مسیر) را بزرگ می‌کرد؛ لوکس تا میلیون‌ها تومان اضافه می‌شد.
 *     ۲) ضرایب شب/تعطیل/ترافیک در هم ضرب می‌شدند و انفجار قیمت می‌ساختند.
 *     ۳) برگه تعرفه اتحادیه برای یدک‌کش (ستون «نیسان جرثقیل») ساختار
 *        «ورودی + کیلومتری + درصد شرایط ویژه» دارد، نه ساختار ضریبی.
 *
 * مدل جدید — دقیقاً همان ساختار برگه تعرفه:
 *
 *   هزینه پایه یدک‌کش      (ورودی)
 * + هزینه مسیر             (کیلومتر × نرخ، پس از کیلومترهای گنجانده‌شده)
 * + هزینه شرایط خاص        (درصد جمع‌شدنی روی «پایه + مسیر»، با سقف)
 * + هزینه نوع خودرو        (مبلغ ثابت و سقف‌دار — هرگز ضریب)
 * + هزینه وضعیت خودرو      (مبلغ ثابت و سقف‌دار)
 * + خدمات عملیاتی          (پارکینگ، انتظار مازاد، توقف اضافه)
 * − تخفیف رزرو             (مبلغ سقف‌دار)
 *   ─────────────────────── کف/سقف هزینه حمل
 * + افزودنی‌های اختیاری     (کارشناسی خودرو — بعد از کف، پس کف آن را بزرگ نمی‌کند)
 *   ═══════════════════════ مبلغ نهایی
 *
 * ⚠️ هیچ عددی در این فایل ثابت نیست. همه از پیکربندی (پنل مدیریت ← یدک‌کش) می‌آید.
 */

import { formatMoney } from "./format"
import type {
  ConditionId,
  EstimateRequest,
  EstimateWarning,
  Money,
  Percent,
  PriceLayer,
  VehicleTypeId,
  YadakDistanceBand,
  YadakKeshRules,
  YadakModifier,
  YadakModifierId,
  YadakSurcharge,
} from "./types"

/* ═══════════════════════════════════════════════════════════════════
   خروجی محاسبه
   ═══════════════════════════════════════════════════════════════════ */

export type YadakDistanceDetail = {
  chargeableKm: number
  includedKm: number
  amount: Money
  breakdownText: string
  effectivePerKm: Money
}

export type YadakModifierHit = {
  id: YadakModifierId
  label: string
  percent: Percent
  amount: Money
  source: string
}

export type YadakEstimate = {
  /** لایه‌های صورت‌حساب به ترتیب اعمال */
  layers: PriceLayer[]
  /** برچسب‌های فرمول قابل نمایش به مشتری */
  formulaParts: string[]
  /** همان فرمول با اعداد واقعی */
  numberParts: string[]
  explanation: string[]
  warnings: EstimateWarning[]

  /** جمع بخش حمل — پس از کف و سقف، پیش از افزودنی‌ها */
  transportTotal: Money
  /** جمع افزودنی‌های اختیاری انتخاب‌شده */
  addOnTotal: Money
  /** مبلغ نهایی پیش از گرد کردن */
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

  /** جمعی که واقعاً عدم‌قطعیت دارد — مبنای پهنای بازه */
  variableAmount: Money
  minChargeApplied: boolean
  maxChargeApplied: boolean
}

/* ═══════════════════════════════════════════════════════════════════
   کمک‌کننده‌ها
   ═══════════════════════════════════════════════════════════════════ */

const money = (value: Money, currency: string) => formatMoney(value, currency)

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

/** جست‌وجوی یک اضافه‌بهای جمع‌شدنی در جدول، با احترام به سقف */
export function lookupYadakSurcharge(
  table: YadakSurcharge[],
  id: string | null | undefined,
  cap: Money,
): { amount: Money; label: string; entry?: YadakSurcharge; capped: boolean } {
  if (!id) return { amount: 0, label: "—", capped: false }
  const entry = table.find((row) => row.id === id)
  if (!entry) return { amount: 0, label: `«${id}» تعریف نشده`, capped: false }
  if (!entry.enabled) return { amount: 0, label: `${entry.label} (غیرفعال)`, entry, capped: false }

  const raw = Math.max(0, safeNumber(entry.amount))
  const limit = cap > 0 ? cap : Number.POSITIVE_INFINITY
  const amount = Math.min(raw, limit)
  return { amount, label: entry.label, entry, capped: amount < raw }
}

/**
 * هزینه مسیر یدک‌کش.
 *
 * دو حالت پشتیبانی می‌شود:
 *   ۱) نرخ یکنواخت (پیش‌فرض و مطابق برگه تعرفه): کیلومترهای مشمول × perKm
 *   ۲) پله‌ای: اگر مدیر پله تعریف کرده باشد، پله‌ای محاسبه می‌شود
 *
 * در هر دو حالت تابع «پیوسته» است: با یک کیلومتر بیشتر، قیمت فقط به اندازه
 * نرخ همان پله بالا می‌رود. هیچ پرش ناگهانی وجود ندارد.
 */
export function calculateYadakDistance(rules: YadakKeshRules, distanceKm: number): YadakDistanceDetail {
  const km = Math.max(0, safeNumber(distanceKm))
  const includedKm = Math.max(0, safeNumber(rules.includedKm))
  const chargeableKm = Math.max(0, km - includedKm)

  if (chargeableKm === 0) {
    return {
      chargeableKm: 0,
      includedKm: Math.min(includedKm, km),
      amount: 0,
      breakdownText:
        includedKm > 0 && km > 0
          ? `${round1(km)} کیلومتر — داخل ${round1(includedKm)} کیلومتر گنجانده‌شده در هزینه پایه`
          : "بدون جابه‌جایی",
      effectivePerKm: 0,
    }
  }

  const bands = rules.distanceBands.filter((band) => band.enabled).sort((a, b) => a.fromKm - b.fromKm)

  if (bands.length === 0) {
    const perKm = Math.max(0, safeNumber(rules.perKm))
    const amount = Math.round(chargeableKm * perKm)
    return {
      chargeableKm,
      includedKm: Math.min(includedKm, km),
      amount,
      breakdownText: `${round1(chargeableKm)} کیلومتر × ${groupNumber(perKm)}`,
      effectivePerKm: perKm,
    }
  }

  // حالت پله‌ای — هر کیلومتر با نرخ پله خودش، مثل قبض برق
  let remaining = chargeableKm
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
    chargeableKm,
    includedKm: Math.min(includedKm, km),
    amount,
    breakdownText: parts.join(" + "),
    effectivePerKm: chargeableKm > 0 ? Math.round(amount / chargeableKm) : 0,
  }
}

function groupNumber(value: unknown): string {
  return Math.round(safeNumber(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}

/** آیا این لحظه در بازه شبانه مخصوص یدک‌کش است؟ (برگه تعرفه: ۱۲ شب تا ۶ صبح) */
export function isYadakNight(rules: YadakKeshRules, date: Date = new Date()): boolean {
  const hour = date.getHours()
  const from = Math.max(0, Math.min(23, Math.round(safeNumber(rules.nightFromHour))))
  const to = Math.max(0, Math.min(23, Math.round(safeNumber(rules.nightToHour))))
  if (from === to) return false
  return from > to ? hour >= from || hour < to : hour >= from && hour < to
}

/** کدام شرایط خاص در این سفارش فعال است؟ */
function requestedModifiers(request: EstimateRequest): Record<YadakModifierId, boolean> {
  return {
    night: request.night === true,
    traffic: request.heavyTraffic === true,
    weather: request.badWeather === true,
    mountain: request.mountainRoad === true,
    holiday: request.holiday === true,
  }
}

/** افزودنی‌های انتخاب‌شده — با احترام به enabled و پیش‌فرض */
export function resolveYadakAddOns(
  rules: YadakKeshRules,
  selected: string[] | null | undefined,
): Array<{ id: string; title: string; amount: Money; description: string }> {
  const wanted = selected == null ? null : new Set(selected)
  return rules.addOns
    .filter((addOn) => addOn.enabled)
    .filter((addOn) => (wanted ? wanted.has(addOn.id) : addOn.defaultSelected))
    .map((addOn) => ({
      id: addOn.id,
      title: addOn.title,
      amount: Math.max(0, Math.round(safeNumber(addOn.amount))),
      description: addOn.description,
    }))
    .filter((addOn) => addOn.amount > 0)
}

/** پایین‌ترین قیمت ممکن یدک‌کش — برای نمایش «از … تومان» در صفحات سئو */
export function yadakStartingPrice(rules: YadakKeshRules): Money {
  if (!rules.enabled) return 0
  return Math.max(Math.max(0, safeNumber(rules.baseFee)), Math.max(0, safeNumber(rules.minTransportCharge)))
}

/* ═══════════════════════════════════════════════════════════════════
   سازنده لایه‌ها
   ═══════════════════════════════════════════════════════════════════ */

class YadakStack {
  readonly layers: PriceLayer[] = []
  total = 0

  add(layer: Omit<PriceLayer, "factor" | "runningTotal">): void {
    if (!Number.isFinite(layer.amount) || layer.amount === 0) return
    const amount = Math.round(layer.amount)
    this.total += amount
    this.layers.push({ ...layer, amount, factor: 1, runningTotal: Math.round(this.total) })
  }

  setTo(layer: Omit<PriceLayer, "factor" | "runningTotal" | "amount">, newTotal: Money): boolean {
    const delta = Math.round(newTotal - this.total)
    if (delta === 0) return false
    this.total = Math.round(newTotal)
    this.layers.push({ ...layer, amount: delta, factor: 1, runningTotal: Math.round(this.total) })
    return true
  }
}

/* ═══════════════════════════════════════════════════════════════════
   محاسبه اصلی
   ═══════════════════════════════════════════════════════════════════ */

/**
 * محاسبه کامل هزینه یدک‌کش.
 *
 * @param rules     قواعد یدک‌کش از پیکربندی (پنل مدیریت ← یدک‌کش)
 * @param request   مشخصات سفارش (مسافت واقعی مسیر از موتور مسیریابی می‌آید)
 * @param currency  واحد پول نمایشی
 * @param globalAdjustmentPercent  اهرم تعدیل کلی شرکت — فقط روی بخش حمل
 */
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

  const distanceKm = Math.max(0, safeNumber(request.distanceKm))

  /* ─── ۱) هزینه پایه (ورودی برگه تعرفه) ──────────────────── */

  const baseFee = Math.max(0, Math.round(safeNumber(rules.baseFee)))
  stack.add({
    id: "yadak-base",
    label: "هزینه پایه یدک‌کش",
    kind: "base",
    amount: baseFee,
    explain:
      "ورودی اعزام یدک‌کش طبق برگه تعرفه: رسیدن خودروبر به محل، مهار خودرو و آماده‌سازی برای حرکت." +
      (rules.includedKm > 0 ? ` ${round1(rules.includedKm)} کیلومتر اول در همین مبلغ گنجانده شده است.` : ""),
    sourceValue: `${fmt(baseFee)} — ${rules.tariffSource}`,
    editableField: "یدک‌کش ← هزینه پایه (ورودی)",
  })
  formulaParts.push("هزینه پایه یدک‌کش")
  numberParts.push(fmt(baseFee))
  explanation.push(`هزینه پایه یدک‌کش: ${fmt(baseFee)} — ورودی برگه تعرفه.`)

  /* ─── ۲) هزینه مسیر ─────────────────────────────────────── */

  const distance = calculateYadakDistance(rules, distanceKm)
  if (distance.amount > 0) {
    stack.add({
      id: "yadak-distance",
      label: "هزینه مسیر",
      kind: "distance",
      amount: distance.amount,
      explain:
        `مسافت واقعی جاده‌ای از موتور مسیریابی گرفته شد (${round1(distanceKm)} کیلومتر)` +
        (distance.includedKm > 0 ? ` و ${round1(distance.includedKm)} کیلومتر گنجانده‌شده کم شد` : "") +
        `. نرخ کیلومتری طبق برگه تعرفه اعمال شد.`,
      sourceValue: distance.breakdownText,
      editableField: "یدک‌کش ← نرخ هر کیلومتر",
    })
    formulaParts.push("هزینه مسیر")
    numberParts.push(fmt(distance.amount))
    explanation.push(`هزینه مسیر: ${fmt(distance.amount)} — ${distance.breakdownText}.`)
  } else if (distanceKm > 0) {
    explanation.push(`هزینه مسیر: ${distance.breakdownText}.`)
  }

  /** مبنای درصدهای «شرایط خاص» — فقط تعرفه حمل، نه اضافه‌بهای خودرو و نه افزودنی‌ها */
  const tariffSubtotal = baseFee + distance.amount

  /* ─── ۳) شرایط خاص — جمع‌شدنی، نه ضرب‌شدنی ──────────────── */

  const asked = requestedModifiers(request)
  const rawPercent = rules.modifiers
    .filter((modifier) => modifier.applies && asked[modifier.id] === true)
    .reduce((sum, modifier) => sum + Math.max(0, safeNumber(modifier.percent)), 0)

  const cap = Math.max(0, safeNumber(rules.maxCombinedModifierPercent))
  const modifierPercent = cap > 0 ? Math.min(rawPercent, cap) : rawPercent
  const modifierAmount = Math.round((tariffSubtotal * modifierPercent) / 100)

  const activeModifiers: YadakModifierHit[] = rules.modifiers
    .filter((modifier) => modifier.applies && asked[modifier.id] === true)
    .map((modifier) => ({
      id: modifier.id,
      label: modifier.label,
      percent: Math.max(0, safeNumber(modifier.percent)),
      amount: Math.round((tariffSubtotal * Math.max(0, safeNumber(modifier.percent))) / 100),
      source: modifier.source,
    }))

  // شرایطی که مشتری اعلام کرده ولی برای یدک‌کش عمداً خاموش است — شفاف اعلام می‌شود
  for (const modifier of rules.modifiers) {
    if (!modifier.applies && asked[modifier.id] === true) {
      explanation.push(`${modifier.label}: برای یدک‌کش اعمال نشد — ${modifier.help}`)
    }
  }

  if (modifierAmount > 0) {
    const labels = activeModifiers.map((modifier) => `${modifier.label} ${modifier.percent}٪`).join(" + ")
    stack.add({
      id: "yadak-conditions",
      label: "هزینه شرایط خاص",
      kind: "addon",
      amount: modifierAmount,
      explain:
        `${labels} — درصدها با هم جمع می‌شوند و در هم ضرب نمی‌شوند. ` +
        `مبنا فقط هزینه پایه و مسیر است (${fmt(tariffSubtotal)})` +
        (cap > 0 && rawPercent > cap ? `. جمع درصدها از سقف ${cap}٪ عبور کرد و به همان سقف محدود شد.` : "."),
      sourceValue: `${fmt(tariffSubtotal)} × ${modifierPercent}٪`,
      editableField: "یدک‌کش ← شرایط خاص",
    })
    formulaParts.push("هزینه شرایط خاص")
    numberParts.push(fmt(modifierAmount))
    explanation.push(`هزینه شرایط خاص: ${fmt(modifierAmount)} — ${labels}.`)

    if (cap > 0 && rawPercent > cap) {
      warnings.push({
        level: "info",
        message: `جمع درصد شرایط خاص ${rawPercent}٪ بود و به سقف ${cap}٪ محدود شد تا قیمت منفجر نشود.`,
      })
    }
  }

  /* ─── ۴) اضافه‌بهای نوع خودرو — مبلغ ثابت و سقف‌دار ─────── */

  const vehicleCap = Math.max(0, safeNumber(rules.maxVehicleSurcharge))
  const vehicle = lookupYadakSurcharge(
    rules.vehicleSurcharges,
    (request.vehicle ?? null) as VehicleTypeId | null,
    vehicleCap,
  )

  if (vehicle.amount > 0) {
    stack.add({
      id: "yadak-vehicle",
      label: `هزینه نوع خودرو (${vehicle.label})`,
      kind: "addon",
      amount: vehicle.amount,
      explain:
        (vehicle.entry?.help ?? "اضافه‌بهای عملیاتی این کلاس خودرو.") +
        ` این مبلغ ثابت است و در کل فاکتور ضرب نمی‌شود؛ سقف آن ${fmt(vehicleCap)} است.`,
      sourceValue: `${fmt(vehicle.amount)} (سقف ${fmt(vehicleCap)})`,
      editableField: `یدک‌کش ← اضافه‌بهای نوع خودرو ← ${vehicle.label}`,
    })
    formulaParts.push("هزینه نوع خودرو")
    numberParts.push(fmt(vehicle.amount))
    explanation.push(`هزینه نوع خودرو (${vehicle.label}): ${fmt(vehicle.amount)} — مبلغ ثابت، نه ضریب.`)
  }
  if (vehicle.capped) {
    warnings.push({
      level: "info",
      message: `اضافه‌بهای «${vehicle.label}» به سقف ${fmt(vehicleCap)} محدود شد.`,
    })
  }

  /* ─── ۵) اضافه‌بهای وضعیت خودرو ─────────────────────────── */

  const conditionCap = Math.max(0, safeNumber(rules.maxConditionSurcharge))
  const condition = lookupYadakSurcharge(
    rules.conditionSurcharges,
    (request.condition ?? null) as ConditionId | null,
    conditionCap,
  )

  if (condition.amount > 0) {
    stack.add({
      id: "yadak-condition",
      label: `هزینه وضعیت خودرو (${condition.label})`,
      kind: "addon",
      amount: condition.amount,
      explain:
        (condition.entry?.help ?? "اضافه‌بهای سختی بارگیری در این وضعیت.") +
        ` مبلغ ثابت با سقف ${fmt(conditionCap)}.`,
      sourceValue: `${fmt(condition.amount)} (سقف ${fmt(conditionCap)})`,
      editableField: `یدک‌کش ← اضافه‌بهای وضعیت خودرو ← ${condition.label}`,
    })
    formulaParts.push("هزینه وضعیت خودرو")
    numberParts.push(fmt(condition.amount))
    explanation.push(`هزینه وضعیت خودرو (${condition.label}): ${fmt(condition.amount)}.`)
  }

  /* ─── ۶) خدمات عملیاتی — فقط وقتی واقعاً لازم باشند ────── */

  let operationalTotal = 0

  const parkingFee = Math.max(0, Math.round(safeNumber(rules.parkingFee)))
  if (rules.parkingApplies && request.parking === true && parkingFee > 0) {
    stack.add({
      id: "yadak-parking",
      label: "خروج از پارکینگ",
      kind: "addon",
      amount: parkingFee,
      explain: "خودرو در پارکینگ زیرزمینی یا رامپ شیب‌دار است؛ خارج کردن آن زمان و تجهیزات بیشتری می‌خواهد.",
      sourceValue: fmt(parkingFee),
      editableField: "یدک‌کش ← هزینه خروج از پارکینگ",
    })
    operationalTotal += parkingFee
    formulaParts.push("خروج از پارکینگ")
    numberParts.push(fmt(parkingFee))
  }

  const waitingMinutes = Math.max(0, safeNumber(request.waitingMinutes))
  const freeWaiting = Math.max(0, safeNumber(rules.freeWaitingMinutes))
  const billableWaiting = Math.max(0, waitingMinutes - freeWaiting)
  const waitingPerMinute = Math.max(0, safeNumber(rules.waitingPerMinute))
  if (billableWaiting > 0 && waitingPerMinute > 0) {
    const amount = Math.round(billableWaiting * waitingPerMinute)
    stack.add({
      id: "yadak-waiting",
      label: "انتظار در محل",
      kind: "addon",
      amount,
      explain: `${waitingMinutes} دقیقه انتظار اعلام شد؛ ${freeWaiting} دقیقه اول رایگان است و ${billableWaiting} دقیقه محاسبه شد.`,
      sourceValue: `${billableWaiting} دقیقه × ${fmt(waitingPerMinute)}`,
      editableField: "یدک‌کش ← نرخ هر دقیقه انتظار",
    })
    operationalTotal += amount
    formulaParts.push("انتظار در محل")
    numberParts.push(fmt(amount))
  }

  const extraStops = Math.max(0, Math.round(safeNumber(request.extraStops)))
  const extraStopFee = Math.max(0, Math.round(safeNumber(rules.extraStopFee)))
  if (extraStops > 0 && extraStopFee > 0) {
    const amount = extraStops * extraStopFee
    stack.add({
      id: "yadak-extra-stops",
      label: "توقف‌های اضافه",
      kind: "addon",
      amount,
      explain: `${extraStops} توقف اضافه در مسیر درخواست شده است.`,
      sourceValue: `${extraStops} × ${fmt(extraStopFee)}`,
      editableField: "یدک‌کش ← هزینه هر توقف اضافه",
    })
    operationalTotal += amount
    formulaParts.push("توقف اضافه")
    numberParts.push(fmt(amount))
  }

  /* ─── ۷) تعدیل کلی شرکت — فقط روی بخش حمل ──────────────── */

  const adjustPercent = safeNumber(globalAdjustmentPercent)
  if (adjustPercent !== 0) {
    const amount = Math.round((stack.total * adjustPercent) / 100)
    stack.add({
      id: "yadak-global-adjustment",
      label: "تعدیل کلی شرکت",
      kind: "addon",
      amount,
      explain: `مدیریت یک تعدیل ${adjustPercent > 0 ? "افزایشی" : "کاهشی"} ${Math.abs(adjustPercent)}٪ روی هزینه حمل فعال کرده است.`,
      sourceValue: `${adjustPercent}٪`,
      editableField: "تنظیمات عمومی ← درصد تعدیل کلی",
    })
    formulaParts.push("تعدیل کلی")
    numberParts.push(fmt(amount))
  }

  /* ─── ۸) تخفیف رزرو زمان‌بندی‌شده ───────────────────────── */

  let discountAmount = 0
  const discountPercent = Math.max(0, safeNumber(rules.scheduledDiscountPercent))
  if (request.timing === "scheduled" && discountPercent > 0) {
    const raw = Math.round((stack.total * discountPercent) / 100)
    const limit = Math.max(0, safeNumber(rules.maxScheduledDiscount))
    discountAmount = limit > 0 ? Math.min(raw, limit) : raw
    if (discountAmount > 0) {
      stack.add({
        id: "yadak-scheduled-discount",
        label: "تخفیف رزرو زمان‌بندی‌شده",
        kind: "discount",
        amount: -discountAmount,
        explain:
          `رزرو برای زمان مشخص، برنامه‌ریزی ناوگان را ساده می‌کند؛ ${discountPercent}٪ تخفیف اعمال شد` +
          (limit > 0 && raw > limit ? ` (تا سقف ${fmt(limit)}).` : "."),
        sourceValue: `− ${fmt(discountAmount)}`,
        editableField: "یدک‌کش ← درصد تخفیف رزرو",
      })
      formulaParts.push("− تخفیف رزرو")
      numberParts.push(`− ${fmt(discountAmount)}`)
    }
  }

  /* ─── ۹) کف و سقف هزینه حمل — پیش از افزودنی‌ها ─────────── */

  const minCharge = Math.max(0, Math.round(safeNumber(rules.minTransportCharge)))
  let minChargeApplied = false
  if (minCharge > 0 && stack.total < minCharge) {
    minChargeApplied = stack.setTo(
      {
        id: "yadak-min-charge",
        label: "حداقل هزینه یدک‌کش",
        kind: "floor",
        explain:
          `هزینه محاسبه‌شده کمتر از حداقل اعزام بود، پس به ${fmt(minCharge)} رسانده شد. ` +
          `این کف فقط روی هزینه حمل اعمال می‌شود و افزودنی‌های اختیاری را بزرگ نمی‌کند.`,
        sourceValue: fmt(minCharge),
        editableField: "یدک‌کش ← حداقل هزینه حمل",
      },
      minCharge,
    )
    explanation.push(`حداقل هزینه یدک‌کش: مبلغ حمل به ${fmt(minCharge)} افزایش یافت.`)
  }

  const maxCharge = Math.max(0, Math.round(safeNumber(rules.maxTransportCharge)))
  let maxChargeApplied = false
  if (maxCharge > 0 && stack.total > maxCharge) {
    maxChargeApplied = stack.setTo(
      {
        id: "yadak-max-charge",
        label: "سقف هزینه یدک‌کش",
        kind: "cap",
        explain: `هزینه محاسبه‌شده از سقف تعیین‌شده بیشتر بود، پس به ${fmt(maxCharge)} کاهش یافت.`,
        sourceValue: fmt(maxCharge),
        editableField: "یدک‌کش ← سقف هزینه حمل",
      },
      maxCharge,
    )
    warnings.push({
      level: "warning",
      message: `هزینه یدک‌کش به سقف ${fmt(maxCharge)} رسید. اگر درست نیست، سقف را در بخش «یدک‌کش» تغییر دهید.`,
    })
  }

  const transportTotal = stack.total

  /* ─── ۱۰) افزودنی‌های اختیاری — بعد از کف، هر کدام یک بار ─ */

  const addOns = resolveYadakAddOns(rules, request.selectedAddOns)
  let addOnTotal = 0
  for (const addOn of addOns) {
    stack.add({
      id: `yadak-addon-${addOn.id}`,
      label: addOn.title,
      kind: "inspection",
      amount: addOn.amount,
      explain: addOn.description,
      sourceValue: fmt(addOn.amount),
      editableField: `یدک‌کش ← افزودنی‌ها ← ${addOn.title}`,
    })
    addOnTotal += addOn.amount
    formulaParts.push(addOn.title)
    numberParts.push(fmt(addOn.amount))
    explanation.push(`${addOn.title}: ${fmt(addOn.amount)} — سرویس مستقل، یک بار و بدون ضریب.`)
  }

  /* ─── ۱۱) هشدارهای عملیاتی ─────────────────────────────── */

  const maxRecommendedKm = Math.max(0, safeNumber(rules.maxRecommendedKm))
  if (maxRecommendedKm > 0 && distanceKm > maxRecommendedKm) {
    warnings.push({
      level: "warning",
      message:
        `مسافت این سفر ${Math.round(distanceKm)} کیلومتر است و از ${maxRecommendedKm} کیلومتر توصیه‌شده برای یدک‌کش بیشتر است. ` +
        `برای مسیر طولانی، «کفی خودروبر» امن‌تر و اغلب اقتصادی‌تر است.`,
    })
  }

  /* ─── ۱۲) مبنای بازه اعلامی — فقط اجزای واقعاً متغیر ───── */

  const variableAmount = Math.max(0, distance.amount + condition.amount + modifierAmount + operationalTotal)

  return {
    layers: stack.layers,
    formulaParts,
    numberParts,
    explanation,
    warnings,
    transportTotal,
    addOnTotal,
    total: stack.total,
    baseFee,
    distance,
    vehicleSurcharge: vehicle.amount,
    vehicleLabel: vehicle.label,
    conditionSurcharge: condition.amount,
    conditionLabel: condition.label,
    modifierAmount,
    modifierPercent,
    modifiers: activeModifiers,
    operationalTotal,
    discountAmount,
    selectedAddOns: addOns.map((addOn) => ({ id: addOn.id, title: addOn.title, amount: addOn.amount })),
    variableAmount,
    minChargeApplied,
    maxChargeApplied,
  }
}

/* ═══════════════════════════════════════════════════════════════════
   بررسی سلامت تنظیمات یدک‌کش — برای اعتبارسنج پنل و نگهبان سرور
   ═══════════════════════════════════════════════════════════════════ */

export function checkYadakKesh(rules: YadakKeshRules | undefined): string[] {
  const issues: string[] = []
  if (!rules) {
    issues.push("تنظیمات یدک‌کش وجود ندارد؛ موتور از مقادیر پیش‌فرض کارخانه استفاده می‌کند.")
    return issues
  }

  if (!rules.enabled) {
    issues.push("مدل اختصاصی یدک‌کش خاموش است؛ قیمت یدک‌کش با موتور ضریبی عمومی محاسبه می‌شود.")
  }
  if (rules.baseFee <= 0) issues.push("هزینه پایه یدک‌کش صفر است.")
  if (rules.perKm <= 0 && rules.distanceBands.filter((band) => band.enabled).length === 0) {
    issues.push("نرخ هر کیلومتر یدک‌کش صفر است و هیچ پله مسافتی هم فعال نیست؛ مسیر رایگان حساب می‌شود.")
  }
  if (rules.includedKm < 0) issues.push("کیلومترهای گنجانده‌شده در هزینه پایه یدک‌کش منفی است.")
  if (rules.minTransportCharge > 0 && rules.minTransportCharge < rules.baseFee) {
    issues.push("حداقل هزینه حمل یدک‌کش از هزینه پایه کمتر است؛ عملاً بی‌اثر می‌ماند.")
  }
  if (rules.maxTransportCharge > 0 && rules.maxTransportCharge < rules.minTransportCharge) {
    issues.push("سقف هزینه حمل یدک‌کش از حداقل آن کمتر است.")
  }

  if (rules.maxVehicleSurcharge <= 0) {
    issues.push("سقف اضافه‌بهای نوع خودرو در یدک‌کش صفر است؛ سقف ایمنی وجود ندارد.")
  }
  for (const row of rules.vehicleSurcharges) {
    if (row.amount < 0) issues.push(`اضافه‌بهای خودرو «${row.label}» منفی است.`)
    if (rules.maxVehicleSurcharge > 0 && row.amount > rules.maxVehicleSurcharge) {
      issues.push(
        `اضافه‌بهای خودرو «${row.label}» (${row.amount}) از سقف ${rules.maxVehicleSurcharge} بیشتر است؛ هنگام محاسبه به سقف محدود می‌شود.`,
      )
    }
    if (!row.help?.trim()) issues.push(`اضافه‌بهای خودرو «${row.label}» متن راهنما ندارد.`)
  }

  for (const row of rules.conditionSurcharges) {
    if (row.amount < 0) issues.push(`اضافه‌بهای وضعیت «${row.label}» منفی است.`)
    if (rules.maxConditionSurcharge > 0 && row.amount > rules.maxConditionSurcharge) {
      issues.push(`اضافه‌بهای وضعیت «${row.label}» از سقف تعیین‌شده بیشتر است.`)
    }
  }

  if (rules.maxCombinedModifierPercent <= 0) {
    issues.push("سقف جمع درصد شرایط خاص یدک‌کش صفر است؛ هیچ محدودیتی روی جمع درصدها وجود ندارد.")
  } else {
    /**
     * چرا جمع درصد «همه» شرایط را ایراد نمی‌گیریم؟
     * چون یک سفر واقعی معمولاً فقط یکی دو شرط را همزمان دارد
     * (مانند «شب + باران»)؛ پس جمع هر پنج شرط عددی است که
     * هرگز در فاکتور دیده نمی‌شود و هشدار دادن برای آن فقط
     * مالک را بی‌جهت می‌ترساند. سقف جمع، یک سوپاپ ایمنی است،
     * نه یک خطای پیکربندی.
     *
     * ایراد واقعی وقتی است که یک شرط تنها، خودش از سقف عبور
     * کند؛ آن وقت حتی همین یک شرط هم بریده می‌شود و عددی که
     * مالک در جدول می‌بیند با عددی که مشتری می‌پردازد فرق دارد.
     */
    for (const modifier of rules.modifiers) {
      if (modifier.applies && modifier.percent > rules.maxCombinedModifierPercent) {
        issues.push(
          `درصد شرط «${modifier.label}» (${modifier.percent}٪) از سقف جمع درصدها (${rules.maxCombinedModifierPercent}٪) بیشتر است؛ همین یک شرط هم بریده می‌شود، پس عدد جدول گمراه‌کننده است.`,
        )
      }
    }
  }
  for (const modifier of rules.modifiers) {
    if (modifier.percent < 0) issues.push(`درصد شرط «${modifier.label}» منفی است.`)
    if (modifier.percent > 100) issues.push(`درصد شرط «${modifier.label}» بیش از ۱۰۰٪ است.`)
  }

  if (rules.nightFromHour < 0 || rules.nightFromHour > 23 || rules.nightToHour < 0 || rules.nightToHour > 23) {
    issues.push("بازه شبانه یدک‌کش باید بین ۰ تا ۲۳ باشد.")
  }

  if (rules.rangeSpreadPercent < 0) issues.push("پهنای بازه اعلامی یدک‌کش منفی است.")
  if (rules.maxRangeSpreadPercent > 0 && rules.rangeSpreadPercent > rules.maxRangeSpreadPercent) {
    issues.push(
      `پهنای بازه یدک‌کش (${rules.rangeSpreadPercent}٪) از سقف پهنای بازه (${rules.maxRangeSpreadPercent}٪) بیشتر است.`,
    )
  }

  const seen = new Set<string>()
  for (const addOn of rules.addOns) {
    if (seen.has(addOn.id)) issues.push(`افزودنی «${addOn.id}» تکراری است.`)
    seen.add(addOn.id)
    if (!addOn.title.trim()) issues.push(`یک افزودنی یدک‌کش نام فارسی ندارد.`)
    if (!addOn.description.trim()) issues.push(`افزودنی «${addOn.title}» توضیح ندارد؛ مشتری دلیل مبلغ را نمی‌فهمد.`)
    if (addOn.amount < 0) issues.push(`مبلغ افزودنی «${addOn.title}» منفی است.`)
  }

  if (rules.insuranceApplies) {
    issues.push("بیمه حمل برای یدک‌کش روشن شده است؛ برگه تعرفه یدک‌کش ردیف بیمه ندارد. مطمئنید؟")
  }
  if (rules.waybillApplies) {
    issues.push("بارنامه برای یدک‌کش روشن شده است؛ بارنامه مخصوص حمل جاده‌ای کفی است. مطمئنید؟")
  }
  if (rules.useCityTariff) {
    issues.push("جدول تعرفه شهرها برای یدک‌کش روشن شده است؛ آن جدول برای حمل بین‌شهری کفی ساخته شده است. مطمئنید؟")
  }

  if (!rules.tariffSource?.trim()) issues.push("منبع تعرفه یدک‌کش ثبت نشده است.")
  if (!rules.tariffEffectiveDate?.trim()) issues.push("تاریخ اعتبار تعرفه یدک‌کش ثبت نشده است.")

  return issues
}

/** آیا این سرویس باید با موتور اختصاصی یدک‌کش قیمت بگیرد؟ */
export function usesYadakEngine(serviceId: string, rules: YadakKeshRules | undefined): boolean {
  if (!rules || !rules.enabled) return false
  return serviceId === rules.serviceId
}
