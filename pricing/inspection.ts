/**
 * pricing/inspection.ts — موتور قیمت کارشناسی خودرو (سرویس «همراه با کارشناس»)
 * ═══════════════════════════════════════════════════════════════════════════
 * تنها مسئولیت: محاسبه کارمزد کارشناسی خودرو، مستقل از هزینه حمل.
 *
 * چرا مستقل؟ چون مشتری ممکن است فقط کارشناسی بخواهد (خودرو را خودش می‌برد)،
 * فقط حمل بخواهد (خودرو را قبلاً دیده)، یا هر دو را با هم سفارش دهد.
 * وقتی هر دو با هم باشند، تخفیف بسته اعمال می‌شود — چون کارشناس و کفی
 * در یک اعزام به محل می‌روند و هزینه سفر یک‌بار پرداخت می‌شود.
 *
 * ترتیب محاسبه — ثابت و قابل توضیح به مشتری:
 *
 *   الف) کارمزد پایه حضور کارشناس
 *   ب ) + مبلغ اضافه نوع کارشناسی (صفر / کارکرده / وارداتی / لوکس)
 *   ج ) + پله ارزش خودرو (مبلغ ثابت + درصدی از ارزش)
 *   د ) + هماهنگی نمایندگی یا مزایده
 *   ه‌) + گزارش کتبی + گزارش تصویری
 *   و ) + اعزام کارشناس (کیلومترهای فراتر از شعاع رایگان)
 *   ز ) × ضریب کلاس خودرو × ضریب نوع کارشناسی
 *   ح ) × رزرو فوری + مبلغ ثابت فوریت
 *   ط ) × آخر هفته / تعطیل رسمی / شب
 *   ی ) کف و سقف کارمزد کارشناسی
 *
 * ⚠️ هیچ عددی در این فایل ثابت نیست. همه از پنل مدیریت (بخش «کارشناسی») می‌آیند.
 */

import { lookupCoefficient } from "./coefficients"
import { formatMoney } from "./format"
import type {
  EstimateRequest,
  InspectionRules,
  InspectionTypeId,
  InspectionTypeRule,
  InspectionValueBracket,
  LayerKind,
  Money,
  Multiplier,
  PriceLayer,
  VehicleTypeId,
} from "./types"

/* ═══════════════════════════════════════════════════════════════════
   خروجی محاسبه کارشناسی
   ═══════════════════════════════════════════════════════════════════ */

export type InspectionResult = {
  /** آیا اصلاً کارشناسی محاسبه شد؟ */
  applies: boolean
  /** مبلغ نهایی کارشناسی (پس از کف و سقف) */
  total: Money
  /** لایه‌های مستقل کارشناسی — برای نمایش ریز صورت‌حساب */
  layers: PriceLayer[]
  /** توضیح فارسی خط‌به‌خط برای مشتری و مدیر */
  summary: string[]
  /** نوع کارشناسی انتخاب‌شده */
  type?: InspectionTypeRule
  /** پله ارزش خودروی تطبیق‌یافته */
  valueBracket?: InspectionValueBracket
  /** مدت تقریبی کارشناسی در محل (دقیقه) */
  durationMinutes: number
  /** تعداد بندهای چک‌لیست این نوع کارشناسی */
  checkpoints: number
  minApplied: boolean
  maxApplied: boolean
}

const NOT_APPLIED: InspectionResult = {
  applies: false,
  total: 0,
  layers: [],
  summary: [],
  durationMinutes: 0,
  checkpoints: 0,
  minApplied: false,
  maxApplied: false,
}

/* ═══════════════════════════════════════════════════════════════════
   کمک‌کننده‌ها
   ═══════════════════════════════════════════════════════════════════ */

/** پیدا کردن یک نوع کارشناسی فعال */
export function findInspectionType(
  rules: InspectionRules,
  id: InspectionTypeId | null | undefined,
): InspectionTypeRule | undefined {
  if (!id) return undefined
  return rules.types.find((t) => t.id === id && t.enabled)
}

/** انواع کارشناسی فعال — برای نمایش در فرم برآورد و صفحات سایت */
export function activeInspectionTypes(rules: InspectionRules): InspectionTypeRule[] {
  return rules.types.filter((t) => t.enabled)
}

