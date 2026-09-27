/**
 * pricing/format.ts — نمایش اعداد و مبالغ
 * ═════════════════════════════════════════════
 * تنها مسئولیت: تبدیل عدد به متن قابل خواندن فارسی و برعکس.
 * هیچ منطق قیمت‌گذاری اینجا نیست.
 */

import type { Money, RoundingMode } from "./types"

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"]

/** ۱۲۳۴ → ۱۲۳۴ (ارقام فارسی) */
export function toFaDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)])
}

/** ۱۲۳۴ → 1234 (ارقام انگلیسی) — برای خواندن ورودی کاربر */
export function toEnDigits(input: string): string {
  return input
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
}

/** جداکننده هزارگان: 1234567 → "1,234,567" */
export function groupDigits(value: number): string {
  const neg = value < 0
  const s = Math.abs(Math.round(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return neg ? `-${s}` : s
}

/** مبلغ کامل: "1,250,000 تومان" */
export function formatMoney(value: Money, currency = "تومان"): string {
  return `${groupDigits(value)} ${currency}`
}

/** مبلغ کوتاه و خوانا برای مدیر: "۱٫۲ میلیون" / "۴۵۰ هزار" */
export function formatMoneyShort(value: Money, currency = "تومان"): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000)} میلیارد ${currency}`
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)} میلیون ${currency}`
  if (abs >= 1_000) return `${trim(value / 1_000)} هزار ${currency}`
  return `${groupDigits(value)} ${currency}`
}

function trim(n: number): string {
  const r = Math.round(n * 10) / 10
  return Number.isInteger(r) ? String(r) : r.toFixed(1)
}

/** بازه قیمت: "۱۸ تا ۲۰ میلیون تومان" */
export function formatRange(low: Money, high: Money, currency = "تومان"): string {
  if (low === high) return formatMoney(low, currency)
  return `${groupDigits(low)} تا ${groupDigits(high)} ${currency}`
}

/** ضریب را به درصد خوانا تبدیل می‌کند: 1.25 → "+۲۵٪"، 0.9 → "−۱۰٪" */
export function formatMultiplierAsPercent(m: number): string {
  const pct = Math.round((m - 1) * 1000) / 10
  if (pct === 0) return "بدون تغییر"
  return pct > 0 ? `+${pct}٪` : `−${Math.abs(pct)}٪`
}

/** دقیقه → "۱ ساعت و ۲۰ دقیقه" */
export function formatMinutes(total: number): string {
  const mins = Math.max(0, Math.round(total))
  if (mins < 60) return `${mins} دقیقه`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h} ساعت` : `${h} ساعت و ${m} دقیقه`
}

/**
 * گرد کردن مبلغ طبق تنظیمات مدیر.
 * مثال: roundTo=50000 و mode="nearest" → 1,237,000 → 1,250,000
 */
export function roundMoney(
  value: Money,
  roundTo: Money,
  mode: RoundingMode = "nearest",
): Money {
  if (!roundTo || roundTo <= 0) return Math.round(value)
  const q = value / roundTo
  const r = mode === "up" ? Math.ceil(q) : mode === "down" ? Math.floor(q) : Math.round(q)
  return r * roundTo
}

/** پاک‌سازی ورودی عددی کاربر: "۱٬۲۵۰٬۰۰۰ تومان" → 1250000 */
export function parseMoneyInput(raw: string): number {
  const cleaned = toEnDigits(String(raw)).replace(/[^\d.-]/g, "")
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : 0
}

/* ──────────────────────────────────────────────────────
   چسباندن اجزای فرمول با علامت درست
   ──────────────────────────────────────────────────────
   پیش از این، اجزای فرمول فقط با یک فاصله به هم می‌چسبیدند و
   نتیجه چیزی مانند «هزینه پایه یدک‌کش هزینه مسیر» می‌شد که نه
   شبیه فرمول است و نه خواندنش برای مشتری روشن. قاعده ۱۱
   می‌گوید فرمول نمایش‌داده‌شده باید دقیقاً همان محاسبه را نشان
   دهد؛ پس بین اجزا «+» گذاشته می‌شود.

   استثنا: اجزایی که خودشان با علامت شروع می‌شوند — مانند
   «− تخفیف رزرو» یا «× تعدیل کلی» — علامت خودشان حفط می‌شود،
   وگرنه چیزی مانند «+ − تخفیف» درمی‌آمد.
*/
const FORMULA_OPERATORS = ["+", "−", "-", "×", "÷"]

export function joinFormulaParts(parts: string[]): string {
  return parts
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .reduce((acc, part, index) => {
      if (index === 0) return part
      const hasOperator = FORMULA_OPERATORS.some((op) => part.startsWith(op))
      return hasOperator ? `${acc} ${part}` : `${acc} + ${part}`
    }, "")
}
