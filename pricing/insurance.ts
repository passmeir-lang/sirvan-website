/**
 * pricing/insurance.ts — قواعد بیمه حمل (فاز ۶)
 * ═══════════════════════════════════════════════════
 * تنها مسئولیت: محاسبه مبلغ بیمه از روی ارزش خودرو.
 *
 * هیچ درصدی در کد ثابت نیست — همه از پنل مدیریت تعیین می‌شوند.
 *
 * منطق ساده و قابل توضیح به مشتری:
 *   ۱) پله‌ای که ارزش خودرو در آن می‌افتد پیدا می‌شود
 *   ۲) درصد آن پله روی ارزش خودرو اعمال می‌شود
 *   ۳) اگر کمتر از حداقل شد → حداقل؛ اگر بیشتر از سقف شد → سقف
 */

import type { InsuranceBracket, InsuranceRules, Money } from "./types"

export type InsuranceResult = {
  /** مبلغ نهایی بیمه */
  amount: Money
  /** پله انتخاب‌شده */
  bracket?: InsuranceBracket
  /** متن توضیح فارسی */
  explain: string
  /** محاسبه خام پیش از حداقل/سقف */
  rawAmount: Money
  minApplied: boolean
  maxApplied: boolean
}

const OFF: InsuranceResult = {
  amount: 0,
  explain: "بیمه حمل غیرفعال است.",
  rawAmount: 0,
  minApplied: false,
  maxApplied: false,
}

/** پله مربوط به یک ارزش خودرو را پیدا می‌کند */
export function findInsuranceBracket(
  rules: InsuranceRules,
  vehicleValue: number,
): InsuranceBracket | undefined {
  return rules.brackets
    .filter((b) => b.enabled)
    .sort((a, b) => a.fromValue - b.fromValue)
    .find(
      (b) =>
        vehicleValue >= b.fromValue && (b.toValue == null || vehicleValue < b.toValue),
    )
}

/**
 * محاسبه بیمه.
 *
 * @param rules        قواعد بیمه از پیکربندی
 * @param vehicleValue ارزش خودرو به تومان — اگر مشخص نباشد مبلغ پیش‌فرض اعمال می‌شود
 * @param applies      آیا سرویس انتخابی اصلاً بیمه دارد؟
 */
export function calculateInsurance(
  rules: InsuranceRules,
  vehicleValue: number | null | undefined,
  applies = true,
): InsuranceResult {
  if (!rules.enabled) return OFF
  if (!applies) {
    return { ...OFF, explain: "برای این سرویس بیمه حمل صادر نمی‌شود." }
  }

  if (vehicleValue == null || !Number.isFinite(vehicleValue) || vehicleValue <= 0) {
    return {
      amount: Math.max(0, Math.round(rules.defaultFee)),
      explain: `ارزش خودرو اعلام نشده؛ مبلغ پیش‌فرض بیمه (${fmt(rules.defaultFee)} تومان) اعمال شد.`,
      rawAmount: rules.defaultFee,
      minApplied: false,
      maxApplied: false,
    }
  }

  const bracket = findInsuranceBracket(rules, vehicleValue)
  if (!bracket) {
    return {
      amount: Math.max(0, Math.round(rules.defaultFee)),
      explain:
        `برای ارزش ${fmt(vehicleValue)} تومان هیچ پله‌ای تعریف نشده؛ ` +
        `مبلغ پیش‌فرض اعمال شد. در بخش «بیمه» یک پله مناسب اضافه کنید.`,
      rawAmount: rules.defaultFee,
      minApplied: false,
      maxApplied: false,
    }
  }

  const rawAmount = Math.round((vehicleValue * bracket.percent) / 100)
  let amount = rawAmount
  let minApplied = false
  let maxApplied = false

  if (bracket.minFee > 0 && amount < bracket.minFee) {
    amount = bracket.minFee
    minApplied = true
  }
  if (bracket.maxFee > 0 && amount > bracket.maxFee) {
    amount = bracket.maxFee
    maxApplied = true
  }

  const parts = [
    `پله «${bracket.label}» با نرخ ${bracket.percent}٪`,
    `${fmt(vehicleValue)} × ${bracket.percent}٪ = ${fmt(rawAmount)} تومان`,
  ]
  if (minApplied)
    parts.push(`کمتر از حداقل بود، به ${fmt(bracket.minFee)} تومان افزایش یافت`)
  if (maxApplied)
    parts.push(`بیشتر از سقف بود، به ${fmt(bracket.maxFee)} تومان کاهش یافت`)

  return {
    amount,
    bracket,
    explain: parts.join(" ← "),
    rawAmount,
    minApplied,
    maxApplied,
  }
}

/** بررسی سلامت پله‌های بیمه */
export function checkInsuranceCoverage(rules: InsuranceRules): string[] {
  const issues: string[] = []
  const active = rules.brackets
    .filter((b) => b.enabled)
    .sort((a, b) => a.fromValue - b.fromValue)
  if (rules.enabled && active.length === 0) {
    issues.push("بیمه فعال است ولی هیچ پله‌ای تعریف نشده است.")
    return issues
  }
  if (active.length > 0 && active[0].fromValue > 0) {
    issues.push("پله اول بیمه از صفر شروع نمی‌شود؛ خودروهای کم‌ارزش پوشش داده نمی‌شوند.")
  }
  for (let i = 0; i < active.length - 1; i++) {
    const cur = active[i]
    const next = active[i + 1]
    if (cur.toValue == null) {
      issues.push(`پله «${cur.label}» باز است ولی آخرین پله نیست.`)
    } else if (cur.toValue > next.fromValue) {
      issues.push(`پله‌های «${cur.label}» و «${next.label}» روی هم افتاده‌اند.`)
    } else if (cur.toValue < next.fromValue) {
      issues.push(`بین پله‌های «${cur.label}» و «${next.label}» فاصله خالی وجود دارد.`)
    }
  }
  if (active.length > 0 && active[active.length - 1].toValue != null) {
    issues.push("آخرین پله بیمه سقف دارد؛ خودروهای گران‌تر پوشش داده نمی‌شوند.")
  }
  return issues
}

function fmt(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}
