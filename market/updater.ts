/**
 * market/updater.ts — پیشنهاددهنده به‌روزرسانی قیمت (فاز ۱۰)
 * ════════════════════════════════════════════════════════════
 * این ماژول تعرفه شما را با قیمت رقبا مقایسه می‌کند و پیشنهاد می‌دهد.
 *
 * قانون قطعی: هیچ‌وقت هیچ عددی خودکار تغییر نمی‌کند.
 * فقط گزارش تولید می‌شود؛ مدیر باید تک‌تک پیشنهادها را تأیید کند.
 *
 * جهت وابستگی یک‌طرفه است: market می‌تواند تایپ‌های pricing را بخواند،
 * ولی pricing هرگز از market چیزی import نمی‌کند.
 */

import type { Money, PricingConfig } from "../pricing/types"
import type { MarketMetricKey, MarketServiceKey } from "./types"
import { marketMetricLabels } from "./types"
import { compareCategories, statsFor } from "./stats"
import type { MarketStats } from "./stats"

/** مسیر فیلدی که پیشنهاد به آن مربوط است */
export type RecommendationTarget =
  | { kind: "general"; field: keyof PricingConfig["general"] }
  | { kind: "service"; serviceId: string; field: "basePrice" | "perKm" | "minPrice" }

export type RecommendationSeverity = "aligned" | "minor" | "major"

export type MarketRecommendation = {
  id: string
  /** عنوان فارسی قابل فهم */
  label: string
  target: RecommendationTarget
  currentValue: number
  suggestedValue: number
  /** اختلاف برحسب درصد نسبت به مقدار فعلی شما */
  deltaPercent: number
  severity: RecommendationSeverity
  /** توضیح فارسی اینکه این پیشنهاد از کجا آمده */
  rationale: string
  /** تعداد مشاهده و شرکت‌های پشتیبان */
  sampleSize: number
  companies: number
  sourceUrls: string[]
}

export type MarketReport = {
  generatedAt: string
  /** مجموع پیشنهادها */
  recommendations: MarketRecommendation[]
  /** خلاصه یک‌خطی برای نمایش بالای صفحه */
  headline: string
  alignedCount: number
  minorCount: number
  majorCount: number
}

/** زیر این درصد اختلاف را «هم‌تراز با بازار» حساب می‌کنیم */
const ALIGNED_THRESHOLD = 8
/** بالاتر از این درصد، اختلاف جدی است */
const MAJOR_THRESHOLD = 25

function severityOf(deltaPercent: number): RecommendationSeverity {
  const abs = Math.abs(deltaPercent)
  if (abs <= ALIGNED_THRESHOLD) return "aligned"
  if (abs <= MAJOR_THRESHOLD) return "minor"
  return "major"
}

function fmt(n: number): string {
  return Math.round(n).toLocaleString("en-US")
}

type Probe = {
  id: string
  label: string
  target: RecommendationTarget
  current: number
  services: MarketServiceKey[]
  metrics: MarketMetricKey[]
  /** تبدیل عدد بازار به واحد مورد استفاده ما */
  transform?: (marketMedian: number) => number
  note?: string
}

function buildRecommendation(probe: Probe): MarketRecommendation | null {
  const stats: MarketStats | null = statsFor({
    services: probe.services,
    metrics: probe.metrics,
    categories: ["private", "premium"],
  })
  if (!stats || stats.n === 0) return null

  const suggested = probe.transform ? probe.transform(stats.median) : stats.median
  if (!Number.isFinite(suggested) || suggested <= 0) return null

  const deltaPercent = probe.current === 0 ? 100 : ((suggested - probe.current) / probe.current) * 100

  const metricLabel = probe.metrics.map((m) => marketMetricLabels[m]).join(" / ")
  const direction = deltaPercent > 0 ? "بالاتر" : "پایین‌تر"

  const rationale =
    `میانه بازار واقعی برای «${metricLabel}» برابر ${fmt(stats.median)} است ` +
    `(کمینه ${fmt(stats.min)}، بیشینه ${fmt(stats.max)}، از ${stats.companies} شرکت). ` +
    `عدد فعلی شما ${fmt(probe.current)} است، یعنی ${Math.abs(deltaPercent).toFixed(0)}٪ ${direction} از بازار.` +
    (probe.note ? ` ${probe.note}` : "")

  return {
    id: probe.id,
    label: probe.label,
    target: probe.target,
    currentValue: probe.current,
    suggestedValue: Math.round(suggested),
    deltaPercent,
    severity: severityOf(deltaPercent),
    rationale,
    sampleSize: stats.n,
    companies: stats.companies,
    sourceUrls: stats.sourceUrls,
  }
}

