/**
 * pricing/calculator.ts — ماشین لایه‌های قیمت (فاز ۳ و ۸)
 * ═══════════════════════════════════════════════════════
 * تنها مسئولیت: چیدن لایه‌ها روی هم و رسیدن به مبلغ نهایی.
 *
 * این فایل هیچ تصمیمی نمی‌گیرد که «قیمت پایه از کجا بیاید» — آن کار engine.ts است.
 * اینجا فقط جمع و ضرب انجام می‌شود، و هر قدم ثبت می‌شود تا مدیر ببیند.
 *
 * ترتیب ثابت و قابل توضیح:
 *
 *   الف) مبالغ پایه     پایه + مسافت + ورودیه + بارگیری + پارکینگ + انتظار + توقف اضافه
 *   ب ) ضرایب        × سرویس × خودرو × وضعیت × زمان‌بندی × شب × تعطیل × ترافیک
 *   ج ) خدمات جانبی  + بیمه + بارنامه + کارمزد کارشناسی − تخفیف بسته        ← عمداً پس از ضرایب، چون شب و تعطیل
 *                                                    نباید بیمه را گران کنند
 *   د ) تعدیل‌ها      درصد تعدیل کلی شرکت + تعدیل دستی اپراتور
 *   ه‌) کف و سقف      حداقل فاکتور / سقف سرویس
 *   و ) مالیات       ارزش افزوده
 *   ز ) گرد کردن
 *
 * ✅ ایراد موتور قدیم که اینجا رفع شد: قبلاً «حداقل مبلغ» قبل از بیمه و بارنامه
 *    اعمال می‌شد و متن فرمول هم آن دو را ذکر نمی‌کرد؛ پس فرمول چاپ‌شده
 *    با جمع چاپ‌شده یکی نبود.
 */

import {
  conditionCoefficient,
  timingCoefficient,
  vehicleCoefficient,
} from "./coefficients"
import { calculateDistancePrice, estimateTravelMinutes } from "./distance"
import { calculateDocumentFees, documentFeesReplaceLegacy } from "./document-fees"
import { formatMoney, joinFormulaParts, roundMoney } from "./format"
import { calculateBundleDiscount, calculateInspection } from "./inspection"
import { calculateInsurance } from "./insurance"
import { LOCAL_SURCHARGE_MODE } from "./local-rules"
import { supportsInspection } from "./services"
import type {
  CityTariff,
  EstimateRequest,
  EstimateResult,
  EstimateWarning,
  LayerKind,
  Money,
  Multiplier,
  PriceLayer,
  PricingConfig,
  Percent,
  PricingSourceId,
  ServiceDefinition,
} from "./types"
import { calculateWaybill } from "./waybill"
import { calculateYadakKesh, usesYadakEngine } from "./yadak"

/**
 * «مبنای قیمت» — پاسخ اینکه قیمت پایه و مسافت از کدام منبع آمدند.
 * توسط engine.ts ساخته می‌شود و به اینجا داده می‌شود.
 */
export type PriceBasis = {
  source: PricingSourceId
  sourceLabel: string
  /** قیمت پایه تعیین‌شده */
  basePrice: Money
  baseExplain: string
  baseSourceValue: string
  baseEditableField: string
  /**
   * اگر true باشد، قیمت پایه خودش شامل مسافت است (جدول تعرفه)
   * و لایه مسافت صفر ثبت می‌شود تا دوبار حساب نشود.
   */
  includesDistance: boolean
  matchedCity?: CityTariff
  notes: EstimateWarning[]
}

/** سازنده لایه‌ها — جمع تجمعی را خودش نگه می‌دارد */
class LayerStack {
  readonly layers: PriceLayer[] = []
  total = 0

  /** افزودن یک مبلغ ثابت */
  add(
    id: string,
    label: string,
    kind: LayerKind,
    amount: Money,
    explain: string,
    sourceValue: string,
    editableField: string,
  ): void {
    if (amount === 0) return
    const rounded = Math.round(amount)
    this.total += rounded
    this.layers.push({
      id,
      label,
      kind,
      amount: rounded,
      factor: 1,
      runningTotal: Math.round(this.total),
      explain,
      sourceValue,
      editableField,
    })
  }

  /** اعمال یک ضریب روی جمع تا اینجا */
  multiply(
    id: string,
    label: string,
    factor: Multiplier,
    explain: string,
    sourceValue: string,
    editableField: string,
  ): void {
    if (!Number.isFinite(factor) || factor === 1) return
    const before = this.total
    const after = before * factor
    const delta = Math.round(after - before)
    this.total = Math.round(after)
    this.layers.push({
      id,
      label,
      kind: "coefficient",
      amount: delta,
      factor,
      runningTotal: Math.round(this.total),
      explain,
      sourceValue,
      editableField,
    })
  }

  /**
   * اعمال یک ضریب به‌صورت «جمع‌شدنی»: سهم ضریب روی یک مبنای ثابت حساب می‌شود
   * (مبنا × (ضریب − ۱)) نه روی جمع تا اینجا. پس ضرایب در هم ضرب نمی‌شوند.
   */
  addFactor(
    id: string,
    label: string,
    factor: Multiplier,
    base: Money,
    explain: string,
    sourceValue: string,
    editableField: string,
  ): void {
    if (!Number.isFinite(factor) || factor === 1) return
    const delta = Math.round(base * (factor - 1))
    if (delta === 0) return
    this.total = Math.round(this.total + delta)
    this.layers.push({
      id,
      label,
      kind: "coefficient",
      amount: delta,
      factor,
      runningTotal: Math.round(this.total),
      explain,
      sourceValue,
      editableField,
    })
  }

  /**
   * جذب لایه‌های یک محاسبه مستقل (مثل کارشناسی خودرو).
   * مبلغ هر لایه دست‌نخورده می‌ماند؛ فقط جمع تجمعی روی این صورت‌حساب بازمحاسبه می‌شود،
   * تا مشتری یک ردیف پیوسته ببیند نه دو فاکتور جداگانه.
   */
  absorb(foreign: PriceLayer[]): void {
    for (const layer of foreign) {
      this.total += layer.amount
      this.layers.push({ ...layer, runningTotal: Math.round(this.total) })
    }
  }

  /** جایگزینی کامل جمع (کف، سقف، گرد کردن) */
  setTo(
    id: string,
    label: string,
    kind: LayerKind,
    newTotal: Money,
    explain: string,
    sourceValue: string,
    editableField: string,
  ): void {
    const delta = Math.round(newTotal - this.total)
    if (delta === 0) return
    this.total = Math.round(newTotal)
    this.layers.push({
      id,
      label,
      kind,
      amount: delta,
      factor: 1,
      runningTotal: Math.round(this.total),
      explain,
      sourceValue,
      editableField,
    })
  }
}

