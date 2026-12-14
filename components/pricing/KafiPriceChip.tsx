"use client"

/**
 * components/pricing/KafiPriceChip.tsx — چیپ قیمت کفی داخل تهران بالای صفحه (ورودی + هر کیلومتر)
 * هیچ عددی اینجا نوشته نشده؛ قیمت زمان ساخت از سرور میآید و پس از بارگذاری با قیمت زندهٔ پنل
 * جایگزین میشود (همان الگوی PriceFirstCta).
 * tone="dark" برای هیروی تیره و showEta برای نمایش بازهٔ واحد رسیدن در تهران (بالای صفحه در موبایل).
 */

import Link from "next/link"
import { useMemo } from "react"
import { Clock } from "lucide-react"
import { toman } from "@/lib/format-toman"
import { usePricingConfigState } from "@/lib/use-pricing-config"
import { computePrices, type PriceModel } from "./price-model"

/** همان عبارت واحد زمان رسیدن که همهٔ صفحه‌های تهران (content/cities.ts) استفاده می‌کنند */
const TEHRAN_ETA = "معمولاً ۲۰ تا ۴۵ دقیقه"

export function KafiPriceChip({
  initial,
  className = "",
  tone = "light",
  showEta = false,
  showLink = true,
}: {
  initial: PriceModel
  className?: string
  tone?: "light" | "dark"
  showEta?: boolean
  showLink?: boolean
}) {
  const state = usePricingConfigState()
  const live = state.status === "live" ? state.config : null
  const p = useMemo(() => (live ? computePrices(live) : initial), [live, initial])
  if (!p.kafi) return null
  const dark = tone === "dark"
  return (
    <div
      className={[
        "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border px-4 py-3",
        dark ? "border-accent-500/40 bg-white/5" : "border-accent-500/30 bg-accent-100/40",
        className,
      ].join(" ")}
    >
      <dl className="flex flex-wrap items-baseline gap-x-2">
        <dt className={dark ? "text-sm text-white/70" : "text-sm text-primary-500"}>کفی داخل تهران</dt>
        <dd className={dark ? "text-base font-black text-accent-500" : "text-base font-black text-primary-900"}>
          ورودی {toman(p.kafi.basePrice)} + هر کیلومتر {toman(p.kafi.perKm ?? p.general.cityPerKm)}
        </dd>
      </dl>
      {showEta && (
        <p className={dark ? "flex items-center gap-1.5 text-sm font-bold text-white/85" : "flex items-center gap-1.5 text-sm font-bold text-primary-700"}>
          <Clock className="h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
          رسیدن در تهران: {TEHRAN_ETA}
        </p>
      )}
      {showLink && (
        <Link
          href="/pricing/#kafi-tehran"
          className={`inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4 ${dark ? "text-accent-500" : "text-accent-700"}`}
        >
          قیمت کفی خودروبر تهران
        </Link>
      )}
    </div>
  )
}
