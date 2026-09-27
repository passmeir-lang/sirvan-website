/**
 * pricing/distance.ts — محاسبه هزینه مسافت بر اساس پله‌ها
 * ══════════════════════════════════════════════════════════
 * تنها مسئولیت: تبدیل «کیلومتر» به «تومان».
 *
 * روش پله‌ای (مثل قبض برق): هر کیلومتر با نرخ پله خودش حساب می‌شود.
 * مثال برای ۶۰ کیلومتر:
 *   ۲۰ کیلومتر اول  × ۴۳٬۰۰۰
 *   ۳۰ کیلومتر بعدی × ۳۸٬۰۰۰
 *   ۱۰ کیلومتر آخر  × ۳۲٬۰۰۰
 * این روش جایگزین منطق قدیمی «ضریب مسیر بلند» شده و برای مدیر قابل دیدن است.
 */

import type { DistanceBand, Money } from "./types"

export type DistanceSegment = {
  bandId: string
  label: string
  km: number
  perKm: Money
  amount: Money
}

export type DistanceResult = {
  total: Money
  segments: DistanceSegment[]
  /** متن خوانا: «۲۰ کە × ۴۳٬۰۰۰ + ۳۰ کە × ۳۸٬۰۰۰» */
  breakdownText: string
  /** نرخ موثر متوسط هر کیلومتر */
  effectivePerKm: Money
}

/** مرتب‌سازی و پاک‌سازی پله‌ها — فقط پله‌های فعال، مرتب بر اساس شروع */
export function sortBands(bands: DistanceBand[]): DistanceBand[] {
  return bands.filter((b) => b.enabled).sort((a, b) => a.fromKm - b.fromKm)
}

/**
 * محاسبه هزینه مسافت.
 *
 * @param bands        پله‌های مسافت از پیکربندی
 * @param distanceKm   مسافت کل
 * @param overridePerKm اگر سرویس نرخ مخصوص خودش را دارد، پله‌ها نادیده گرفته می‌شوند
 */
export function calculateDistancePrice(
  bands: DistanceBand[],
  distanceKm: number,
  overridePerKm?: Money | null,
): DistanceResult {
  const km = Math.max(0, distanceKm)

  if (km === 0) {
    return { total: 0, segments: [], breakdownText: "بدون جابه‌جایی", effectivePerKm: 0 }
  }

  // حالت ساده: سرویس نرخ ثابت خودش را دارد
  if (overridePerKm != null && overridePerKm > 0) {
    const amount = Math.round(km * overridePerKm)
    return {
      total: amount,
      segments: [
        {
          bandId: "service-rate",
          label: "نرخ مخصوص سرویس",
          km,
          perKm: overridePerKm,
          amount,
        },
      ],
      breakdownText: `${round1(km)} کیلومتر × ${fmt(overridePerKm)}`,
      effectivePerKm: overridePerKm,
    }
  }

  const active = sortBands(bands)
  if (active.length === 0) {
    return {
      total: 0,
      segments: [],
      breakdownText: "هیچ پله مسافتی فعال نیست",
      effectivePerKm: 0,
    }
  }

  const segments: DistanceSegment[] = []
  let remaining = km
  let cursor = 0

  for (const band of active) {
    if (remaining <= 0) break
    const bandStart = Math.max(band.fromKm, cursor)
    const bandEnd = band.toKm == null ? Infinity : band.toKm
    if (bandEnd <= cursor) continue

    const span = Math.min(bandEnd - bandStart, remaining)
    if (span <= 0) continue

    const amount = Math.round(span * band.perKm)
    segments.push({
      bandId: band.id,
      label: band.label,
      km: span,
      perKm: band.perKm,
      amount,
    })
    remaining -= span
    cursor = bandStart + span
  }

  // اگر مسافت از آخرین پله فراتر رفت و پله «به بالا» وجود نداشت، با نرخ آخرین پله ادامه می‌دهیم
  if (remaining > 0) {
    const last = active[active.length - 1]
    const amount = Math.round(remaining * last.perKm)
    segments.push({
      bandId: last.id,
      label: `${last.label} (ادامه)`,
      km: remaining,
      perKm: last.perKm,
      amount,
    })
  }

  const total = segments.reduce((sum, s) => sum + s.amount, 0)
  return {
    total,
    segments,
    breakdownText: segments
      .map((s) => `${round1(s.km)} کیلومتر × ${fmt(s.perKm)}`)
      .join(" + "),
    effectivePerKm: km > 0 ? Math.round(total / km) : 0,
  }
}

/** زمان تقریبی سفر بر حسب دقیقه */
export function estimateTravelMinutes(
  distanceKm: number,
  intercity: boolean,
  citySpeed: number,
  intercitySpeed: number,
): number {
  const speed = intercity ? intercitySpeed : citySpeed
  if (!speed || speed <= 0) return 0
  return Math.round((distanceKm / speed) * 60)
}

/** بررسی سلامت پله‌ها: همپوشانی یا فاصله خالی را پیدا می‌کند */
export function checkBandCoverage(bands: DistanceBand[]): string[] {
  const issues: string[] = []
  const active = sortBands(bands)
  if (active.length === 0) {
    issues.push("هیچ پله مسافتی فعال نیست. حداقل یک پله لازم است.")
    return issues
  }
  if (active[0].fromKm > 0) {
    issues.push(
      `پله اول از ${active[0].fromKm} کیلومتر شروع می‌شود؛ مسافت‌های کوتاه‌تر بدون نرخ می‌مانند. بهتر است از ۰ شروع شود.`,
    )
  }
  for (let i = 0; i < active.length - 1; i++) {
    const cur = active[i]
    const next = active[i + 1]
    if (cur.toKm == null) {
      issues.push(
        `پله «${cur.label}» باز (به بالا) است ولی بعد از آن پله دیگری هم وجود دارد. پله «به بالا» باید آخرین باشد.`,
      )
      continue
    }
    if (cur.toKm > next.fromKm) {
      issues.push(`پله‌های «${cur.label}» و «${next.label}» روی هم افتاده‌اند.`)
    } else if (cur.toKm < next.fromKm) {
      issues.push(`بین ${cur.toKm} تا ${next.fromKm} کیلومتر هیچ نرخی تعریف نشده است.`)
    }
  }
  if (active[active.length - 1].toKm != null) {
    issues.push(
      "آخرین پله سقف دارد. بهتر است آخرین پله «به بالا» باشد تا مسیرهای خیلی دور هم پوشش داده شوند.",
    )
  }
  return issues
}

function fmt(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}
function round1(n: number): number {
  return Math.round(n * 10) / 10
}