/**
 * محاسبه کامل یک برآورد.
 *
 * @param config  پیکربندی فعلی (همه اعداد از اینجا می‌آیند)
 * @param service سرویس انتخاب‌شده
 * @param request مشخصات سفر
 * @param basis   منبع قیمت پایه (از engine.ts)
 */
/* ══════════════════════════════════════════════════════════════
   بازه اعلامی — نسخه اصلاح‌شده
   ──────────────────────────────────────────────────────────────────
   ایراد نسخه قبل: درصد پهنای بازه روی «کل مبلغ نهایی» ضرب می‌شد.
   یعنی هزینه پایه (که یک عدد قطعی تعرفه است)، مالیات، حداقل فاکتور
   و حتی کارمزد ثابت کارشناسی هم ± می‌خوردند. نتیجه، بازه‌ای بی‌معنا بود:
   با ۱۲٪ پیش‌فرض، روی فاکتور ۵٬۳۰۰٬۰۰۰ تومانی حدود ۱٬۲۷۲٬۰۰۰ تومان
   اختلاف بین کف و سقف می‌ساخت، در حالی که ۳٬۵۰۰٬۰۰۰ آن یک مبلغ
   کاملاً قطعی بود.

   قاعده جدید (فقط یک بار، فقط روی بخش متغیر):
     ۱) اجزای قطعی  → هزینه پایه، اضافه‌بهای مبلغی خودرو، افزودنی‌های ثابت،
                        مالیات، کف و سقف، تعدیل دستی، تخفیف
     ۲) اجزای متغیر → مسافت مسیر، درصدهای شرایط، انتظار، پارکینگ،
                        بارگیری، توقف اضافه
     ۳) ± = درصد پهنا × اجزای متغیر
     ۴) سقف مطلق: ± از maxRangeSpreadPercent درصدِ قیمت مورد انتظار بیشتر نمی‌شود
     ۵) اگر مبلغ به «حداقل هزینه» رسیده باشد، کف بازه پایین‌تر نمی‌رود

   ۲ تا درصد عدم‌قطعیت هرگز در هم ضرب نمی‌شوند.
   ══════════════════════════════════════════════════════════════ */

/** لایه‌های مبلغی که واقعاً عدم‌قطعیت دارند */
const VARIABLE_ADDON_IDS = new Set(["loading", "parking", "waiting", "extra-stops"])

/** ضریب‌هایی که تصمیم قطعی مدیریت‌اند و عدم‌قطعیت نیستند */
const FIXED_COEFFICIENT_IDS = new Set(["global-adjustment"])

/**
 * جمع اجزای واقعاً متغیر یک فاکتور.
 * عمداً لایه‌های base / inspection / tax / floor / cap / manual / discount را
 * نمی‌شمارد، چون هیچ‌کدام «حدس» نیستند.
 */
export function variableLayerTotal(layers: PriceLayer[]): Money {
  let sum = 0
  for (const layer of layers) {
    if (layer.amount <= 0) continue
    const isVariable =
      layer.kind === "distance" ||
      (layer.kind === "coefficient" && !FIXED_COEFFICIENT_IDS.has(layer.id)) ||
      (layer.kind === "addon" && VARIABLE_ADDON_IDS.has(layer.id))
    if (isVariable) sum += layer.amount
  }
  return Math.round(sum)
}

export type AnnouncedRange = {
  expectedPrice: Money
  minEstimatedPrice: Money
  maxEstimatedPrice: Money
  rangeBasis: EstimateResult["rangeBasis"]
}

/** ساخت بازه اعلامی — تنها جایی در کل برنامه که کف و سقف قیمت تولید می‌شود */
export function computeAnnouncedRange(input: {
  total: Money
  variableAmount: Money
  spreadPercent: Percent
  maxSpreadPercent: Percent
  step: number
  floorApplied: boolean
  currency: string
}): AnnouncedRange {
  const fmt = (n: number) => formatMoney(n, input.currency)

  const total = Math.max(0, Math.round(input.total || 0))
  const variableAmount = Math.min(
    total,
    Math.max(0, Math.round(input.variableAmount || 0)),
  )
  const fixedAmount = Math.max(0, total - variableAmount)

  const spreadPercent = Math.min(100, Math.max(0, input.spreadPercent || 0))
  let delta = Math.round((variableAmount * spreadPercent) / 100)

  const maxSpreadPercent = Math.max(0, input.maxSpreadPercent || 0)
  const hardCap =
    maxSpreadPercent > 0
      ? Math.round((total * maxSpreadPercent) / 100)
      : Number.POSITIVE_INFINITY
  let capped = false
  if (delta > hardCap) {
    delta = hardCap
    capped = true
  }

  const step = input.step > 0 ? input.step : 1
  let minEstimatedPrice =
    delta > 0 ? roundMoney(Math.max(0, total - delta), step, "down") : total
  const maxEstimatedPrice = delta > 0 ? roundMoney(total + delta, step, "up") : total

  // روی کف حداقل هزینه، پایین‌تر رفتن معنا ندارد
  if (input.floorApplied && minEstimatedPrice < total) minEstimatedPrice = total

  const effectivePercent =
    total > 0
      ? Math.round(((maxEstimatedPrice - minEstimatedPrice) / 2 / total) * 1000) / 10
      : 0

  const explain =
    variableAmount <= 0
      ? `این برآورد بازه ندارد چون همه اجزای آن قطعی است: ${fmt(fixedAmount)} هزینه ثابت. ` +
        `بازه فقط وقتی ساخته می‌شود که جزء متغیری مانند مسافت مسیر یا مدت انتظار وجود داشته باشد.`
      : `از ${fmt(total)} مبلغ برآورد، ${fmt(variableAmount)} متغیر است (مسافت، شرایط مسیر، انتظار) و ` +
        `${fmt(fixedAmount)} قطعی است (هزینه پایه، اضافه‌بهای نوع خودرو، افزودنی‌ها، مالیات). ` +
        `پهنای بازه فقط روی بخش متغیر حساب شد: ${spreadPercent}٪ × ${fmt(variableAmount)} = ± ${fmt(delta)}` +
        ` که ${effectivePercent}٪ قیمت مورد انتظار است.` +
        (capped ? ` این مقدار به سقف ${maxSpreadPercent}٪ محدود شد.` : "") +
        (input.floorApplied
          ? ` چون مبلغ به حداقل هزینه رسیده، کف بازه پایین‌تر نمی‌رود.`
          : "")

  return {
    expectedPrice: total,
    minEstimatedPrice,
    maxEstimatedPrice,
    rangeBasis: {
      fixedAmount,
      variableAmount,
      spreadPercent,
      delta: Number.isFinite(delta) ? delta : 0,
      effectivePercent,
      explain,
      capped,
    },
  }
}

