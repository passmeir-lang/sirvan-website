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

import { conditionCoefficient, timingCoefficient, vehicleCoefficient } from "./coefficients"
import { calculateDistancePrice, estimateTravelMinutes } from "./distance"
import { formatMoney, roundMoney } from "./format"
import { calculateBundleDiscount, calculateInspection } from "./inspection"
import { calculateInsurance } from "./insurance"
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
  PricingSourceId,
  ServiceDefinition,
} from "./types"
import { calculateWaybill } from "./waybill"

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
export function buildEstimate(
  config: PricingConfig,
  service: ServiceDefinition,
  request: EstimateRequest,
  basis: PriceBasis,
): EstimateResult {
  const g = config.general
  const cur = g.currency
  const money = (n: number) => formatMoney(n, cur)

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

  let totalCoefficient = 1
  const applyFactor = (
    id: string,
    label: string,
    factor: number,
    explain: string,
    editableField: string,
  ) => {
    if (!Number.isFinite(factor) || factor === 1 || factor <= 0) return
    totalCoefficient *= factor
    const pct = Math.round(Math.abs(factor - 1) * 100)
    const dir = factor > 1 ? `${pct}٪ افزایش` : `${pct}٪ کاهش`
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
  )

  const veh = vehicleCoefficient(config.coefficients, request.vehicle)
  applyFactor("coef-vehicle", `نوع خودرو (${veh.label})`, veh.value, veh.entry?.help ?? "", "ضرایب ← نوع خودرو")

  const cond = conditionCoefficient(config.coefficients, request.condition)
  applyFactor("coef-condition", `وضعیت خودرو (${cond.label})`, cond.value, cond.entry?.help ?? "", "ضرایب ← وضعیت خودرو")

  const tim = timingCoefficient(config.coefficients, request.timing)
  applyFactor("coef-timing", `زمان‌بندی (${tim.label})`, tim.value, tim.entry?.help ?? "", "ضرایب ← زمان‌بندی")

  if (request.night) {
    applyFactor(
      "coef-night",
      "اعزام شبانه",
      g.nightCoefficient,
      `اعزام بین ساعت ${g.nightFromHour} تا ${g.nightToHour} ��بانه محسوب می‌شود.`,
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

  /* ─── ج) بیمه و بارنامه — پس از ضرایب ─────────────────────── */

  const haulSubtotal = stack.total

  const insurance = calculateInsurance(config.insurance, request.vehicleValue, service.insuranceApplies)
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
    service.waybillApplies,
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

  /* ─── ج‌۲) کارشناسی خودرو و تخفیف بسته ────────────── */
  //
  // کارشناسی عمداً بعد از ضرایب حمل می‌آید. دلیلش ساده است:
  // دستمزد کارشناس ربطی به «شب بودن اعزام کفی» یا «ترافیک مسیر» ندارد؛
  // کارشناسی ضرایب زمانی مستقل خودش را دارد (درون inspection.ts).
  // اگر پیش از ضرایب می‌آمد، ضریب شب حمل دوباره روی دستمزد کارشناس سوار می‌شد.

  /** جمع بخش حمل — عکس لحظه‌ای پیش از افزودن کارمزد کارشناسی */
  const transportTotal = stack.total

  const serviceHasInspection = supportsInspection(service)
  const inspection = calculateInspection(config.inspection, request, cur, serviceHasInspection)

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
        (inspection.type ? ` — ${inspection.type.label}، ${inspection.type.checkpoints} بند بررسی` : "") +
        (inspection.durationMinutes > 0 ? `، حدود ${inspection.durationMinutes} دقیقه در محل.` : "."),
    )
    if (inspection.minApplied) {
      explanation.push(`کارمزد کارشناسی به حداقل تعیین‌شده رسانده شد.`)
    }
    if (inspection.maxApplied) {
      warnings.push({
        level: "info",
        message: "کارمزد کارشناسی به سقف تعیین‌شده رسید. اگر درست نیست، سقف را در بخش کارشناسی تغییر دهید.",
      })
    }
  }

  let bundleDiscount = 0
  if (inspectionTotal > 0) {
    const bundle = calculateBundleDiscount(config.inspection, transportTotal, inspectionTotal, cur)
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

  const floor = Math.max(service.minPrice || 0, g.minimumCharge || 0)
  let minChargeApplied = false
  if (floor > 0 && stack.total < floor) {
    const which = service.minPrice >= g.minimumCharge ? `حداقل سرویس «${service.title}»` : "حداقل عمومی فاکتور"
    stack.setTo(
      "min-charge",
      "اعمال حداقل مبلغ",
      "floor",
      floor,
      `مبلغ محاسبه‌شده کمتر از ${which} بود، پس به ${money(floor)} رسانده شد.`,
      money(floor),
      service.minPrice >= g.minimumCharge ? `سرویس‌ها ← ${service.title} ← حداقل` : "تنظیمات عمومی ← حداقل مبلغ",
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

  const spread = Math.max(0, g.rangeSpreadPercent) / 100
  const step = g.roundingEnabled && g.roundTo > 0 ? g.roundTo : 1
  const priceLow = roundMoney(total * (1 - spread), step, "down")
  const priceHigh = roundMoney(total * (1 + spread), step, "up")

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
  if (request.vehicle && service.supportedVehicles.length > 0 && !service.supportedVehicles.includes(request.vehicle)) {
    warnings.push({
      level: "warning",
      message: `سرویس «${service.title}» برای این نوع خودرو تعریف نشده است.`,
    })
  }

  const travelMinutes = estimateTravelMinutes(distanceKm, request.intercity, g.avgSpeedCityKmh, g.avgSpeedIntercityKmh)

  const formula = formulaParts.join(" ") + " = برآورد نهایی"
  const formulaWithNumbers = numberParts.join(" ") + ` = ${money(total)}`

  explanation.push(`جمع مبالغ پیش از ضرایب: ${money(subtotal)}`)
  if (totalCoefficient !== 1) {
    explanation.push(`حاصل‌ضرب همه ضرایب: ${Math.round(totalCoefficient * 1000) / 1000}`)
  }
  explanation.push(`مبلغ نهایی: ${money(total)} (بازه اعلامی به مشتری: ${money(priceLow)} تا ${money(priceHigh)})`)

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
    priceLow,
    priceHigh,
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
  }
}
