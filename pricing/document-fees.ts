/**
 * pricing/document-fees.ts — بارنامه و بیمه‌نامه بر پایه ارزش خودرو
 * ══════════════════════════════════════════════════════════════
 * تنها مسئولیت: تبدیل ارزش خودرو به مبلغ اسناد حمل.
 *
 * قاعده مالک: هر ۱ میلیارد تومان ارزش خودرو ← ۵۰۰ هزار تومان.
 *
 * دو نکته جدی:
 *   ۱) هیچ عددی اینجا ثابت نیست؛ پله، مبلغ هر پله، حداقل، سقف و روش
 *      گرد کردن پله همه از پنل می‌آیند.
 *   ۲) این ردیف جایگزین دو ردیف قدیمی «بیمه» و «بارنامه» می‌شود، نه
 *      علاوه بر آن‌ها — وگرنه هزینه اسناد دو بار حساب می‌شد.
 */

import type { DocumentFeeRules, Money, ServiceDefinition } from "./types"

export type DocumentFeeResult = {
  /** مبلغ نهایی */
  amount: Money
  /** تعداد پله‌های محاسبه‌شده */
  steps: number
  /** ارزشی که مبنای محاسبه شد */
  vehicleValue: Money
  /** ارزش پیش‌فرض استفاده شد؟ (مشتری ارزش را اعلام نکرده بود) */
  usedDefaultValue: boolean
  explain: string
  rawAmount: Money
  minApplied: boolean
  maxApplied: boolean
}

const DEFAULT_STEP = 1_000_000_000

function off(explain: string): DocumentFeeResult {
  return {
    amount: 0,
    steps: 0,
    vehicleValue: 0,
    usedDefaultValue: false,
    explain,
    rawAmount: 0,
    minApplied: false,
    maxApplied: false,
  }
}

/** آیا این سرویس اسناد حمل می‌گیرد؟ (همان دو پرچم قدیمی سرویس) */
export function serviceTakesDocuments(service: ServiceDefinition): boolean {
  return service.waybillApplies === true || service.insuranceApplies === true
}

/**
 * آیا این قاعده برای این سفر فعال است؟ (برای قدم «ارزش خودرو» فرم)
 *
 * قانون کسب‌وکار: بارنامه و بیمه‌نامه فقط برای سفر واقعاً بین‌شهری صادر
 * می‌شود. «بین‌شهری» را مختصات مبدأ و مقصد تعیین می‌کند
 * (pricing/trip-scope.ts)، نه نام سرویس انتخاب‌شده. پارامتر intercity
 * اجباری است تا هیچ فراخوانی آن را فراموش نکند.
 */
export function documentFeesApply(
  rules: DocumentFeeRules,
  service: ServiceDefinition | null | undefined,
  intercity: boolean,
): boolean {
  if (!intercity) return false
  if (!rules?.enabled) return false
  if (!service) return false
  return serviceTakesDocuments(service)
}

/** آیا دو ردیف قدیمی بیمه/بارنامه باید خاموش بمانند؟ */
export function documentFeesReplaceLegacy(rules: DocumentFeeRules): boolean {
  return rules?.enabled === true && rules.replacesInsuranceAndWaybill === true
}

/**
 * محاسبه مبلغ بارنامه و بیمه‌نامه.
 *
 * @param rules        قواعد از پیکربندی
 * @param vehicleValue ارزش خودرو به تومان — null یعنی اعلام نشده
 * @param applies      آیا سرویس انتخابی اسناد حمل دارد؟
 */