/**
 * ساخت گزارش کامل مقایسه با بازار.
 * هیچ تغییری در config ایجاد نمی‌کند.
 */
export function buildMarketReport(config: PricingConfig): MarketReport {
  const g = config.general
  const probes: Probe[] = [
    {
      id: "general.cityPerKm",
      label: "نرخ هر کیلومتر داخل شهر",
      target: { kind: "general", field: "cityPerKm" },
      current: g.cityPerKm,
      services: ["flatbed", "towTruck", "wheelLift"],
      metrics: ["perKm"],
    },
    {
      id: "general.intercityPerKm",
      label: "نرخ هر کیلومتر بین‌شهری",
      target: { kind: "general", field: "intercityPerKm" },
      current: g.intercityPerKm,
      services: ["intercity"],
      metrics: ["perKm"],
    },
    {
      id: "general.nightCoefficient",
      label: "ضریب شب",
      target: { kind: "general", field: "nightCoefficient" },
      current: g.nightCoefficient,
      services: ["flatbed", "towTruck", "wheelLift", "roadside"],
      metrics: ["nightPct"],
      transform: (pct) => 1 + pct / 100,
      note: "درصد منتشرشده به ضریب تبدیل شده است.",
    },
    {
      id: "general.trafficCoefficient",
      label: "ضریب ترافیک سنگین",
      target: { kind: "general", field: "trafficCoefficient" },
      current: g.trafficCoefficient,
      services: ["flatbed", "towTruck", "wheelLift"],
      metrics: ["trafficPct"],
      transform: (pct) => 1 + pct / 100,
    },
    {
      id: "general.holidayCoefficient",
      label: "ضریب تعطیل",
      target: { kind: "general", field: "holidayCoefficient" },
      current: g.holidayCoefficient,
      services: ["flatbed", "towTruck", "wheelLift", "roadside"],
      metrics: ["holidayPct"],
      transform: (pct) => 1 + pct / 100,
    },
    {
      id: "general.waitingPerMinute",
      label: "نرخ هر دقیقه انتظار",
      target: { kind: "general", field: "waitingPerMinute" },
      current: g.waitingPerMinute,
      services: ["flatbed", "towTruck", "wheelLift"],
      metrics: ["waitingPerHour"],
      transform: (perHour) => perHour / 60,
      note: "عدد ساعتی بازار بر ۶۰ تقسیم شده است.",
    },
    {
      id: "general.extraStopFee",
      label: "هزینه هر توقف اضافه",
      target: { kind: "general", field: "extraStopFee" },
      current: g.extraStopFee,
      services: ["flatbed", "towTruck", "wheelLift"],
      metrics: ["extraStopFee"],
    },
    {
      id: "general.parkingFee",
      label: "هزینه خروج از پارکینگ",
      target: { kind: "general", field: "parkingFee" },
      current: g.parkingFee,
      services: ["flatbed", "towTruck", "wheelLift", "winch"],
      metrics: ["undergroundParkingFee"],
    },
    {
      id: "general.loadingFee",
      label: "هزینه بارگیری تخصصی",
      target: { kind: "general", field: "loadingFee" },
      current: g.loadingFee,
      services: ["winch"],
      metrics: ["winchFee"],
    },
  ]

  /** نگاشت سرویس‌های ما به سرویس‌های بازار */
  const serviceMap: Record<string, MarketServiceKey[]> = {
    kafi: ["flatbed"],
    intercity: ["intercity"],
    yadak: ["towTruck", "wheelLift"],
    emdad: ["roadside"],
    battery: ["battery"],
    repair: ["repair"],
    winch: ["winch"],
    motorcycle: ["motorcycle"],
  }

  for (const service of config.services) {
    const marketServices = serviceMap[service.id]
    if (!marketServices) continue
    probes.push({
      id: `service.${service.id}.basePrice`,
      label: `قیمت پایه — ${service.title}`,
      target: { kind: "service", serviceId: service.id, field: "basePrice" },
      current: service.basePrice,
      services: marketServices,
      metrics: ["costAt10Km"],
      note: "مبنای مقایسه، هزینه کل تا ۱۰ کیلومتر است که منصفانه‌ترین روش مقایسه ورودی‌هاست.",
    })
  }

  const recommendations = probes
    .map(buildRecommendation)
    .filter((r): r is MarketRecommendation => r !== null)
    .sort((a, b) => Math.abs(b.deltaPercent) - Math.abs(a.deltaPercent))

  const alignedCount = recommendations.filter((r) => r.severity === "aligned").length
  const minorCount = recommendations.filter((r) => r.severity === "minor").length
  const majorCount = recommendations.filter((r) => r.severity === "major").length

  const headline =
    majorCount > 0
      ? `${majorCount} مورد اختلاف جدی با بازار پیدا شد. بررسی کنید.`
      : minorCount > 0
        ? `${minorCount} مورد اختلاف جزئی با بازار دیده شد.`
        : "تعرفه شما با بازار هم‌تراز است."

  return {
    generatedAt: new Date().toISOString(),
    recommendations,
    headline,
    alignedCount,
    minorCount,
    majorCount,
  }
}

