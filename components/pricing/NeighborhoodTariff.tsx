"use client"

/**
 * components/pricing/NeighborhoodTariff.tsx — نرخ کفی و یدک‌کش + مثال کرایهٔ صفحات محله‌ای تهران
 * هیچ عددی اینجا نوشته نشده؛ قیمت زمان ساخت از سرور می‌آید و پس از بارگذاری با قیمت زندهٔ پنل
 * جایگزین می‌شود (همان الگوی PriceFirstCta). مثال کرایه فقط کیلومتر را از دادهٔ محله می‌گیرد.
 */

import Link from "next/link"
import { useMemo } from "react"
import { Clock } from "lucide-react"
import { faNum, toman } from "@/lib/format-toman"
import { usePricingConfigState } from "@/lib/use-pricing-config"
import { computePrices, type PriceModel } from "./price-model"

type Rate = { base: number; perKm: number }

export function NeighborhoodTariff({
  initial,
  responseTime,
  fare,
}: {
  initial: PriceModel
  responseTime: string
  fare?: { from: string; to: string; km: number }
}) {
  const state = usePricingConfigState()
  const live = state.status === "live" ? state.config : null
  const p = useMemo(() => (live ? computePrices(live) : initial), [live, initial])

  const kafi: Rate | null = p.kafi
    ? { base: p.kafi.basePrice, perKm: p.kafi.perKm ?? p.general.cityPerKm }
    : null
  // پایین‌ترین گروه فرمولی نرخنامهٔ یدک‌کش (گروه اول: سواری‌های رایج داخلی)
  const group = p.yadakGroups
    .filter((g) => g.pricingMode === "formula" && g.entryFee > 0)
    .sort((a, b) => a.entryFee - b.entryFee)[0]
  const tow: Rate | null = group ? { base: group.entryFee, perKm: group.perKm ?? 0 } : null
  const est = (r: Rate, km: number) => r.base + r.perKm * km

  return (
    <div className="mt-5 max-w-content rounded-2xl border border-primary-900/10 bg-white p-5">
      <p className="font-black">نرخ پایه، پیش از تماس</p>
      <dl className="mt-3 grid gap-2 sm:grid-cols-3">
        {kafi && (
          <div className="rounded-xl bg-surface p-3">
            <dt className="text-xs text-primary-500">
              <Link href="/pricing/#kafi-tehran" className="hover:underline">
                کفی خودروبر داخل تهران
              </Link>
            </dt>
            <dd className="mt-1 text-base font-black text-primary-900">
              ورودی {toman(kafi.base)} + هر کیلومتر {toman(kafi.perKm)}
            </dd>
          </div>
        )}
        {tow && (
          <div className="rounded-xl bg-surface p-3">
            <dt className="text-xs text-primary-500">
              <Link href="/pricing/#yadak-kesh" className="hover:underline">
                یدک‌کش (نرخنامهٔ امداد خودرو، گروه اول)
              </Link>
            </dt>
            <dd className="mt-1 text-base font-black text-primary-900">
              ورودی {toman(tow.base)} + هر کیلومتر {toman(tow.perKm)}
            </dd>
          </div>
        )}
        <div className="rounded-xl bg-surface p-3">
          <dt className="text-xs text-primary-500">زمان رسیدن در شرایط عادی</dt>
          <dd className="mt-1 inline-flex items-center gap-1.5 text-base font-black text-primary-900">
            <Clock className="h-4 w-4 text-accent-700" aria-hidden="true" />
            {responseTime}
          </dd>
        </div>
      </dl>
      {fare && (kafi || tow) && (
        <div className="mt-4 border-t border-primary-900/10 pt-4 text-sm leading-7 text-primary-500">
          <p className="font-bold text-primary-900">
            مثال کرایه: از {fare.from} تا {fare.to}، حدود {faNum(fare.km)} کیلومتر
          </p>
          <ul className="mt-2 space-y-1">
            {kafi && (
              <li>
                با کفی: {toman(kafi.base)} + {faNum(fare.km)} × {toman(kafi.perKm)} ≈{" "}
                <strong className="text-primary-900">{toman(est(kafi, fare.km))}</strong>
              </li>
            )}
            {tow && (
              <li>
                با یدک‌کش، اگر برای خودروی شما کافی باشد: {toman(tow.base)} + {faNum(fare.km)} ×{" "}
                {toman(tow.perKm)} ≈ <strong className="text-primary-900">{toman(est(tow, fare.km))}</strong>
              </li>
            )}
          </ul>
          <p className="mt-2 text-xs leading-6">
            این فقط محاسبهٔ ساده با نرخ پایه است؛ نرخ شب، زمان انتظار، شرایط خودرو و مسافت واقعی مسیر روی
            مبلغ اثر دارد. مبلغ قطعی پیش از اعزام اعلام می‌شود.
          </p>
        </div>
      )}
    </div>
  )
}
