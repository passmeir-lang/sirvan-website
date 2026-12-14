"use client"

/**
 * components/pricing/HomeTariff.tsx — transparent pricing block on the dark homepage.
 * Tehran flatbed formula, the starting-price grid (moved here from the old hero), intercity
 * tariff rows (Kish, Mashhad, Isfahan…) and the /pricing/ link. Every number comes from
 * PricingConfig: build-time snapshot first, live admin prices after load.
 */

import Link from "next/link"
import { useMemo } from "react"
import { Calculator, ChevronLeft, Clock } from "lucide-react"
import { toman } from "@/lib/format-toman"
import { usePricingConfigState } from "@/lib/use-pricing-config"
import { HomeHeading } from "@/components/sections/HomeHeading"
import { StartingPrices } from "./PriceTables"
import { TEHRAN_ETA } from "./eta"
import { computePrices, formatRange, type PriceModel } from "./price-model"

export function HomeTariff({ initial }: { initial: PriceModel }) {
  const state = usePricingConfigState()
  const live = state.status === "live" ? state.config : null
  const p = useMemo(() => (live ? computePrices(live) : initial), [live, initial])
  const perKm = p.kafi ? (p.kafi.perKm ?? p.general.cityPerKm) : 0

  return (
    <section id="gheymat" aria-labelledby="home-tariff-title" className="scroll-mt-24 px-4 py-12 md:px-8 md:py-20">
      <div className="mx-auto max-w-page">
        <HomeHeading
          id="home-tariff-title"
          title="قیمت شفاف، قبل از تماس"
          lead="ورودی و نرخ هر کیلومتر را همین‌جا نوشته‌ایم؛ با برآورد آنلاین، عدد مسیرتان را در چند ثانیه ببینید. قیمت قطعی را قبل از اعزام می‌گوییم، بدون هزینه پنهان."
        />

        <div className="mt-8 grid gap-4 lg:grid-cols-2 lg:gap-6">
          <div className="rounded-2xl border border-white/10 bg-[#151518] p-5 md:p-6">
            <h3 className="text-lg font-black text-white">کفی خودروبر داخل تهران</h3>
            {p.kafi && (
              <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10">
                <div className="bg-[#111114] p-3">
                  <dt className="text-xs text-[#A1A1AA]">ورودی</dt>
                  <dd className="mt-1 font-black text-accent-500">{toman(p.kafi.basePrice)}</dd>
                </div>
                <div className="bg-[#111114] p-3">
                  <dt className="text-xs text-[#A1A1AA]">هر کیلومتر</dt>
                  <dd className="mt-1 font-black text-white">{toman(perKm)}</dd>
                </div>
                <div className="col-span-2 bg-[#111114] p-3">
                  <dt className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                    <Clock className="h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
                    زمان تقریبی رسیدن در تهران
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-white">{TEHRAN_ETA}</dd>
                </div>
              </dl>
            )}
            <h3 className="mt-6 text-sm font-bold text-[#A1A1AA]">قیمت شروع خدمات</h3>
            <StartingPrices tone="dark" initial={initial} className="mt-3" />
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#151518] p-5 md:p-6">
            <h3 className="text-lg font-black text-white">تعرفه حمل بین‌شهری از تهران</h3>
            <p className="mt-1 text-xs leading-6 text-[#A1A1AA]">
              مبلغ کل مسیر با کفی؛ برای مسیرهای بین‌شهری بارنامه و بیمه‌نامه حمل صادر می‌شود.
            </p>
            {p.routes.length > 0 && (
              <table className="mt-4 w-full text-sm">
                <caption className="sr-only">تعرفه حمل خودرو با کفی از تهران به شهرهای پرتردد</caption>
                <thead className="sr-only">
                  <tr>
                    <th scope="col">مسیر</th>
                    <th scope="col">هزینه</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {p.routes.map((r) => (
                    <tr key={r.city}>
                      <th scope="row" className="py-1.5 text-start font-bold">
                        <Link href={r.href} className="inline-flex min-h-10 items-center text-white transition-colors hover:text-accent-500">
                          تهران به {r.city}
                        </Link>
                      </th>
                      <td className="py-1.5 text-end font-black text-accent-500">
                        {r.max ? formatRange(r.min, r.max) : toman(r.min)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="/estimate/"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent-500 px-6 font-black text-[#0A0A0C] transition-colors hover:bg-accent-600"
          >
            <Calculator className="h-5 w-5 shrink-0" aria-hidden="true" />
            محاسبه آنلاین هزینه حمل
          </Link>
          <Link
            href="/pricing/"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-6 font-bold text-white transition-colors hover:border-accent-500 hover:text-accent-500"
          >
            جدول کامل قیمت‌ها و تعرفه‌ها
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