export function calculateDocumentFees(
  rules: DocumentFeeRules,
  vehicleValue: number | null | undefined,
  applies = true,
): DocumentFeeResult {
  if (!rules?.enabled) return off("بارنامه و بیمه‌نامه غیرفعال است.")
  if (!applies) return off("برای این سرویس بارنامه و بیمه‌نامه صادر نمی‌شود.")

  const step = rules.valueStep > 0 ? Math.round(rules.valueStep) : DEFAULT_STEP
  const fee = Math.max(0, Math.round(rules.feePerStep))

  const declared =
    vehicleValue != null && Number.isFinite(vehicleValue) && vehicleValue > 0
  const usedDefaultValue = !declared
  const value = declared
    ? Math.round(vehicleValue as number)
    : Math.max(0, Math.round(rules.defaultVehicleValue))

  if (value <= 0) {
    return off("ارزش خودرو اعلام نشده و ارزش پیش‌فرض هم صفر است.")
  }

  const exactSteps = value / step
  const steps =
    rules.stepRounding === "proportional"
      ? exactSteps
      : Math.max(1, Math.ceil(exactSteps))

  const rawAmount = Math.round(steps * fee)
  let amount = rawAmount
  let minApplied = false
  let maxApplied = false

  if (rules.minAmount > 0 && amount < rules.minAmount) {
    amount = Math.round(rules.minAmount)
    minApplied = true
  }
  if (rules.maxAmount > 0 && amount > rules.maxAmount) {
    amount = Math.round(rules.maxAmount)
    maxApplied = true
  }

  const parts = [
    `ارزش خودرو ${fmt(value)} تومان`,
    `هر ${fmt(step)} تومان ارزش ← ${fmt(fee)} تومان`,
    `${trimSteps(steps)} پله × ${fmt(fee)} = ${fmt(rawAmount)} تومان`,
  ]
  if (usedDefaultValue) {
    parts.unshift("ارزش خودرو اعلام نشده؛ ارزش پیش‌فرض مبنا قرار گرفت")
  }
  if (minApplied) parts.push(`کمتر از حداقل بود، به ${fmt(amount)} تومان رسید`)
  if (maxApplied) parts.push(`بیشتر از سقف بود، به ${fmt(amount)} تومان کاهش یافت`)

  return {
    amount,
    steps,
    vehicleValue: value,
    usedDefaultValue,
    explain: parts.join(" ← "),
    rawAmount,
    minApplied,
    maxApplied,
  }
}

/** جمله کوتاه توضیح قاعده — برای فرم برآورد و صفحه تعرفه‌ها */
export function describeDocumentFeeRule(rules: DocumentFeeRules): string {
  if (!rules?.enabled) return ""
  const step = rules.valueStep > 0 ? rules.valueStep : DEFAULT_STEP
  return `بارنامه و بیمه‌نامه بر پایه ارزش خودرو محاسبه می‌شود: هر ${fmt(step)} تومان ارزش، ${fmt(rules.feePerStep)} تومان.`
}

/** بررسی سلامت قواعد — مصرف در validator */
export function checkDocumentFees(rules: DocumentFeeRules): string[] {
  const issues: string[] = []
  if (!rules) return ["بخش بارنامه و بیمه‌نامه در پیکربندی وجود ندارد."]
  if (!rules.enabled) return issues
  if (rules.valueStep <= 0) {
    issues.push("پله ارزش خودرو باید بزرگ‌تر از صفر باشد.")
  }
  if (rules.feePerStep <= 0) {
    issues.push(
      "مبلغ هر پله بارنامه و بیمه‌نامه صفر است؛ یعنی عملاً هیچ مبلغی اضافه نمی‌شود.",
    )
  }
  if (rules.maxAmount > 0 && rules.minAmount > rules.maxAmount) {
    issues.push("حداقل بارنامه و بیمه‌نامه از سقف آن بیشتر است.")
  }
  if (rules.defaultVehicleValue <= 0) {
    issues.push(
      "ارزش پیش‌فرض خودرو صفر است؛ اگر مشتری ارزش را اعلام نکند مبلغ صفر می‌شود.",
    )
  }
  return issues
}

function trimSteps(steps: number): string {
  const rounded = Math.round(steps * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2)
}

function fmt(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}