/**
 * اعمال فقط پیشنهادهایی که مدیر صریحاً تیک زده است.
 * خروجی یک کپی جدید است؛ ورودی دست‌نخورده می‌ماند.
 */
export function applyRecommendations(
  config: PricingConfig,
  report: MarketReport,
  approvedIds: string[],
): PricingConfig {
  const approved = new Set(approvedIds)
  const next: PricingConfig = {
    ...config,
    general: { ...config.general },
    services: config.services.map((s) => ({ ...s })),
  }

  for (const rec of report.recommendations) {
    if (!approved.has(rec.id)) continue

    // متغیر محلی — تا TypeScript درون کالبک هم نوع را بشناسد
    const target = rec.target
    if (target.kind === "general") {
      const field = target.field
      const current = next.general[field]
      if (typeof current === "number") {
        // ضرایب با دو رقم اعشار، مبالغ رند
        const isMultiplier = field.endsWith("Coefficient")
        const value = isMultiplier
          ? Math.round(rec.suggestedValue * 100) / 100
          : Math.round(rec.suggestedValue)
        ;(next.general as unknown as Record<string, number>)[field] = value
      }
      continue
    }

    const service = next.services.find((s) => s.id === target.serviceId)
    if (service) {
      service[target.field] = Math.round(rec.suggestedValue) as Money
    }
  }

  return next
}

/** جدول متنی گزارش — برای کپی کردن در پیام یا ایمیل */
export function reportToMarkdown(report: MarketReport): string {
  const lines = [
    `# گزارش مقایسه با بازار`,
    "",
    report.headline,
    "",
    "| مورد | عدد فعلی شما | میانه بازار | اختلاف | تعداد شرکت |",
    "| --- | --- | --- | --- | --- |",
  ]
  for (const r of report.recommendations) {
    const sign = r.deltaPercent > 0 ? "+" : ""
    lines.push(
      `| ${r.label} | ${fmt(r.currentValue)} | ${fmt(r.suggestedValue)} | ${sign}${r.deltaPercent.toFixed(0)}٪ | ${r.companies} |`,
    )
  }
  return lines.join("\n")
}

export { compareCategories }
