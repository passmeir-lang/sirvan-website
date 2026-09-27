/**
 * pricing/waybill.ts — قواعد بارنامه (فاز ۷)
 * ════════════════════════════════════════════════
 * تنها مسئولیت: محاسبه هزینه صدور بارنامه.
 *
 * سه روش قابل انتخاب از پنل:
 *   • fixed      — مبلغ ثابت
 *   • percentage — درصدی از مبلغ حمل
 *   • per_km     — به‌ازای هر کیلومتر
 * و در هر سه حالت: حداقل، سقف و امکان جایگزینی دستی توسط اپراتور.
 */

import type { Money, WaybillRules } from "./types"

export type WaybillResult = {
  amount: Money
  explain: string
  rawAmount: Money
  minApplied: boolean
  maxApplied: boolean
  overridden: boolean
}

export const waybillModeLabels: Record<WaybillRules["mode"], string> = {
  fixed: "مبلغ ثابت",
  percentage: "درصدی از مبلغ حمل",
  per_km: "به‌ازای هر کیلومتر",
}

/**
 * محاسبه بارنامه.
 *
 * @param rules       قواعد بارنامه از پیکربندی
 * @param haulSubtotal مبلغ حمل (پایه + مسافت) — مبنای حالت درصدی
 * @param distanceKm  مسافت — مبنای حالت کیلومتری
 * @param intercity   سفر بین‌شهری است؟
 * @param applies     آیا سرویس انتخابی بارنامه دارد؟
 * @param manualOverride مبلغ دستی اپراتور — اگر داده شود جایگزین همه محاسبات می‌شود
 */
export function calculateWaybill(
  rules: WaybillRules,
  haulSubtotal: Money,
  distanceKm: number,
  intercity: boolean,
  applies = true,
  manualOverride?: number | null,
): WaybillResult {
  if (manualOverride != null && Number.isFinite(manualOverride) && manualOverride >= 0) {
    return {
      amount: Math.round(manualOverride),
      explain: `مبلغ بارنامه به‌صورت دستی روی ${fmt(manualOverride)} تومان تنظیم شد.`,
      rawAmount: Math.round(manualOverride),
      minApplied: false,
      maxApplied: false,
      overridden: true,
    }
  }

  const off = (explain: string): WaybillResult => ({
    amount: 0,
    explain,
    rawAmount: 0,
    minApplied: false,
    maxApplied: false,
    overridden: false,
  })

  if (!rules.enabled) return off("صدور بارنامه غیرفعال است.")
  if (!applies) return off("برای این سرویس بارنامه صادر نمی‌شود.")
  if (rules.intercityOnly && !intercity) {
    return off("بارنامه فقط برای سفرهای بین‌شهری صادر می‌شود.")
  }

  let rawAmount = 0
  let basis = ""

  switch (rules.mode) {
    case "percentage":
      rawAmount = Math.round((haulSubtotal * rules.percent) / 100)
      basis = `${rules.percent}٪ از مبلغ حمل (${fmt(haulSubtotal)} تومان)`
      break
    case "per_km":
      rawAmount = Math.round(distanceKm * rules.perKm)
      basis = `${Math.round(distanceKm)} کیلومتر × ${fmt(rules.perKm)} تومان`
      break
    case "fixed":
    default:
      rawAmount = Math.round(rules.fixedAmount)
      basis = `مبلغ ثابت ${fmt(rules.fixedAmount)} تومان`
      break
  }

  let amount = rawAmount
  let minApplied = false
  let maxApplied = false

  if (rules.minAmount > 0 && amount < rules.minAmount) {
    amount = rules.minAmount
    minApplied = true
  }
  if (rules.maxAmount > 0 && amount > rules.maxAmount) {
    amount = rules.maxAmount
    maxApplied = true
  }

  const parts = [basis]
  if (minApplied)
    parts.push(`کمتر از حداقل بود، به ${fmt(rules.minAmount)} تومان افزایش یافت`)
  if (maxApplied)
    parts.push(`بیشتر از سقف بود، به ${fmt(rules.maxAmount)} تومان کاهش یافت`)

  return {
    amount,
    explain: parts.join(" ← "),
    rawAmount,
    minApplied,
    maxApplied,
    overridden: false,
  }
}

function fmt(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}
