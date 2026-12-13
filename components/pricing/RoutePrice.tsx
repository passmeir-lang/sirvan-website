"use client"

/**
 * components/pricing/RoutePrice.tsx — بلوک قیمت کل مسیر در صفحات /routes/[slug]
 * عدد اولیه در زمان ساخت (قیمت زندهٔ API یا defaults.ts) ساخته میشود تا HTML ایستا
 * برای موتور جستوجو همان قیمت واقعی را داشته باشد؛ پس از بارگذاری، قیمت زندهٔ پنل
 * جایگزین میشود. هیچ عددی اینجا نوشته نشده.
 */

import Link from "next/link"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { site, waLink } from "@/config/site"
import { toman } from "@/lib/format-toman"
import { usePricingConfigState } from "@/lib/use-pricing-config"
import { computeRoutePrice, routePriceText, type RoutePriceModel } from "./price-model"

type Props = {
  destination: string
  tariffCities?: string[]
  /** قیمت زمان ساخت از سرور */
  initial: RoutePriceModel | null
  /** توضیح اختصاصی مسیر (مثلاً عبور دریایی کیش) */
  note?: string
}

export function RoutePrice({ destination, tariffCities, initial, note }: Props) {
  const state = usePricingConfigState()
  const price =
    state.status === "live" && state.config
      ? computeRoutePrice(state.config, tariffCities)
      : initial
  if (!price) return null

  return (
    <section
      aria-label={`قیمت حمل خودرو تهران به ${destination}`}
      className="mt-5 max-w-content rounded-2xl border border-primary-900/10 bg-white p-5 shadow-ambient"
    >
      <p className="text-sm font-bold text-primary-500">
        {price.kind === "tariff"
          ? `قیمت کل مسیر تهران ← ${destination}`
          : `قیمت حمل تهران ← ${destination}`}
      </p>
      <p className="mt-1 text-2xl font-black text-primary-900 md:text-3xl">
        {price.kind === "tariff"
          ? routePriceText(price)
          : `ورودی ${toman(price.base)} + هر کیلومتر ${toman(price.perKm)}`}
      </p>
      <ul className="mt-3 grid gap-1 text-sm leading-7 text-primary-500">
        <li>
          {price.kind === "tariff"
            ? "مبلغ کل مسیر طبق جدول تعرفه؛ کیلومتر جداگانه حساب نمیشود."
            : "برای این مسیر جدول تعرفهٔ ثابت نداریم؛ مبلغ از مسافت واقعی مسیر حساب و پیش از حرکت قطعی میشود."}
        </li>
        {price.cityEntryFee > 0 && (
          <li>
            اگر خودرو از داخل شهر تهران جمعآوری شود، ورودیهٔ {toman(price.cityEntryFee)} اضافه
            میشود.
          </li>
        )}
        <li>بارنامهٔ رسمی و بیمهٔ حمل جداست و پیش از حرکت اعلام میشود.</li>
        {note && <li>{note}</li>}
      </ul>
      <div className="mt-4 flex flex-wrap gap-3">
        <CallButton label="استعلام قیمت این مسیر" showNumber />
        <WhatsAppButton label="قیمت در واتساپ" href={waLink(site.whatsappPricingPrefill)} />
      </div>
      <p className="mt-3 text-sm text-primary-500">
        <Link
          href="/pricing/#bein-shahri"
          className="font-bold text-accent-700 underline underline-offset-4"
        >
          جدول قیمت حمل خودرو بینشهری
        </Link>
        {" · "}
        <Link href="/estimate/" className="font-bold text-accent-700 underline underline-offset-4">
          برآورد آنلاین مسیر
        </Link>
      </p>
    </section>
  )
}
