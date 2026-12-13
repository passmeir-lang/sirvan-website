"use client"

/**
 * components/pricing/KafiPriceChip.tsx — چیپ قیمت کفی داخل تهران بالای صفحه (ورودی + هر کیلومتر)
 * هیچ عددی اینجا نوشته نشده؛ قیمت زمان ساخت از سرور می‌آید و پس از بارگذاری با قیمت زندهٔ پنل
 * جایگزین می‌شود (همان الگوی PriceFirstCta).
 */

import Link from "next/link"
import { useMemo } from "react"
import { toman } from "@/lib/format-toman"
import { usePricingConfigState } from "@/lib/use-pricing-config"
import { computePrices, type PriceModel } from "./price-model"

export function KafiPriceChip({ initial, className = "" }: { initial: PriceModel; className?: string }) {
  const state = usePricingConfigState()
  const live = state.status === "live" ? state.config : null
  const p = useMemo(() => (live ? computePrices(live) : initial), [live, initial])
  if (!p.kafi) return null
  return (
    <div
      className={[
        "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-accent-500/30 bg-accent-100/40 px-4 py-3",
        className,
      ].join(" ")}
    >
      <dl className="flex flex-wrap items-baseline gap-x-2">
        <dt className="text-sm text-primary-500">کفی داخل تهران</dt>
        <dd className="text-base font-black text-primary-900">
          ورودی {toman(p.kafi.basePrice)} + هر کیلومتر {toman(p.kafi.perKm ?? p.general.cityPerKm)}
        </dd>
      </dl>
      <Link href="/pricing/#kafi-tehran" className="text-sm font-bold text-accent-700 underline underline-offset-4">
        قیمت کفی خودروبر تهران
      </Link>
    </div>
  )
}