/** پله ارزش خودرو مربوط به یک مبلغ */
export function findInspectionValueBracket(
  rules: InspectionRules,
  vehicleValue: number | null | undefined,
): InspectionValueBracket | undefined {
  if (vehicleValue == null || !Number.isFinite(vehicleValue) || vehicleValue <= 0) return undefined
  return rules.valueBrackets
    .filter((b) => b.enabled)
    .sort((a, b) => a.fromValue - b.fromValue)
    .find((b) => vehicleValue >= b.fromValue && (b.toValue == null || vehicleValue < b.toValue))
}

/** هزینه اعزام کارشناس بر اساس مسافت */
export function expertTravelFee(rules: InspectionRules, distanceKm: number): Money {
  const billable = Math.max(0, (distanceKm || 0) - Math.max(0, rules.freeTravelKm))
  if (billable <= 0 || rules.travelPerKm <= 0) return 0
  const raw = Math.round(billable * rules.travelPerKm)
  return rules.travelMaxFee > 0 ? Math.min(raw, rules.travelMaxFee) : raw
}

/**
 * پایین‌ترین کارمزد ممکن کارشناسی — برای نمایش «از … تومان» در صفحات سئو.
 * عمداً بدون گزارش کتبی، بدون فوریت و بدون سفر محاسبه می‌شود.
 */
export function inspectionStartingPrice(
  rules: InspectionRules,
  typeId: InspectionTypeId | null = null,
): Money {
  if (!rules.enabled) return 0
  const type = findInspectionType(rules, typeId)
  const base = rules.baseFee + (type?.surcharge ?? 0)
  const withCoefficient = Math.round(base * (type?.coefficient ?? 1))
  return Math.max(withCoefficient, rules.minFee)
}

/* ═══════════════════════════════════════════════════════════════════
   سازنده لایه‌ها — همان الگوی calculator.ts تا صورت‌حساب یکدست بماند
   ═══════════════════════════════════════════════════════════════════ */

class InspectionStack {
  readonly layers: PriceLayer[] = []
  total = 0

