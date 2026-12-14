"use client"

/**
 * components/pricing/HeroPriceCard.tsx — homepage hero base-fare card (2026-12 redesign).
 * No number is written here: the flatbed entry fare and per-km rate come from PricingConfig
 * (build-time snapshot first, then live admin pricing after load — same pattern as
 * KafiPriceChip) and the arrival window is the single site-wide TEHRAN_ETA phrase.
 */

import { useMemo } from "react"
import { Clock } from "lucide-react"
import { faNum } from "@/lib/format-toman"
import { usePricingConfigState } from "@/lib/use-pricing-config"
import { cn } from "@/lib/utils"
import { TEHRAN_ETA } from "./eta"
import { computePrices, type PriceModel } from "./price-model"

export function HeroPriceCard({
  initial,
  className,
}: {
  initial: PriceModel
  className?: string
}) {
  const state = usePricingConfigState()
  const live = state.status === "live" ? state.config : null
  const p = useMemo(() => (live ? computePrices(live) : initial), [live, initial])
  if (!p.kafi) return null
  const perKm = p.kafi.perKm ?? p.general.cityPerKm
  return (
    <div
      className={cn(
        "relative rounded-2xl border border-white/10 bg-[#141417] px-4 pb-4 pt-6 text-start shadow-[0_18px_40px_rgba(0,0,0,.45)]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute -top-3 start-4 rounded-full bg-accent-500 px-3 py-0.5 text-xs font-black text-[#0A0A0C]"
      >
        هزینه پایه
      </span>
      <dl className="grid grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-y-3">
        <div className="row-span-2 flex flex-col justify-center border-e border-white/10 pe-3">
          <dt className="sr-only">هزینه پایه کفی خودروبر داخل تهران</dt>
          <dd className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="font-display text-[clamp(1.5rem,7vw,2.125rem)] font-black leading-tight text-accent-500">
              {faNum(p.kafi.basePrice)}
            </span>
            <span className="text-sm font-bold text-white">تومان</span>
          </dd>
        </div>
        <div className="ps-3">
          <dt className="text-xs leading-5 text-[#A1A1AA]">هزینه هر کیلومتر اضافه</dt>
          <dd className="mt-0.5 text-[13px] font-bold leading-5 text-white">
            <span className="text-accent-500">+</span> {faNum(perKm)} تومان
          </dd>
        </div>
        <div className="ps-3">
          <dt className="flex items-center gap-1 text-xs leading-5 text-[#A1A1AA]">
            <Clock className="h-3.5 w-3.5 shrink-0 text-accent-500" aria-hidden="true" />
            زمان تقریبی رسیدن
          </dt>
          <dd className="mt-0.5 text-[13px] font-bold leading-5 text-white">{TEHRAN_ETA}</dd>
        </div>
      </dl>
    </div>
  )
}
