"use client"

/**
 * components/pricing/HeroPriceCard.tsx — homepage hero base-fare card (mockup-matched).
 * No number is written here: the flatbed entry fare and per-km rate come from PricingConfig
 * (build-time snapshot first, then live admin pricing after load — same pattern as
 * KafiPriceChip) and the arrival window is the single site-wide TEHRAN_ETA phrase.
 *
 * RTL layout: secondary column (per-km + ETA with the clock beside it) on the start side
 * (44fr), a hairline divider, then the base fare on ONE line in the wider end column (56fr)
 * under an amber tab flush with the card's top-end corner. Every text line is nowrap and
 * scales with the viewport so nothing wraps between 360px and 430px.
 */

import { useMemo } from "react"
import { Clock } from "lucide-react"
import { faNum } from "@/lib/format-toman"
import { usePricingConfigState } from "@/lib/use-pricing-config"
import { cn } from "@/lib/utils"
import { TEHRAN_ETA } from "./eta"
import { computePrices, type PriceModel } from "./price-model"

const label = "block whitespace-nowrap text-[clamp(10px,2.85vw,12px)] leading-5 text-[#A1A1AA]"
const value = "mt-0.5 whitespace-nowrap text-[clamp(11px,3.1vw,14px)] font-bold leading-5 text-white"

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
      data-hero-price-card
      className={cn(
        "relative grid grid-cols-[minmax(0,44fr)_minmax(0,56fr)] items-stretch overflow-hidden rounded-2xl border border-white/10 bg-[#141417] text-start shadow-[0_18px_40px_rgba(0,0,0,.45)]",
        className,
      )}
    >
      <dl data-hero-price-secondary className="flex min-w-0 flex-col justify-center gap-3 py-4 pe-2 ps-3">
        <div>
          <dt className={label}>هزینه هر کیلومتر اضافه</dt>
          <dd data-hero-perkm className={value}>
            <span className="text-accent-500">+</span> {faNum(perKm)} تومان
          </dd>
        </div>
        <div className="relative pe-5">
          <dt className={label}>
            <Clock
              className="absolute end-0 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-500"
              strokeWidth={2}
              aria-hidden="true"
            />
            زمان تقریبی رسیدن
          </dt>
          <dd data-hero-eta className={value}>
            {TEHRAN_ETA}
          </dd>
        </div>
      </dl>
      <dl
        data-hero-price-primary
        className="flex min-w-0 flex-col items-center justify-center border-s border-white/15 px-2.5 pb-3 pt-10"
      >
        <dt className="sr-only">هزینه پایه کفی خودروبر داخل تهران</dt>
        <dd data-hero-base-price className="flex items-baseline justify-center gap-1.5 whitespace-nowrap">
          <span className="font-display text-[clamp(1.25rem,6.3vw,2.125rem)] font-black leading-none text-accent-500">
            {faNum(p.kafi.basePrice)}
          </span>
          <span className="text-[clamp(0.75rem,3.3vw,0.9375rem)] font-bold text-white">تومان</span>
        </dd>
      </dl>
      <span
        aria-hidden="true"
        data-hero-price-tab
        className="absolute end-0 top-0 rounded-es-xl bg-accent-500 px-3.5 py-1 text-xs font-black leading-5 text-[#0A0A0C]"
      >
        هزینه پایه
      </span>
    </div>
  )
}