  add(
    id: string,
    label: string,
    kind: LayerKind,
    amount: Money,
    explain: string,
    sourceValue: string,
    editableField: string,
  ): void {
    if (!Number.isFinite(amount) || amount === 0) return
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

  multiply(
    id: string,
    label: string,
    factor: Multiplier,
    explain: string,
    sourceValue: string,
    editableField: string,
  ): void {
    if (!Number.isFinite(factor) || factor === 1 || factor <= 0) return
    const before = this.total
    const after = before * factor
    const delta = Math.round(after - before)
    if (delta === 0) return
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

/* ═══════════════════════════════════════════════════════════════════
   محاسبه اصلی
   ═══════════════════════════════════════════════════════════════════ */

/**
 * محاسبه کامل کارمزد کارشناسی خودرو.
 *
 * @param rules      قواعد کارشناسی از پیکربندی (پنل مدیریت ← کارشناسی)
 * @param request    مشخصات سفارش
 * @param currency   واحد پول نمایشی
 * @param serviceSupportsInspection آیا سرویس انتخاب‌شده اصلاً کارشناسی دارد؟
 */
export function calculateInspection(
  rules: InspectionRules,
  request: EstimateRequest,
  currency = "تومان",
  serviceSupportsInspection = true,
): InspectionResult {
  if (!rules.enabled) return NOT_APPLIED
  if (!serviceSupportsInspection) return NOT_APPLIED
  if (!request.needsInspection) return NOT_APPLIED

  const money = (n: number) => formatMoney(n, currency)
  const stack = new InspectionStack()
  const summary: string[] = []

  /* ─── الف) کارمزد پایه ────────────────────────────────── */

  stack.add(
    "inspection-base",
    "کارمزد پایه کارشناسی",
    "inspection",
    rules.baseFee,
    "حضور کارشناس رسمی در محل خودرو، بازدید کامل و ثبت وضعیت.",
    money(rules.baseFee),
    "کارشناسی ← کارمزد پایه",
  )
  summary.push(`کارمزد پایه کارشناسی: ${money(rules.baseFee)}`)

  /* ─── ب) نوع کارشناسی ─────────────────────────────────── */

  const type = findInspectionType(rules, request.inspectionType)
  if (type && type.surcharge !== 0) {
    stack.add(
      "inspection-type",
      `نوع کارشناسی: ${type.label}`,
      "inspection",
      type.surcharge,
      type.description,
      money(type.surcharge),
      `کارشناسی ← انواع ← ${type.label} ← مبلغ اضافه`,
    )
    summary.push(`${type.label}: ${money(type.surcharge)} — ${type.description}`)
  } else if (type) {
    summary.push(`${type.label}: بدون مبلغ اضافه — ${type.description}`)
  }

  /* ─── ج) پله ارزش خودرو ───────────────────────────────── */

  const bracket = findInspectionValueBracket(rules, request.vehicleValue)
  if (bracket) {
    if (bracket.extraFee > 0) {
      stack.add(
        "inspection-value",
        `پله ارزش خودرو (${bracket.label})`,
        "inspection",
        bracket.extraFee,
        "خودروی گران‌قیمت‌تر به بررسی دقیق‌تر، زمان بیشتر و مسئولیت سنگین‌تر کارشناس نیاز دارد.",
        money(bracket.extraFee),
        `کارشناسی ← پله‌های ارزش ← ${bracket.label} ← مبلغ ثابت`,
      )
      summary.push(`پله ارزش «${bracket.label}»: ${money(bracket.extraFee)}`)
    }

    if (bracket.percentOfValue > 0 && (request.vehicleValue ?? 0) > 0) {
      const pctAmount = Math.round(((request.vehicleValue ?? 0) * bracket.percentOfValue) / 100)
      stack.add(
        "inspection-value-percent",
        `درصدی از ارزش خودرو (${bracket.percentOfValue}٪)`,
        "inspection",
        pctAmount,
        "برای خودروهای بسیار گران، کارمزد کارشناسی درصدی از ارزش خودرو محاسبه می‌شود — الگوی رایج بازار کارشناسی ایران.",
        `${money(request.vehicleValue ?? 0)} × ${bracket.percentOfValue}٪`,
        `کارشناسی ← پله‌های ارزش ← ${bracket.label} ← درصد از ارزش`,
      )
      summary.push(
        `${bracket.percentOfValue}٪ از ارزش اعلامی خودرو: ${money(pctAmount)}`,
      )
    }
  }

  /* ─── د) محل تحویل: نمایندگی، نمایشگاه یا مزایده ──────── */

  if (request.sellerType === "dealer" && rules.dealerPickupFee > 0) {
    stack.add(
      "inspection-dealer",
      "هماهنگی تحویل از نمایندگی یا نمایشگاه",
      "inspection",
      rules.dealerPickupFee,
      "هماهنگی با نمایندگی، حضور در زمان تعیین‌شده تحویل، کنترل چک‌لیست تحویل و ثبت ایرادها پیش از امضای برگه تحویل.",
      money(rules.dealerPickupFee),
      "کارشناسی ← هزینه هماهنگی نمایندگی",
    )
    summary.push(
      `هماهنگی تحویل از نمایندگی: ${money(rules.dealerPickupFee)} — کارشناس پیش از امضای برگه تحویل، ایرادها را ثبت می‌کند.`,
    )
  }

  if (request.sellerType === "auction" && rules.auctionPickupFee > 0) {
    stack.add(
      "inspection-auction",
      "هماهنگی خرید از مزایده",
      "inspection",
      rules.auctionPickupFee,
      "بازدید در بازه محدود مزایده، ثبت سریع وضعیت و اعلام تلفنی نتیجه پیش از پایان مهلت پیشنهاد.",
      money(rules.auctionPickupFee),
      "کارشناسی ← هزینه هماهنگی مزایده",
    )
    summary.push(`هماهنگی مزایده: ${money(rules.auctionPickupFee)}`)
  }

  /* ─── ه‌) گزارش‌ها ─────────────────────────────────────── */

  if (request.writtenReport && rules.writtenReportFee > 0) {
    stack.add(
      "inspection-written-report",
      "گزارش کتبی مهر و امضا شده",
      "inspection",
      rules.writtenReportFee,
      "گزارش شماره‌دار با مهر و امضای کارشناس — قابل ارائه به فروشنده، خریدار بعدی یا مرجع حقوقی.",
      money(rules.writtenReportFee),
      "کارشناسی ← هزینه گزارش کتبی",
    )
    summary.push(`گزارش کتبی مهرشده: ${money(rules.writtenReportFee)}`)
  }

  if (request.photoReport) {
    if (rules.photoReportIncluded || rules.photoReportFee <= 0) {
      summary.push("گزارش تصویری: رایگان و در همه کارشناسی‌ها گنجانده شده است.")
    } else {
      stack.add(
        "inspection-photo-report",
        "گزارش تصویری مستند",
        "inspection",
        rules.photoReportFee,
        "عکس و ویدئوی زمان‌دار از تمام قطعات بدنه، موتور و داخل کابین — پیوست گزارش دیجیتال.",
        money(rules.photoReportFee),
        "کارشناسی ← هزینه گزارش تصویری",
      )
      summary.push(`گزارش تصویری: ${money(rules.photoReportFee)}`)
    }
  }

  /* ─── و) اعزام کارشناس ────────────────────────────────── */

  const distanceKm = Math.max(0, request.distanceKm || 0)
  const travel = expertTravelFee(rules, distanceKm)
  if (travel > 0) {
    const billableKm = Math.max(0, distanceKm - rules.freeTravelKm)
    stack.add(
      "inspection-travel",
      "اعزام کارشناس به محل",
      "inspection",
      travel,
      `تا ${rules.freeTravelKm} کیلومتر اعزام کارشناس رایگان است؛ ${Math.round(billableKm)} کیلومتر مازاد محاسبه شد.`,
      `${Math.round(billableKm)} کیلومتر × ${money(rules.travelPerKm)}`,
      "کارشناسی ← نرخ هر کیلومتر اعزام",
    )
    summary.push(`اعزام کارشناس: ${money(travel)} (${Math.round(billableKm)} کیلومتر مازاد بر شعاع رایگان)`)
  } else if (distanceKm > 0) {
    summary.push(`اعزام کارشناس: رایگان (داخل شعاع ${rules.freeTravelKm} کیلومتری).`)
  }

  /* ─── ز) ضرایب کلاس خودرو و نوع کارشناسی ──────────────── */

  const vehicleId: VehicleTypeId | null = request.vehicle ?? null
  const vehicleHit = lookupCoefficient(rules.vehicleClassCoefficients, vehicleId)
  if (vehicleHit.effective) {
    stack.multiply(
      "inspection-coef-vehicle",
      `کلاس خودرو در کارشناسی (${vehicleHit.label})`,
      vehicleHit.value,
      vehicleHit.entry?.help ?? "کلاس خودرو بر زمان و عمق کارشناسی اثر می‌گذارد.",
      `× ${vehicleHit.value}`,
      "کارشناسی ← ضرایب کلاس خودرو",
    )
    summary.push(`ضریب کلاس خودرو (${vehicleHit.label}): × ${vehicleHit.value}`)
  }

  if (type && type.coefficient !== 1) {
    stack.multiply(
      "inspection-coef-type",
      `ضریب نوع کارشناسی (${type.label})`,
      type.coefficient,
      type.description,
      `× ${type.coefficient}`,
      `کارشناسی ← انواع ← ${type.label} ← ضریب`,
    )
    summary.push(`ضریب ${type.label}: × ${type.coefficient}`)
  }

  /* ─── ح) رزرو فوری ────────────────────────────────────── */

  if (request.priorityInspection) {
    if (rules.priorityCoefficient !== 1) {
      stack.multiply(
        "inspection-priority-coef",
        "رزرو فوری کارشناس",
        rules.priorityCoefficient,
        "اعزام کارشناس در کمتر از ۲۴ ساعت، خارج از نوبت برنامه‌ریزی‌شده.",
        `× ${rules.priorityCoefficient}`,
        "کارشناسی ← ضریب رزرو فوری",
      )
    }
    if (rules.priorityFee > 0) {
      stack.add(
        "inspection-priority-fee",
        "هزینه ثابت فوریت",
        "inspection",
        rules.priorityFee,
        "جابه‌جایی برنامه کارشناس برای رسیدن به موعد فوری شما.",
        money(rules.priorityFee),
        "کارشناسی ← مبلغ ثابت رزرو فوری",
      )
    }
    summary.push("رزرو فوری: کارشناس در کمتر از ۲۴ ساعت اعزام می‌شود.")
  }

  /* ─── ط) آخر هفته، تعطیل، شب ──────────────────────────── */

  if (request.weekend && rules.weekendCoefficient !== 1) {
    stack.multiply(
      "inspection-weekend",
      "کارشناسی آخر هفته",
      rules.weekendCoefficient,
      "پنجشنبه و جمعه — بیشترین تقاضای بازدید خودرو در همین دو روز است.",
      `× ${rules.weekendCoefficient}`,
      "کارشناسی ← ضریب آخر هفته",
    )
    summary.push(`ضریب آخر هفته: × ${rules.weekendCoefficient}`)
  }

  if (request.holiday && rules.holidayCoefficient !== 1) {
    stack.multiply(
      "inspection-holiday",
      "کارشناسی در تعطیل رسمی",
      rules.holidayCoefficient,
      "تعطیل رسمی — اعزام کارشناس خارج از تقویم کاری.",
      `× ${rules.holidayCoefficient}`,
      "کارشناسی ← ضریب تعطیل رسمی",
    )
    summary.push(`ضریب تعطیل رسمی: × ${rules.holidayCoefficient}`)
  }

  if (request.night && rules.nightCoefficient !== 1) {
    stack.multiply(
      "inspection-night",
      "کارشناسی در ساعات شبانه",
      rules.nightCoefficient,
      "کارشناسی رنگ و بدنه در شب به نورافکن حرفه‌ای نیاز دارد و دقت آن از روز کمتر است؛ در صورت امکان روز را انتخاب کنید.",
      `× ${rules.nightCoefficient}`,
      "کارشناسی ← ضریب شب",
    )
    summary.push(`ضریب شب: × ${rules.nightCoefficient}`)
  }

  /* ─── ی) کف و سقف ─────────────────────────────────────── */

  let minApplied = false
  let maxApplied = false

  if (rules.minFee > 0 && stack.total < rules.minFee) {
    stack.setTo(
      "inspection-min",
      "حداقل کارمزد کارشناسی",
      "floor",
      rules.minFee,
      `مبلغ محاسبه‌شده کمتر از حداقل کارمزد کارشناسی بود، پس به ${money(rules.minFee)} رسانده شد.`,
      money(rules.minFee),
      "کارشناسی ← حداقل کارمزد",
    )
    minApplied = true
  }

  if (rules.maxFee > 0 && stack.total > rules.maxFee) {
    stack.setTo(
      "inspection-max",
      "سقف کارمزد کارشناسی",
      "cap",
      rules.maxFee,
      `مبلغ محاسبه‌شده از سقف کارمزد کارشناسی بیشتر بود، پس به ${money(rules.maxFee)} کاهش یافت.`,
      money(rules.maxFee),
      "کارشناسی ← سقف کارمزد",
    )
    maxApplied = true
  }

  summary.push(`جمع کارشناسی: ${money(stack.total)}`)

  return {
    applies: true,
    total: stack.total,
    layers: stack.layers,
    summary,
    type,
    valueBracket: bracket,
    durationMinutes: type?.durationMinutes ?? 60,
    checkpoints: type?.checkpoints ?? 0,
    minApplied,
    maxApplied,
  }
}

/* ═══════════════════════════════════════════════════════════════════
   تخفیف بسته — وقتی حمل و کارشناسی با هم سفارش داده می‌شوند
   ═══════════════════════════════════════════════════════════════════ */

export type BundleDiscountResult = {
  /** مبلغ تخفیف به‌صورت عدد مثبت */
  amount: Money
  explain: string
  /** مبنایی که درصد روی آن اعمال شد */
  base: Money
  capped: boolean
}

/**
 * محاسبه تخفیف بسته «حمل + کارشناسی».
 *
 * @param rules            قواعد کارشناسی
 * @param transportTotal   جمع بخش حمل
 * @param inspectionTotal  جمع بخش کارشناسی
 * @param currency         واحد پول
 */
export function calculateBundleDiscount(
  rules: InspectionRules,
  transportTotal: Money,
  inspectionTotal: Money,
  currency = "تومان",
): BundleDiscountResult {
  const none: BundleDiscountResult = { amount: 0, explain: "", base: 0, capped: false }

  if (!rules.enabled) return none
  if (rules.bundleDiscountPercent <= 0) return none
  // تخفیف بسته فقط وقتی معنا دارد که هر دو بخش واقعاً وجود داشته باشند
  if (transportTotal <= 0 || inspectionTotal <= 0) return none

  const money = (n: number) => formatMoney(n, currency)
  const base = rules.bundleDiscountTarget === "total" ? transportTotal + inspectionTotal : inspectionTotal

  let amount = Math.round((base * rules.bundleDiscountPercent) / 100)
  let capped = false

  if (rules.bundleDiscountMax > 0 && amount > rules.bundleDiscountMax) {
    amount = rules.bundleDiscountMax
    capped = true
  }

  if (amount <= 0) return none

  const target = rules.bundleDiscountTarget === "total" ? "کل سفارش" : "کارمزد کارشناسی"
  const explain =
    `چون حمل و کارشناسی را با هم سفارش داده‌اید، کارشناس و کفی در یک اعزام به محل می‌روند. ` +
    `${rules.bundleDiscountPercent}٪ از ${target} (${money(base)}) به‌عنوان تخفیف بسته کم شد` +
    (capped ? ` — تا سقف ${money(rules.bundleDiscountMax)}.` : ".")

  return { amount, explain, base, capped }
}

/* ═══════════════════════════════════════════════════════════════════
   بررسی سلامت تنظیمات کارشناسی — برای اعتبارسنج پنل
   ═══════════════════════════════════════════════════════════════════ */

export function checkInspection(rules: InspectionRules): string[] {
  const issues: string[] = []

  if (!rules.enabled) {
    issues.push("سرویس کارشناسی خاموش است؛ سرویس «همراه با کارشناس» فقط هزینه حمل را نشان می‌دهد.")
    return issues
  }

  if (rules.baseFee <= 0) {
    issues.push("کارمزد پایه کارشناسی صفر است؛ کارشناسی عملاً رایگان محاسبه می‌شود.")
  }
  if (rules.minFee > 0 && rules.maxFee > 0 && rules.minFee > rules.maxFee) {
    issues.push("حداقل کارمزد کارشناسی از سقف آن بیشتر است.")
  }

  const active = rules.types.filter((t) => t.enabled)
  if (active.length === 0) {
    issues.push("هیچ نوع کارشناسی فعالی وجود ندارد. حداقل یکی را روشن کنید.")
  }

  const seen = new Set<string>()
  for (const t of rules.types) {
    if (seen.has(t.id)) issues.push(`نوع کارشناسی «${t.id}» تکراری است.`)
    seen.add(t.id)
    if (!t.label.trim()) issues.push(`نوع کارشناسی «${t.id}» نام فارسی ندارد.`)
    if (!t.description.trim()) issues.push(`نوع کارشناسی «${t.label}» توضیح ندارد.`)
    if (t.coefficient <= 0) issues.push(`ضریب نوع کارشناسی «${t.label}» باید بزرگ‌تر از صفر باشد.`)
    if (t.surcharge < 0) issues.push(`مبلغ اضافه نوع کارشناسی «${t.label}» منفی است.`)
    if (t.durationMinutes <= 0) issues.push(`مدت کارشناسی «${t.label}» صفر است.`)
  }

  const brackets = rules.valueBrackets.filter((b) => b.enabled).sort((a, b) => a.fromValue - b.fromValue)
  for (let i = 0; i < brackets.length - 1; i++) {
    const cur = brackets[i]
    const next = brackets[i + 1]
    if (cur.toValue == null) {
      issues.push(`پله ارزش «${cur.label}» باز است ولی آخرین پله نیست.`)
    } else if (cur.toValue > next.fromValue) {
      issues.push(`پله‌های ارزش «${cur.label}» و «${next.label}» روی هم افتاده‌اند.`)
    } else if (cur.toValue < next.fromValue) {
      issues.push(`بین پله‌های ارزش «${cur.label}» و «${next.label}» فاصله خالی وجود دارد.`)
    }
  }

  for (const b of rules.valueBrackets) {
    if (b.percentOfValue < 0) issues.push(`درصد ارزش در پله «${b.label}» منفی است.`)
    if (b.percentOfValue > 5) {
      issues.push(`درصد ارزش در پله «${b.label}» برابر ${b.percentOfValue}٪ است — برای کارشناسی بسیار بالاست. مطمئنید؟`)
    }
  }

  for (const [label, value] of [
    ["ضریب رزرو فوری", rules.priorityCoefficient],
    ["ضریب آخر هفته", rules.weekendCoefficient],
    ["ضریب تعطیل رسمی", rules.holidayCoefficient],
    ["ضریب شب", rules.nightCoefficient],
  ] as const) {
    if (value <= 0) issues.push(`${label} در کارشناسی باید بزرگ‌تر از صفر باشد. (۱ یعنی بی‌اثر)`)
    else if (value > 2) issues.push(`${label} در کارشناسی برابر ${value} است — بیش از دو برابر شدن کارمزد. مطمئنید؟`)
  }

  if (rules.bundleDiscountPercent < 0 || rules.bundleDiscountPercent > 60) {
    issues.push("درصد تخفیف بسته باید بین ۰ تا ۶۰ باشد.")
  }
  if (rules.travelPerKm > 0 && rules.freeTravelKm < 0) {
    issues.push("شعاع رایگان اعزام کارشناس منفی است.")
  }

  const vehicleActive = rules.vehicleClassCoefficients.filter((c) => c.enabled)
  if (vehicleActive.length === 0) {
    issues.push("هیچ ضریب کلاس خودرویی برای کارشناسی فعال نیست؛ همه خودروها یکسان قیمت می‌خورند.")
  }

  return issues
}
