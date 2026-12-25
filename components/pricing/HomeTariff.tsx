"use client"

/**
 * components/pricing/HomeTariff.tsx — transparent pricing block (light section under the dark showcase band).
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
    <section id="gheymat" aria-labelledby="home-tariff-title" className="scroll-mt-24 border-y border-primary-900/10 bg-surface px-4 py-12 text-primary-900 md:px-8 md:py-16">
      <div className="mx-auto max-w-page">
        <HomeHeading tone="light"
          id="home-tariff-title"
          title="قیمت شفاف، قبل از تماس"
          lead="ورودی و نرخ هر کیلومتر را همین‌جا نوشته‌ایم؛ با برآورد آنلاین، عدد مسیرتان را در چند ثانیه ببینید. قیمت قطعی را قبل از اعزام می‌گوییم، بدون هزینه پنهان."
        />

        <div className="mt-8 grid items-stretch gap-4 lg:grid-cols-[repeat(2,minmax(0,1fr))] lg:gap-6">
          <div className="h-full min-w-0 rounded-2xl border border-primary-900/10 bg-white p-4 shadow-ambient sm:p-5 md:p-6">
            <h3 className="text-lg font-black text-primary-900">کفی خودروبر داخل تهران</h3>
            {p.kafi && (
              <dl className="mt-4 grid grid-cols-[repeat(2,minmax(0,1fr))] items-stretch gap-px overflow-hidden rounded-xl border border-primary-900/10 bg-primary-900/10">
                <div className="h-full min-w-0 bg-surface p-3">
                  <dt className="text-xs text-primary-500">ورودی</dt>
                  <dd className="mt-1 whitespace-nowrap font-black text-accent-700">{toman(p.kafi.basePrice)}</dd>
                </div>
                <div className="h-full min-w-0 bg-surface p-3">
                  <dt className="text-xs text-primary-500">هر کیلومتر</dt>
                  <dd className="mt-1 whitespace-nowrap font-black text-primary-900">{toman(perKm)}</dd>
                </div>
                <div className="col-span-2 h-full min-w-0 bg-surface p-3">
                  <dt className="flex items-center gap-1.5 text-xs text-primary-500">
                    <Clock className="h-4 w-4 shrink-0 text-accent-700" aria-hidden="true" />
                    زمان تقریبی رسیدن در تهران
                  </dt>
                  <dd className="mt-1 whitespace-nowrap text-sm font-bold text-primary-900">{TEHRAN_ETA}</dd>
                </div>
              </dl>
            )}
            <h3 className="mt-6 text-sm font-bold text-primary-500">قیمت شروع خدمات</h3>
            <StartingPrices tone="light" initial={initial} className="mt-3" />
          </div>

          <div className="h-full min-w-0 rounded-2xl border border-primary-900/10 bg-white p-4 shadow-ambient sm:p-5 md:p-6">
            <h3 className="text-lg font-black text-primary-900">تعرفه حمل بین‌شهری از تهران</h3>
            <p className="mt-1 text-xs leading-6 text-primary-500">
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
                <tbody className="divide-y divide-primary-900/10">
                  {p.routes.map((r) => (
                    <tr key={r.city}>
                      <th scope="row" className="py-1.5 text-start font-bold">
                        <Link href={r.href} className="inline-flex min-h-10 items-center text-primary-900 transition-colors hover:text-accent-700">
                          تهران به {r.city}
                        </Link>
                      </th>
                      <td className="whitespace-nowrap py-1.5 ps-3 text-end text-[13px] font-black text-accent-700 sm:text-sm">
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
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-primary-900/20 px-6 text-center font-bold text-primary-900 transition-colors hover:border-accent-700 hover:text-accent-700 sm:w-auto"
          >
            جدول کامل تعرفه‌ها و قیمت کفی
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