export function buildEstimate(
  config: PricingConfig,
  service: ServiceDefinition,
  request: EstimateRequest,
  basis: PriceBasis,
): EstimateResult {
  const g = config.general
  const cur = g.currency
  const money = (n: number) => formatMoney(n, cur)

  /* ─── مسیر اختصاصی یدک‌کش ────────────────────── */
  //
  // یدک‌کش عمداً از موتور ضریبی عمومی جدا شد. دلیل فنی:
  // در موتور عمومی، نوع خودرو و وضعیت خودرو و شب و تعطیل و ترافیک، همه
  // «ضریب» بودند و روی کل جمع ضرب می‌شدند؛ پس یک خودروی لوکس در شبِ
  // تعطیلِ پرترافیک می‌توانست تا حدود ۳٫۴ برابر شود.
  // برگه تعرفه انجمن برای یدک‌کش چنین چیزی نمی‌گوید:
  // ورودی ثابت + نرخ کیلومتری + چند درصد شرایط ویژه.
  // پس مدل یدک‌کش کاملاً جمع‌شدنی و سقف‌دار است.
  //
  // موتور نرخ‌نامه فقط برای نیسان است؛ کفی و بخش حمل همراه با کارشناس
  // با مدل عمومی نسخه آپلودشده (پایه، مسافت و ضرایب) محاسبه می‌شوند.
  if (usesYadakEngine(service.id, config.yadakKesh, request.tripScope)) {
    return buildYadakEstimate(config, service, request, basis)
  }

  const warnings: EstimateWarning[] = [...basis.notes]
  const explanation: string[] = []
  const formulaParts: string[] = []
  const numberParts: string[] = []

  const distanceKm = Math.max(0, request.distanceKm || 0)
  const stack = new LayerStack()

  /* ─── الف) مبالغ پایه ─────────────────────────────────────── */

  stack.add(
    "base",
    "قیمت پایه",
    "base",
    basis.basePrice,
    basis.baseExplain,
    basis.baseSourceValue,
    basis.baseEditableField,
  )
  formulaParts.push("قیمت پایه")
  numberParts.push(money(basis.basePrice))
  explanation.push(`قیمت پایه: ${money(basis.basePrice)} — ${basis.baseExplain}`)

  // لایه مسافت
  const perKmOverride = service.perKm != null && service.perKm > 0 ? service.perKm : null
  const distance = calculateDistancePrice(config.distanceBands, distanceKm, perKmOverride)

  if (basis.includesDistance) {
    explanation.push(
      `مسافت: جداگانه حساب نشد، چون قیمت جدول تعرفه از پیش شامل کل مسیر است` +
        ` (حدود ${Math.round(distanceKm)} کیلومتر).`,
    )
  } else if (distance.total > 0) {
    stack.add(
      "distance",
      "هزینه مسافت",
      "distance",
      distance.total,
      perKmOverride
        ? `نرخ کیلومتری مخصوص سرویس «${service.title}» استفاده شد.`
        : `از جدول پله‌های مسافت خوانده شد: ${distance.breakdownText}`,
      distance.breakdownText,
      perKmOverride ? `سرویس‌ها ← ${service.title} ← نرخ هر کیلومتر` : "پله‌های مسافت",
    )
    formulaParts.push("هزینه مسافت")
    numberParts.push(money(distance.total))
    explanation.push(`هزینه مسافت: ${money(distance.total)} — ${distance.breakdownText}`)
  }

  // خدمات مبلغی قابل انتخاب
  if (request.cityEntry && g.cityEntryFee > 0) {
    stack.add(
      "city-entry",
      "ورودیه جمع‌آوری در تهران",
      "addon",
      g.cityEntryFee,
      "خودرو از داخل شهر تهران جمع‌آوری می‌شود (طبق برگه تعرفه رسمی).",
      money(g.cityEntryFee),
      "تنظیمات عمومی ← ورودیه داخل تهران",
    )
    formulaParts.push("ورودیه تهران")
    numberParts.push(money(g.cityEntryFee))
  }

  if (request.loading && g.loadingFee > 0) {
    stack.add(
      "loading",
      "بارگیری تخصصی",
      "addon",
      g.loadingFee,
      "برای بالا کشیدن خودرو وینچ یا مهار ویژه لازم است.",
      money(g.loadingFee),
      "تنظیمات عمومی ← هزینه بارگیری",
    )
    formulaParts.push("بارگیری")
    numberParts.push(money(g.loadingFee))
  }

  if (request.parking && g.parkingFee > 0) {
    stack.add(
      "parking",
      "خروج از پارکینگ",
      "addon",
      g.parkingFee,
      "خودرو در پارکینگ زیرزمینی یا رامپ شیب‌دار است و خروج آن زمان‌بر است.",
      money(g.parkingFee),
      "تنظیمات عمومی ← هزینه پارکینگ",
    )
    formulaParts.push("پارکینگ")
    numberParts.push(money(g.parkingFee))
  }

  const waitingMinutes = Math.max(0, request.waitingMinutes ?? 0)
  const billableWaiting = Math.max(0, waitingMinutes - g.freeWaitingMinutes)
  if (billableWaiting > 0 && g.waitingPerMinute > 0) {
    const amount = billableWaiting * g.waitingPerMinute
    stack.add(
      "waiting",
      "انتظار در محل",
      "addon",
      amount,
      `${waitingMinutes} دقیقه انتظار اعلام شد؛ ${g.freeWaitingMinutes} دقیقه اول رایگان است، ` +
        `${billableWaiting} دقیقه محاسبه شد.`,
      `${billableWaiting} دقیقه × ${money(g.waitingPerMinute)}`,
      "تنظیمات عمومی ← نرخ هر دقیقه انتظار",
    )
    formulaParts.push("انتظار")
    numberParts.push(money(amount))
  }

  const extraStops = Math.max(0, request.extraStops ?? 0)
  if (extraStops > 0 && g.extraStopFee > 0) {
    const amount = extraStops * g.extraStopFee
    stack.add(
      "extra-stops",
      "توقف‌های اضافه",
      "addon",
      amount,
      `${extraStops} توقف اضافه در مسیر درخواست شده است.`,
      `${extraStops} × ${money(g.extraStopFee)}`,
      "تنظیمات عمومی ← هزینه هر توقف اضافه",
    )
    formulaParts.push("توقف اضافه")
    numberParts.push(money(amount))
  }

  const subtotal = stack.total

  /* ─── ب) ضرایب ───────────────────────────────────────────── */

  /*
   * ضرایب شرایط (نوع خودرو، وضعیت، زمان‌بندی، شب، تعطیل، ترافیک)
   * ─────────────────────────────────────────────────────────────
   * سفر بین‌شهری: مثل قبل ضربی (تعرفه بین‌شهری عوض نشده است).
   * سفر داخل شهر (فاز ممیزی ۱۴۰۵): «جمع‌شدنی» — هر ضریب فقط سهم خودش را
   * روی مبنای «جمع پایه × ضریب سرویس» اضافه می‌کند. دلیل: در حالت ضربی
   * لوکس×تصادفی×شب = ۱٫۹×۱٫۲×۱٫۰ … تا ×۲٫۲۸ روی کل فاکتور می‌شد و یک
   * جابه‌جایی ۴۵ کیلومتری داخل تهران به ۱۴ میلیون می‌رسید.
   */
  const additive = !request.intercity && LOCAL_SURCHARGE_MODE === "additive"
  let totalCoefficient = 1
  let surchargeBase = 0
  const applyFactor = (
    id: string,
    label: string,
    factor: number,
    explain: string,
    editableField: string,
    forceMultiply = false,
  ) => {
    if (!Number.isFinite(factor) || factor === 1 || factor <= 0) return
    const pct = Math.round(Math.abs(factor - 1) * 100)
    const dir = factor > 1 ? `${pct}٪ افزایش` : `${pct}٪ کاهش`
    if (additive && !forceMultiply) {
      stack.addFactor(
        id,
        label,
        factor,
        surchargeBase,
        explain,
        `${factor > 1 ? "+" : "−"} ${pct}٪ × ${money(surchargeBase)} (${dir})`,
        editableField,
      )
      formulaParts.push(`${factor > 1 ? "+" : "−"} ${label}`)
      numberParts.push(`${factor > 1 ? "+" : "−"} ${pct}٪`)
      explanation.push(
        `${label}: ${dir} روی مبنای ${money(surchargeBase)} (جمع‌شدنی، نه ضربی) — ${explain}`,
      )
      return
    }
    totalCoefficient *= factor
    stack.multiply(id, label, factor, explain, `× ${factor} (${dir})`, editableField)
    formulaParts.push(`× ${label}`)
    numberParts.push(`× ${factor}`)
    explanation.push(`${label}: ضریب ${factor} — ${explain}`)
  }

  applyFactor(
    "coef-service",
    "ضریب سرویس",
    service.coefficient,
    `ضریب کلی سرویس «${service.title}».`,
    `سرویس‌ها ← ${service.title} ← ضریب`,
    true,
  )
  surchargeBase = stack.total

  /*
   * روی سرویسهای مبتنی بر جدول تعرفه (کفی خودروبر، همراه با کارشناس، حمل بینشهری)
   * نوع/مدل خودرو هیچ اضافهبهایی ندارد — فقط برای یادداشت اعزام/واتساپ اطلاعاتی است.
   * ضریب نوع خودرو فقط روی سرویسهایی که از جدول تعرفه استفاده نمیکنند (یدککش) فعال میماند.
   */
  const veh = service.useCityTariff
    ? { value: 1 as const, entry: undefined, label: "بدون اضافهبها (فقط اطلاعاتی)", effective: false }
    : vehicleCoefficient(config.coefficients, request.vehicle)
  applyFactor(
    "coef-vehicle",
    `نوع خودرو (${veh.label})`,
    veh.value,
    veh.entry?.help ?? "",
    "ضرایب ← نوع خودرو",
  )

  const cond = conditionCoefficient(config.coefficients, request.condition)
  applyFactor(
    "coef-condition",
    `وضعیت خودرو (${cond.label})`,
    cond.value,
    cond.entry?.help ?? "",
    "ضرایب ← وضعیت خودرو",
  )

  const tim = timingCoefficient(config.coefficients, request.timing)
  applyFactor(
    "coef-timing",
    `زمان‌بندی (${tim.label})`,
    tim.value,
    tim.entry?.help ?? "",
    "ضرایب ← زمان‌بندی",
  )

  if (request.night) {
    applyFactor(
      "coef-night",
      "اعزام شبانه",
      g.nightCoefficient,
      `اعزام بین ساعت ${g.nightFromHour} تا ${g.nightToHour} شبانه محسوب می‌شود.`,
      "تنظیمات عمومی ← ضریب شب",
    )
  }
  if (request.holiday) {
    applyFactor(
      "coef-holiday",
      "روز تعطیل",
      g.holidayCoefficient,
      "تعطیل رسمی یا جمعه است.",
      "تنظیمات عمومی ← ضریب تعطیل",
    )
  }
  if (request.heavyTraffic) {
    applyFactor(
      "coef-traffic",
      "ترافیک سنگین",
      g.trafficCoefficient,
      "ترافیک سنگین یا مسیر صعب‌العبور زمان اعزام را زیاد می‌کند.",
      "تنظیمات عمومی ← ضریب ترافیک",
    )
  }

  if (additive && surchargeBase > 0) {
    totalCoefficient =
      (stack.total / surchargeBase) * (service.coefficient > 0 ? service.coefficient : 1)
  }

  /* ─── ج) بیمه و بارنامه — پس از ضرایب ─────────────────────── */

  const haulSubtotal = stack.total

  /* بارنامه و بیمه‌نامه از ارزش خودرو — جایگزین دو ردیف قدیمی */
  const docFeesReplaceLegacy = documentFeesReplaceLegacy(config.documentFees)
  const documentFees = calculateDocumentFees(
    config.documentFees,
    request.vehicleValue,
    // فقط سفر واقعاً بین‌شهری — داخل تهران و داخل یک شهر هرگز بارنامه/بیمه‌نامه ندارد
    request.intercity && (service.insuranceApplies || service.waybillApplies),
  )

  const insurance = calculateInsurance(
    config.insurance,
    request.vehicleValue,
    request.intercity && service.insuranceApplies && !docFeesReplaceLegacy,
  )
  if (insurance.amount > 0) {
    stack.add(
      "insurance",
      "بیمه حمل",
      "addon",
      insurance.amount,
      insurance.explain,
      insurance.bracket ? insurance.bracket.label : "مبلغ پیش‌فرض بیمه",
      "بیمه ← پله‌های ارزش خودرو",
    )
    formulaParts.push("بیمه")
    numberParts.push(money(insurance.amount))
    explanation.push(`بیمه حمل: ${money(insurance.amount)} — ${insurance.explain}`)
  }

  const waybill = calculateWaybill(
    config.waybill,
    haulSubtotal,
    distanceKm,
    request.intercity,
    request.intercity && service.waybillApplies && !docFeesReplaceLegacy,
    null,
  )
  if (waybill.amount > 0) {
    stack.add(
      "waybill",
      "بارنامه",
      "addon",
      waybill.amount,
      waybill.explain,
      waybill.explain,
      "بارنامه ← روش محاسبه",
    )
    formulaParts.push("بارنامه")
    numberParts.push(money(waybill.amount))
    explanation.push(`بارنامه: ${money(waybill.amount)} — ${waybill.explain}`)
  }

  if (documentFees.amount > 0) {
    stack.add(
      "document-fees",
      config.documentFees.label,
      "addon",
      documentFees.amount,
      documentFees.explain,
      documentFees.explain,
      "بارنامه و بیمه‌نامه ← قاعده ارزش خودرو",
    )
    formulaParts.push(config.documentFees.label)
    numberParts.push(money(documentFees.amount))
    explanation.push(
      `${config.documentFees.label}: ${money(documentFees.amount)} — ${documentFees.explain}`,
    )
    if (documentFees.usedDefaultValue) {
      warnings.push({ level: "info", message: documentFees.explain })
    }
  }

  /* ─── ج‌۲) کارشناسی خودرو و تخفیف بسته ────────────── */
  //
  // کارشناسی عمداً بعد از ضرایب حمل می‌آید. دلیلش ساده است:
  // دستمزد کارشناس ربطی به «شب بودن اعزام کفی» یا «ترافیک مسیر» ندارد؛
  // کارشناسی ضرایب زمانی مستقل خودش را دارد (درون inspection.ts).
  // اگر پیش از ضرایب می‌آمد، ضریب شب حمل دوباره روی دستمزد کارشناس سوار می‌شد.

  /** جمع بخش حمل — عکس لحظه‌ای پیش از افزودن کارمزد کارشناسی */
  const transportTotal = stack.total

  const serviceHasInspection = supportsInspection(service)
  const inspection = calculateInspection(
    config.inspection,
    request,
    cur,
    serviceHasInspection,
  )

  if (request.needsInspection && !serviceHasInspection) {
    warnings.push({
      level: "warning",
      message:
        `سرویس «${service.title}» کارشناسی خودرو ارائه نمی‌دهد، پس کارمزد کارشناسی حساب نشد. ` +
        `برای حمل همراه با کارشناس، سرویس «همراه با کارشناس» را انتخاب کنید.`,
    })
  } else if (request.needsInspection && !config.inspection.enabled) {
    warnings.push({
      level: "warning",
      message: "سرویس کارشناسی در پنل مدیریت خاموش است؛ فقط هزینه حمل محاسبه شد.",
    })
  }

  let inspectionTotal = 0
  if (inspection.applies && inspection.layers.length > 0) {
    stack.absorb(inspection.layers)
    inspectionTotal = inspection.total
    formulaParts.push("کارشناسی خودرو")
    numberParts.push(money(inspectionTotal))
    explanation.push(
      `کارشناسی خودرو: ${money(inspectionTotal)}` +
        (inspection.type
          ? ` — ${inspection.type.label}، ${inspection.type.checkpoints} بند بررسی`
          : "") +
        (inspection.durationMinutes > 0
          ? `، حدود ${inspection.durationMinutes} دقیقه در محل.`
          : "."),
    )
    if (inspection.minApplied) {
      explanation.push(`کارمزد کارشناسی به حداقل تعیین‌شده رسانده شد.`)
    }
    if (inspection.maxApplied) {
      warnings.push({
        level: "info",
        message:
          "کارمزد کارشناسی به سقف تعیین‌شده رسید. اگر درست نیست، سقف را در بخش کارشناسی تغییر دهید.",
      })
    }
  }

  let bundleDiscount = 0
  if (inspectionTotal > 0) {
    const bundle = calculateBundleDiscount(
      config.inspection,
      transportTotal,
      inspectionTotal,
      cur,
    )
    if (bundle.amount > 0) {
      bundleDiscount = bundle.amount
      stack.add(
        "bundle-discount",
        "تخفیف بسته حمل + کارشناسی",
        "discount",
        -bundle.amount,
        bundle.explain,
        `− ${money(bundle.amount)}`,
        "کارشناسی ← درصد تخفیف بسته",
      )
      formulaParts.push("− تخفیف بسته")
      numberParts.push(`− ${money(bundle.amount)}`)
      explanation.push(`تخفیف بسته: ${money(bundle.amount)} — ${bundle.explain}`)
    }
  }

  /* ─── د) تعدیل‌ها ──────────────────────────────────────── */

  if (g.globalAdjustmentPercent !== 0) {
    const factor = 1 + g.globalAdjustmentPercent / 100
    stack.multiply(
      "global-adjustment",
      "تعدیل کلی شرکت",
      factor,
      `مدیریت یک تعدیل ${g.globalAdjustmentPercent > 0 ? "افزایشی" : "کاهشی"} ` +
        `${Math.abs(g.globalAdjustmentPercent)}٪ روی همه قیمت‌ها فعال کرده است.`,
      `${g.globalAdjustmentPercent}٪`,
      "تنظیمات عمومی ← درصد تعدیل کلی",
    )
    formulaParts.push("× تعدیل کلی")
    numberParts.push(`× ${factor.toFixed(2)}`)
  }

  const manual = Math.round(request.manualAdjustment ?? 0)
  if (manual !== 0) {
    stack.add(
      "manual",
      "تعدیل دستی اپراتور",
      "manual",
      manual,
      request.manualAdjustmentReason?.trim()
        ? `دلیل ثبت‌شده: ${request.manualAdjustmentReason.trim()}`
        : "اپراتور مبلغ را دستی تغییر داده است (بدون ثبت دلیل).",
      money(manual),
      "فرم برآورد ← تعدیل دستی",
    )
    formulaParts.push("تعدیل دستی")
    numberParts.push(money(manual))
    if (!request.manualAdjustmentReason?.trim()) {
      warnings.push({ level: "info", message: "برای تعدیل دستی دلیلی ثبت نشده است." })
    }
  }

  /* ─── ه‌) کف و سقف ────────────────────────────────────── */

  // کف هرگز از سقف خود سرویس بالاتر نمی‌رود (مثلاً امداد: حداقل عمومی
  // ۶۰۰ هزار ولی سقف سرویس ۵۰۰ هزار) — وگرنه دو لایهٔ متناقض «کف» و «سقف» ساخته می‌شد.
  // حداقل عمومی فاکتور فقط برای سرویس‌های حمل (مقصددار) است. امداد در محل، باتری،
  // تعمیر و وینچ مقصد ندارند و کف خودشان را دارند؛ وگرنه حداقل ۳٫۵ میلیونی کفی،
  // وینچ ۱٫۵ میلیونی را هم ۳٫۵ میلیون می‌کرد.
  const generalFloor = service.needsDestination ? g.minimumCharge || 0 : 0
  const rawFloor = Math.max(service.minPrice || 0, generalFloor)
  const floor = service.maxPrice > 0 ? Math.min(rawFloor, service.maxPrice) : rawFloor
  let minChargeApplied = false
  if (floor > 0 && stack.total < floor) {
    const which =
      service.minPrice >= generalFloor
        ? `حداقل سرویس «${service.title}»`
        : "حداقل عمومی فاکتور"
    stack.setTo(
      "min-charge",
      "اعمال حداقل مبلغ",
      "floor",
      floor,
      `مبلغ محاسبه‌شده کمتر از ${which} بود، پس به ${money(floor)} رسانده شد.`,
      money(floor),
      service.minPrice >= generalFloor
        ? `سرویس‌ها ← ${service.title} ← حداقل`
        : "تنظیمات عمومی ← حداقل مبلغ",
    )
    minChargeApplied = true
    explanation.push(`حداقل مبلغ: برآورد به ${money(floor)} افزایش یافت (${which}).`)
  }

  let maxPriceApplied = false
  if (service.maxPrice > 0 && stack.total > service.maxPrice) {
    stack.setTo(
      "max-price",
      "اعمال سقف مبلغ",
      "cap",
      service.maxPrice,
      `مبلغ محاسبه‌شده از سقف سرویس «${service.title}» بیشتر بود، پس به ${money(service.maxPrice)} کاهش یافت.`,
      money(service.maxPrice),
      `سرویس‌ها ← ${service.title} ← سقف قیمت`,
    )
    maxPriceApplied = true
    warnings.push({
      level: "warning",
      message: `قیمت به سقف تعیین‌شده برای سرویس «${service.title}» رسید. اگر این درست نیست، سقف را در بخش سرویس‌ها تغییر دهید.`,
    })
  }

  /* ─── و) مالیات ───────────────────────────────────────── */

  if (g.vatEnabled && g.vatPercent > 0) {
    const vat = Math.round((stack.total * g.vatPercent) / 100)
    stack.add(
      "vat",
      `مالیات بر ارزش افزوده (${g.vatPercent}٪)`,
      "tax",
      vat,
      `${g.vatPercent}٪ مالیات روی مبلغ نهایی اعمال شد.`,
      `${g.vatPercent}٪`,
      "تنظیمات عمومی ← مالیات",
    )
    formulaParts.push("مالیات")
    numberParts.push(money(vat))
  }

  /* ─── ز) گرد کردن ────────────────────────────────────── */

  const rawTotal = stack.total
  if (g.roundingEnabled && g.roundTo > 0) {
    const rounded = roundMoney(rawTotal, g.roundTo, g.roundingMode)
    stack.setTo(
      "rounding",
      "گرد کردن مبلغ",
      "floor",
      rounded,
      `مبلغ به مضرب ${money(g.roundTo)} گرد شد.`,
      `گرد به ${money(g.roundTo)}`,
      "تنظیمات عمومی ← گرد کردن مبلغ",
    )
  }

  const total = stack.total

  /* ─── بازه اعلامی و هشدارها ──────────────────────────── */

  const step = g.roundingEnabled && g.roundTo > 0 ? g.roundTo : 1
  const range = computeAnnouncedRange({
    total,
    variableAmount: variableLayerTotal(stack.layers),
    spreadPercent: g.rangeSpreadPercent,
    maxSpreadPercent: g.maxRangeSpreadPercent,
    step,
    floorApplied: minChargeApplied,
    currency: cur,
  })
  const priceLow = range.minEstimatedPrice
  const priceHigh = range.maxEstimatedPrice

  if (distanceKm > g.maxDistanceKm && g.maxDistanceKm > 0) {
    warnings.push({
      level: "warning",
      message: `مسافت این سفر (${Math.round(distanceKm)} کیلومتر) از سقف تعیین‌شده (${g.maxDistanceKm} کیلومتر) بیشتر است. قبل از قول دادن به مشتری، با ناوگان هماهنگ کنید.`,
    })
  }
  if (request.intercity && !service.intercityCapable) {
    warnings.push({
      level: "error",
      message: `سرویس «${service.title}» برای سفر بین‌شهری تعریف نشده است.`,
    })
  }
  if (
    request.vehicle &&
    service.supportedVehicles.length > 0 &&
    !service.supportedVehicles.includes(request.vehicle)
  ) {
    warnings.push({
      level: "warning",
      message: `سرویس «${service.title}» برای این نوع خودرو تعریف نشده است.`,
    })
  }

  const travelMinutes = estimateTravelMinutes(
    distanceKm,
    request.intercity,
    g.avgSpeedCityKmh,
    g.avgSpeedIntercityKmh,
  )

  const formula = joinFormulaParts(formulaParts) + " = برآورد نهایی"
  const formulaWithNumbers = joinFormulaParts(numberParts) + ` = ${money(total)}`

  explanation.push(`جمع مبالغ پیش از ضرایب: ${money(subtotal)}`)
  if (totalCoefficient !== 1) {
    explanation.push(`حاصل‌ضرب همه ضرایب: ${Math.round(totalCoefficient * 1000) / 1000}`)
  }
  explanation.push(
    `مبلغ نهایی: ${money(total)} (بازه اعلامی به مشتری: ${money(priceLow)} تا ${money(priceHigh)})`,
  )

  explanation.push(range.rangeBasis.explain)

  return {
    serviceId: service.id,
    serviceTitle: service.title,
    layers: stack.layers,
    formula,
    formulaWithNumbers,
    explanation,
    subtotal,
    totalCoefficient,
    rawTotal,
    total,
    expectedPrice: range.expectedPrice,
    minEstimatedPrice: range.minEstimatedPrice,
    maxEstimatedPrice: range.maxEstimatedPrice,
    priceLow,
    priceHigh,
    rangeBasis: range.rangeBasis,
    pricingSource: basis.source,
    pricingSourceLabel: basis.sourceLabel,
    matchedCity: basis.matchedCity,
    travelMinutes,
    etaMinutes: service.etaMinutes,
    warnings,
    minChargeApplied,
    maxPriceApplied,
    transportTotal,
    inspectionTotal,
    bundleDiscount,
    inspectionSummary: inspection.summary,
    addOnTotal: inspectionTotal,
    appliedAddOns:
      inspectionTotal > 0
        ? [{ id: "inspection", title: "کارشناسی خودرو", amount: inspectionTotal }]
        : [],
    usedYadakEngine: false,
  }
}

