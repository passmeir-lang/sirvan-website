/**
 * components/pricing/price-model.ts — مدل نمایشی قیمتها (بدون React و بدون "use client")
 * ═══════════════════════════════════════════════════════════
 * همین توابع هم در سرور (زمان ساخت، از قیمت زندهٔ API یا defaults.ts) و هم در مرورگر
 * (پس از رسیدن قیمت زندهٔ پنل) اجرا میشوند تا HTML ایستا و صفحهٔ هیدراتشده یک عدد
 * نشان دهند. هیچ عددی اینجا نوشته نشده؛ همه از PricingConfig میآید.
 */

import { faNum, toman } from "@/lib/format-toman"
import { INSPECTION_FLAT_FEE } from "@/pricing/inspection"
import type { PricingConfig, ServiceDefinition } from "@/pricing/types"
import { YADAK_TARIFF_GROUPS } from "@/pricing/yadak-tariff"

/** مسیرهایی که در جدول بینشهری صفحهٔ تعرفه میآیند؛ نام شهر باید با config.cities یکی باشد */
export const PRICE_TABLE_ROUTES: { city: string; href: string }[] = [
  { city: "کرج", href: "/routes/tehran-karaj/" },
  { city: "قم", href: "/routes/tehran-qom/" },
  { city: "رشت", href: "/routes/tehran-rasht/" },
  { city: "اصفهان", href: "/routes/tehran-isfahan/" },
  { city: "تبریز", href: "/routes/tehran-tabriz/" },
  { city: "مشهد", href: "/routes/tehran-mashhad/" },
  { city: "شیراز", href: "/routes/tehran-shiraz/" },
  { city: "کیش", href: "/routes/tehran-kish/" },
]

export type RouteRow = { city: string; href: string; min: number; max: number | null }

export function formatRange(min: number, max: number): string {
  if (min >= 1_000_000 && max >= 1_000_000) {
    return `${faNum(min / 1_000_000)} تا ${faNum(max / 1_000_000)} میلیون تومان`
  }
  return `${toman(min)} تا ${toman(max)}`
}

/** همهٔ اعداد جدولهای قیمت و قیمتهای شروع */
export function computePrices(config: PricingConfig) {
  const byId = (id: string): ServiceDefinition | undefined =>
    config.services.find((s) => s.id === id && s.visible)

  const yk = config.yadakKesh
  const yadak = byId("yadak")
  // پاسخ عمومی API نمونهخودروهای هر گروه را حذف میکند؛ متن چاپشدهٔ نرخنامه از خود سند برمیگردد
  const yadakGroups = (yk.enabled ? yk.groups.filter((grp) => grp.enabled) : []).map((grp) =>
    grp.printedVehicleExamples
      ? grp
      : {
          ...grp,
          printedVehicleExamples:
            YADAK_TARIFF_GROUPS.find((ref) => ref.id === grp.id)?.printedVehicleExamples ?? "",
        },
  )
  const entryFees = yadakGroups
    .filter((grp) => grp.pricingMode === "formula" && grp.entryFee > 0)
    .map((grp) => grp.entryFee)
  const yadakFrom = entryFees.length > 0 ? Math.min(...entryFees) : (yadak?.basePrice ?? 0)

  const routes: RouteRow[] = PRICE_TABLE_ROUTES.flatMap((r) => {
    const t = config.cities.find((c) => c.city === r.city && c.enabled)
    if (!t) return []
    const max = t.priceMax && t.priceMax > t.basePrice ? t.priceMax : null
    return [{ city: r.city, href: r.href, min: t.basePrice, max }]
  })

  const roadside = [byId("emdad"), byId("battery"), byId("repair")].filter(
    (s): s is ServiceDefinition => Boolean(s),
  )

  return {
    general: config.general,
    kafi: byId("kafi"),
    expert: byId("expert-flatbed"),
    intercity: byId("intercity"),
    yadak,
    emdad: byId("emdad"),
    roadside,
    winch: byId("winch"),
    yadakGroups,
    yadakConditions: yk.specialConditions.filter((c) => c.enabled),
    yadakFrom,
    inspectionFee: config.inspection.enabled ? INSPECTION_FLAT_FEE : 0,
    routes,
  }
}

export type PriceModel = ReturnType<typeof computePrices>

/* ═════ قیمت کل یک مسیر بینشهری (صفحات /routes/[slug]) ═════ */

export type RoutePriceModel =
  | { kind: "tariff"; min: number; max: number | null; cityEntryFee: number }
  | { kind: "formula"; base: number; perKm: number; cityEntryFee: number }

/**
 * مسیر با شهر(های) جدول تعرفه → مبلغ کل مسیر (چند شهر = بازه).
 * مسیر بدون تعرفه → فرمول «ورودی + هر کیلومتر» سرویس بینشهری.
 */
export function computeRoutePrice(
  config: PricingConfig,
  tariffCities?: string[],
): RoutePriceModel | null {
  const g = config.general
  const cityEntryFee = g.cityEntryFee > 0 ? g.cityEntryFee : 0

  if (tariffCities && tariffCities.length > 0) {
    const rows = tariffCities.flatMap((name) => {
      const t = config.cities.find((c) => c.city === name && c.enabled)
      return t && t.basePrice > 0 ? [t] : []
    })
    if (rows.length > 0) {
      const min = Math.min(...rows.map((t) => t.basePrice))
      const max = Math.max(
        ...rows.map((t) => (t.priceMax && t.priceMax > t.basePrice ? t.priceMax : t.basePrice)),
      )
      return { kind: "tariff", min, max: max > min ? max : null, cityEntryFee }
    }
  }

  const intercity = config.services.find((s) => s.id === "intercity" && s.visible)
  if (!intercity) return null
  const perKm = intercity.perKm != null && intercity.perKm > 0 ? intercity.perKm : g.intercityPerKm
  if (!(intercity.basePrice > 0) || !(perKm > 0)) return null
  return { kind: "formula", base: intercity.basePrice, perKm, cityEntryFee }
}

export function routePriceText(price: Extract<RoutePriceModel, { kind: "tariff" }>): string {
  return price.max ? formatRange(price.min, price.max) : toman(price.min)
}
