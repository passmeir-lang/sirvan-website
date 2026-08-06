/**
 * market/stats.ts — موتور آماری و گزارش‌گیری
 * ═══════════════════════════════════════════════════════════════
 * کمینه، بیشینه، میانه، میانگین و انحراف معیار خودکار محاسبه می‌شوند.
 */

import type { MarketCategory, MarketMetricKey, MarketServiceKey } from "./types"
import { getProvider, marketProviders } from "./providers"
import type { MarketProviderId } from "./providers"
import { marketObservations } from "./observations"
import type { MarketObservation } from "./observations"

export type MarketStats = {
  /** تعداد مشاهدات */
  n: number
  /** تعداد شرکت‌های متمایز */
  companies: number
  /** شناسه شرکت‌های شرکت‌کننده */
  companyIds: string[]
  /** آدرس صفحه تعرفه شرکت‌های شرکت‌کننده */
  sourceUrls: string[]
  min: number
  max: number
  median: number
  mean: number
  /** انحراف معیار نمونه — فقط وقتی n ≥ 3 معنا دارد، در غیر این صورت null */
  stdev: number | null
  values: number[]
}

function median(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}

/** آمار یک مجموعه مشاهده */
export function summarize(observations: MarketObservation[]): MarketStats | null {
  if (observations.length === 0) return null

  const values = observations.map((o) => o.value)
  const sorted = [...values].sort((a, b) => a - b)
  const mean = values.reduce((s, v) => s + v, 0) / values.length

  let stdev: number | null = null
  if (values.length >= 3) {
    const variance =
      values.reduce((s, v) => s + (v - mean) ** 2, 0) / (values.length - 1)
    stdev = Math.sqrt(variance)
  }

  const companyIds = Array.from(new Set(observations.map((o) => o.provider)))

  return {
    n: values.length,
    companies: companyIds.length,
    companyIds,
    sourceUrls: companyIds.map((id) => getProvider(id as MarketProviderId).url),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    median: median(sorted),
    mean,
    stdev,
    values: sorted,
  }
}

export type ObservationFilter = {
  services?: MarketServiceKey[]
  metrics?: MarketMetricKey[]
  categories?: MarketCategory[]
  providers?: MarketProviderId[]
}

/** فیلتر مشاهدات خام */
export function selectObservations(
  filter: ObservationFilter,
): MarketObservation[] {
  return marketObservations.filter((o) => {
    if (filter.services && !filter.services.includes(o.service)) return false
    if (filter.metrics && !filter.metrics.includes(o.metric)) return false
    if (filter.providers && !filter.providers.includes(o.provider)) return false
    if (filter.categories) {
      const cat = getProvider(o.provider).category
      if (!filter.categories.includes(cat)) return false
    }
    return true
  })
}

/** آمار یک شاخص با فیلتر دلخواه */
export function statsFor(filter: ObservationFilter): MarketStats | null {
  return summarize(selectObservations(filter))
}

/**
 * مقایسه سه‌گانه یک شاخص: رسمی در برابر خصوصی در برابر پریمیوم.
 * این تابع قلب سیاست «هرگز فقط تعرفه رسمی» است.
 */
export type CategoryComparison = {
  services: MarketServiceKey[]
  metrics: MarketMetricKey[]
  official: MarketStats | null
  private: MarketStats | null
  premium: MarketStats | null
  /** بازار واقعی = خصوصی + پریمیوم. مبنای پیش‌فرض‌های ما. */
  realMarket: MarketStats | null
  /** اختلاف درصدی میانه بازار خصوصی نسبت به میانه تعرفه رسمی */
  privateVsOfficialPct: number | null
}

export function compareCategories(
  services: MarketServiceKey[],
  metrics: MarketMetricKey[],
): CategoryComparison {
  const base = { services, metrics }
  const official = statsFor({ ...base, categories: ["official"] })
  const priv = statsFor({ ...base, categories: ["private"] })
  const premium = statsFor({ ...base, categories: ["premium"] })
  const realMarket = statsFor({ ...base, categories: ["private", "premium"] })

  const privateVsOfficialPct =
    official && priv && official.median !== 0
      ? ((priv.median - official.median) / official.median) * 100
      : null

  return {
    services,
    metrics,
    official,
    private: priv,
    premium,
    realMarket,
    privateVsOfficialPct,
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   بخش ۵ — گزارش‌گیری
   ═══════════════════════════════════════════════════════════════════════════ */

/** خلاصه پوشش تحقیق — برای صفحه شفافیت و برای گزارش به‌روزرسانی */
export function researchCoverage() {
  const withTable = marketProviders.filter((p) => p.hasPublishedTable)
  const byCategory = (c: MarketCategory) =>
    marketProviders.filter((p) => p.category === c)

  return {
    totalProviders: marketProviders.length,
    providersWithPublishedTable: withTable.length,
    providersWithoutTable: marketProviders.length - withTable.length,
    official: byCategory("official").length,
    private: byCategory("private").length,
    premium: byCategory("premium").length,
    totalObservations: marketObservations.length,
    researchedOn: marketProviders[0].researchedOn,
  }
}

/** جدول متنی مقایسه سه دسته — برای چاپ در گزارش به‌روزرسانی */
export function comparisonReport(
  rows: Array<{
    label: string
    services: MarketServiceKey[]
    metrics: MarketMetricKey[]
  }>,
): string {
  const fmt = (n: number | null | undefined) =>
    n === null || n === undefined ? "—" : Math.round(n).toLocaleString("en-US")

  const lines: string[] = [
    "| شاخص | رسمی (میانه) | خصوصی (میانه) | پریمیوم (میانه) | خصوصی/رسمی | n خصوصی | انحراف معیار خصوصی |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ]

  for (const row of rows) {
    const c = compareCategories(row.services, row.metrics)
    lines.push(
      `| ${row.label} | ${fmt(c.official?.median)} | ${fmt(c.private?.median)} | ${fmt(
        c.premium?.median,
      )} | ${
        c.privateVsOfficialPct === null
          ? "—"
          : `${c.privateVsOfficialPct > 0 ? "+" : ""}${c.privateVsOfficialPct.toFixed(0)}٪`
      } | ${c.private?.n ?? 0} | ${fmt(c.private?.stdev)} |`,
    )
  }

  return lines.join("\n")
}