/* ══════════════════════════════════════════════════════════════
   برآورد یدک‌کش — پوسته مشترک
   ──────────────────────────────────────────────────────────────────
   محاسبه اصلی در pricing/yadak.ts انجام می‌شود. وظیفه این تابع
   فقط ترجمه خروجی آن به قالب مشترک EstimateResult است، به‌علاوهٔ
   چهار لایه مشترک بین همه سرویس‌ها: تعدیل دستی، مالیات، گرد کردن
   و بازه اعلامی.

   قانون ۱۱ کارفرما (فرمول و جمع باید ریاضی یکی باشند) اینجا با یک
   قاعده ساده تأمین شده: هر لایه‌ای که مبلغ را تغییر می‌دهد — حتی
   گرد کردن و حداقل و سقف — در formulaParts و numberParts هم ثبت می‌شود.
   ══════════════════════════════════════════════════════════════ */

function buildYadakEstimate(
  config: PricingConfig,
  service: ServiceDefinition,
  request: EstimateRequest,
  basis: PriceBasis,
): EstimateResult {
  const g = config.general
  const cur = g.currency
  const money = (n: number) => formatMoney(n, cur)
  const rules = config.yadakKesh

  /*
   * سازگاری با گذشته: فرم‌ها و موتور مقایسهٔ قبلی فقط needsInspection
   * را می‌فرستادند و از لیست افزودنی‌ها خبر نداشتند. پس اگر لیست
   * نیامده ولی مشتری کارشناسی خواسته، خودمان آن را انتخاب می‌کنیم.
   */
  const baseAddOns =
    request.selectedAddOns != null
      ? request.selectedAddOns
      : request.needsInspection
        ? ["expert-inspection"]
        : undefined
  /*
   * «همراه با کارشناس» (کفی + کارشناسی): کارشناسی در قدم «کارشناسی» فرم انتخاب
   * می‌شود، نه در قدم افزودنی‌ها. پس اگر مشتری کارشناسی خواسته، همان افزودنی
   * ثابت ۳٬۵۰۰٬۰۰۰ تومانی دقیقاً یک بار اضافه می‌شود.
   */
  const selectedAddOns =
    request.needsInspection &&
    supportsInspection(service) &&
    !(baseAddOns ?? []).includes("expert-inspection")
      ? [...(baseAddOns ?? []), "expert-inspection"]
      : baseAddOns

  const y = calculateYadakKesh(
    rules,
    { ...request, selectedAddOns },
    cur,
    g.globalAdjustmentPercent,
  )

  /* ─── مسیر استعلام — گروه پنجم، مدل ناشناس، یا بار/اضافه‌وزن ───
   *
   * اینجا عمداً زودتر از هر لایه دیگری خارج می‌شویم: نه مالیات، نه گرد کردن،
   * نه بازه، نه حداقل، نه تعدیل دستی. هر کدام از این‌ها می‌توانست از صفر یک
   * عدد قابل نمایش بسازد و قانون ۵ کارفرما (عدد جعلی ممنوع) را بشکند.
   */
  if (y.quote) {
    return {
      serviceId: service.id,
      serviceTitle: service.title,
      layers: [],
      formula: "قیمت توافقی — فرمولی محاسبه نشد",
      formulaWithNumbers: "قیمت توافقی — عددی اعلام نمی‌شود",
      explanation: [...y.explanation],
      subtotal: 0,
      totalCoefficient: 1,
      rawTotal: 0,
      total: 0,
      expectedPrice: 0,
      minEstimatedPrice: 0,
      maxEstimatedPrice: 0,
      priceLow: 0,
      priceHigh: 0,
      rangeBasis: {
        fixedAmount: 0,
        variableAmount: 0,
        spreadPercent: 0,
        delta: 0,
        effectivePercent: 0,
        explain: "بازه‌ای ساخته نشد؛ قیمت این سفارش توافقی است و کارشناس اعلام می‌کند.",
        capped: false,
      },
      pricingSource: "distance-engine",
      pricingSourceLabel: `قیمت توافقی — ${y.quote.source}`,
      matchedCity: undefined,
      travelMinutes: estimateTravelMinutes(
        Math.max(0, request.distanceKm || 0),
        request.intercity,
        g.avgSpeedCityKmh,
        g.avgSpeedIntercityKmh,
      ),
      etaMinutes: service.etaMinutes,
      warnings: [...basis.notes, ...y.warnings],
      minChargeApplied: false,
      maxPriceApplied: false,
      transportTotal: 0,
      inspectionTotal: 0,
      bundleDiscount: 0,
      inspectionSummary: [],
      addOnTotal: 0,
      appliedAddOns: [],
      usedYadakEngine: true,
      quote: y.quote,
      tariffGroup: null,
      vehicleModel: y.vehicleModel,
      billedDistanceKm: 0,
    }
  }

  const layers: PriceLayer[] = [...y.layers]
  const formulaParts = [...y.formulaParts]
  const numberParts = [...y.numberParts]
  const explanation = [...y.explanation]
  const warnings: EstimateWarning[] = [...basis.notes, ...y.warnings]

  const distanceKm = Math.max(0, request.distanceKm || 0)
  let total = Math.max(0, Math.round(y.total))

  /** افزودن یک لایه مبلغی و به‌روز کردن جمع تجمعی */
  const pushLayer = (layer: Omit<PriceLayer, "factor" | "runningTotal">) => {
    total = Math.max(0, Math.round(total + layer.amount))
    layers.push({ ...layer, factor: 1, runningTotal: total })
  }

  /* ─── تعدیل دستی اپراتور ────────────────────── */

  const manual = Math.round(request.manualAdjustment ?? 0)
  if (manual !== 0) {
    pushLayer({
      id: "manual",
      label: "تعدیل دستی اپراتور",
      kind: "manual",
      amount: manual,
      explain: request.manualAdjustmentReason?.trim()
        ? `دلیل ثبت‌شده: ${request.manualAdjustmentReason.trim()}`
        : "اپراتور مبلغ را دستی تغییر داده است (بدون ثبت دلیل).",
      sourceValue: money(manual),
      editableField: "فرم برآورد ← تعدیل دستی",
    })
    formulaParts.push("تعدیل دستی")
    numberParts.push(money(manual))
    if (!request.manualAdjustmentReason?.trim()) {
      warnings.push({ level: "info", message: "برای تعدیل دستی دلیلی ثبت نشده است." })
    }
  }

  /* ─── مالیات — فقط اگر قاعده اعمال‌پذیری یدک‌کش روشن باشد ─ */

  if (rules.vatApplies && g.vatPercent > 0) {
    const vat = Math.round((total * g.vatPercent) / 100)
    pushLayer({
      id: "vat",
      label: `مالیات بر ارزش افزوده (${g.vatPercent}٪)`,
      kind: "tax",
      amount: vat,
      explain: `${g.vatPercent}٪ مالیات روی فاکتور یدک‌کش اعمال شد.`,
      sourceValue: `${g.vatPercent}٪`,
      editableField: "یدک‌کش ← اعمال مالیات",
    })
    formulaParts.push("مالیات")
    numberParts.push(money(vat))
  } else if (g.vatEnabled && g.vatPercent > 0) {
    explanation.push(
      "مالیات بر ارزش افزوده روی یدک‌کش اعمال نشد، چون در بخش «یدک‌کش» کلید مالیات خاموش است " +
        "(برگه تعرفه انجمن ردیف مالیات ندارد).",
    )
  }

  /* ─── گرد کردن — در فرمول هم ثبت می‌شود ───────── */

  const rawTotal = total
  /*
   * گرد کردن مبلغ یدک‌کش عمداً از گرد کردن عمومی سایت جدا شده است.
   *
   * اجزای این مبلغ (ورودی گروه، هزینه مسافت، اضافه‌بهای شرایط،
   * کارشناسی) زیر فاکتور به مشتری نشان داده می‌شود. اگر گرد کردن
   * عمومی (مضرب ۵۰٬۰۰۰) روی آن سوار شود، جمع اجزا با مبلغ نهایی
   * نمی‌خواند و آن اختلاف به هیچ ردیفی از نرخ‌نامه قابل ردیابی نیست.
   * پیش‌فرض صفر است: دقیقاً عدد سند.
   */
  const yadakRoundTo = Math.max(0, Math.round(Number(rules.priceRoundTo) || 0))
  if (yadakRoundTo > 0) {
    const rounded = roundMoney(rawTotal, yadakRoundTo, g.roundingMode)
    const delta = rounded - rawTotal
    if (delta !== 0) {
      total = rounded
      layers.push({
        id: "rounding",
        label: "گرد کردن مبلغ",
        kind: "floor",
        amount: delta,
        factor: 1,
        runningTotal: total,
        explain: `مبلغ به مضرب ${money(yadakRoundTo)} گرد شد.`,
        sourceValue: `گرد به ${money(yadakRoundTo)}`,
        editableField: "یدک‌کش ← گرد کردن مبلغ نهایی",
      })
      formulaParts.push("گرد کردن")
      numberParts.push(`${delta > 0 ? "+" : "−"} ${money(Math.abs(delta))}`)
    }
  }

  /* ─── بازه اعلامی — فقط روی بخش متغیر ─────────── */

  const range = computeAnnouncedRange({
    total,
    variableAmount: y.variableAmount,
    spreadPercent: rules.rangeSpreadPercent,
    maxSpreadPercent: rules.maxRangeSpreadPercent,
    step: yadakRoundTo > 0 ? yadakRoundTo : 1,
    floorApplied: y.minChargeApplied,
    currency: cur,
  })

  /* ─── هشدارهای مشترک ──────────────────────── */

  if (g.maxDistanceKm > 0 && distanceKm > g.maxDistanceKm) {
    warnings.push({
      level: "warning",
      message: `مسافت این سفر (${Math.round(distanceKm)} کیلومتر) از سقف تعیین‌شده (${g.maxDistanceKm} کیلومتر) بیشتر است. قبل از قول دادن به مشتری، با ناوگان هماهنگ کنید.`,
    })
  }
  if (request.intercity && !service.intercityCapable) {
    warnings.push({
      level: "error",
      message: `سرویس «${service.title}» برای سفر بین‌شهری تعریف نشده است. برای مقصد خارج از استان، «حمل خودرو بین‌شهری» را انتخاب کنید.`,
    })
  }
  if (
    request.vehicle &&
    service.supportedVehicles.length > 0 &&
    !service.supportedVehicles.includes(request.vehicle)
  ) {
    warnings.push({
      level: "warning",
      message: `سرویس «${service.title}» برای این نوع خودرو تعریف نشده است.`,
    })
  }

  /* ─── کارشناسی خودرو — فقط به‌عنوان افزودنی مستقل ─── */

  const inspectionAddOn = y.selectedAddOns.find(
    (addOn) => addOn.id === "expert-inspection",
  )
  const inspectionTotal = inspectionAddOn?.amount ?? 0
  const inspectionSummary = inspectionAddOn
    ? [
        `${inspectionAddOn.title}: ${money(inspectionAddOn.amount)}`,
        "این مبلغ یک سرویس مستقل از حمل است: دقیقاً یک بار به فاکتور اضافه می‌شود، هیچ درصد و ضریبی روی آن نمی‌رود و حداقل هزینه حمل هم آن را تغییر نمی‌دهد.",
      ]
    : []

  if (request.needsInspection && inspectionTotal === 0) {
    warnings.push({
      level: "info",
      message:
        "کارشناسی خودرو درخواست شده ولی در فاکتور اعمال نشد. این افزودنی را در بخش «یدک‌کش ← افزودنی‌ها» روشن کنید.",
    })
  }

  explanation.push(range.rangeBasis.explain)
  explanation.push(
    `مبلغ نهایی: ${money(total)} (بازه اعلامی به مشتری: ${money(range.minEstimatedPrice)} تا ${money(range.maxEstimatedPrice)})`,
  )

  return {
    serviceId: service.id,
    serviceTitle: service.title,
    layers,
    formula: joinFormulaParts(formulaParts) + " = قیمت نهایی",
    formulaWithNumbers: joinFormulaParts(numberParts) + ` = ${money(total)}`,
    explanation,
    subtotal: y.baseFee + y.distance.amount,
    // مدل یدک‌کش هیچ ضریب ضربی ندارد — همین ۱ بودن، تضمین نبود انفجار قیمت است.
    totalCoefficient: 1,
    rawTotal,
    total,
    expectedPrice: range.expectedPrice,
    minEstimatedPrice: range.minEstimatedPrice,
    maxEstimatedPrice: range.maxEstimatedPrice,
    priceLow: range.minEstimatedPrice,
    priceHigh: range.maxEstimatedPrice,
    rangeBasis: range.rangeBasis,
    pricingSource: "distance-engine",
    pricingSourceLabel: `مدل اختصاصی یدک‌کش — ${rules.tariffSource}`,
    matchedCity: undefined,
    travelMinutes: estimateTravelMinutes(
      distanceKm,
      request.intercity,
      g.avgSpeedCityKmh,
      g.avgSpeedIntercityKmh,
    ),
    etaMinutes: service.etaMinutes,
    warnings,
    minChargeApplied: y.minChargeApplied,
    maxPriceApplied: y.maxChargeApplied,
    transportTotal: y.transportTotal,
    inspectionTotal,
    bundleDiscount: 0,
    inspectionSummary,
    addOnTotal: y.addOnTotal,
    appliedAddOns: y.selectedAddOns,
    usedYadakEngine: true,
    quote: undefined,
    tariffGroup: y.tariffGroup,
    vehicleModel: y.vehicleModel,
    billedDistanceKm: y.billedDistanceKm,
  }
}
