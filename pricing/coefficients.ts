/**
 * pricing/coefficients.ts — جدول‌های ضریب
 * ══════════════════════════════════════════
 * تنها مسئولیت: پیدا کردن مقدار یک ضریب از روی شناسه آن.
 *
 * مدیر می‌تواند از پنل هر ضریب را خاموش کند یا مقدارش را عوض کند،
 * یا ردیف جدیدی اضافه کند — بدون دست زدن به کد (فاز ۱۳).
 * ضریب خاموش = ۱ (بی‌اثر).
 */

import type { CoefficientEntry, CoefficientTables, Multiplier } from "./types"

export type CoefficientHit = {
  value: Multiplier
  entry?: CoefficientEntry
  label: string
  /** آیا واقعاً روی قیمت اثر می‌گذارد؟ (۱ یعنی بی‌اثر) */
  effective: boolean
}

const NEUTRAL: CoefficientHit = { value: 1, label: "بدون ضریب", effective: false }

/** جست‌وجوی یک ضریب در یک جدول */
export function lookupCoefficient(
  table: CoefficientEntry[],
  id: string | null | undefined,
): CoefficientHit {
  if (!id) return NEUTRAL
  const entry = table.find((e) => e.id === id)
  if (!entry) return { ...NEUTRAL, label: `ضریب «${id}» تعریف نشده` }
  if (!entry.enabled)
    return { value: 1, entry, label: `${entry.label} (غیرفعال)`, effective: false }
  const value = Number.isFinite(entry.value) && entry.value > 0 ? entry.value : 1
  return { value, entry, label: entry.label, effective: value !== 1 }
}

export function vehicleCoefficient(
  tables: CoefficientTables,
  id: string | null | undefined,
): CoefficientHit {
  return lookupCoefficient(tables.vehicle, id)
}

export function conditionCoefficient(
  tables: CoefficientTables,
  id: string | null | undefined,
): CoefficientHit {
  return lookupCoefficient(tables.condition, id)
}

export function timingCoefficient(
  tables: CoefficientTables,
  id: string | null | undefined,
): CoefficientHit {
  return lookupCoefficient(tables.timing, id)
}

/** فهرست گزینه‌های فعال برای نمایش در فرم برآورد */
export function activeOptions(table: CoefficientEntry[]): CoefficientEntry[] {
  return table.filter((e) => e.enabled)
}

/** تبدیل ضریب به متن فارسی قابل فهم: ۱٫۲۵ ← «۲۵٪ گران‌تر» */
export function describeMultiplier(value: Multiplier): string {
  if (!Number.isFinite(value) || value === 1) return "بدون تغییر"
  const pct = Math.round(Math.abs(value - 1) * 100)
  return value > 1 ? `${pct}٪ گران‌تر` : `${pct}٪ ارزان‌تر`
}

/** بررسی سلامت جدول‌های ضریب */
export function checkCoefficients(tables: CoefficientTables): string[] {
  const issues: string[] = []
  const check = (name: string, table: CoefficientEntry[]) => {
    if (table.filter((e) => e.enabled).length === 0) {
      issues.push(`جدول ضرایب «${name}» هیچ گزینه فعالی ندارد.`)
    }
    const seen = new Set<string>()
    for (const e of table) {
      if (seen.has(e.id)) issues.push(`در جدول «${name}» شناسه «${e.id}» تکراری است.`)
      seen.add(e.id)
      if (!Number.isFinite(e.value) || e.value <= 0) {
        issues.push(`ضریب «${e.label}» در جدول «${name}» باید عددی بزرگ‌تر از صفر باشد.`)
      }
      if (e.value > 3) {
        issues.push(
          `ضریب «${e.label}» برابر ${e.value} است — یعنی قیمت بیش از ۳ برابر می‌شود. مطمئنید؟`,
        )
      }
      if (!e.help?.trim()) {
        issues.push(`ضریب «${e.label}» متن راهنما ندارد.`)
      }
    }
  }
  check("نوع خودرو", tables.vehicle)
  check("وضعیت خودرو", tables.condition)
  check("زمان‌بندی", tables.timing)
  return issues
}
