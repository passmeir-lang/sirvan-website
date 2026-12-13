"use client"

/**
 * components/pricing/PriceFirstCta.tsx — CTA قیمتمحور داخل مقالههای پرترافیک مجله
 * هیچ عددی اینجا نوشته نشده؛ قیمت زمان ساخت از سرور میآید و پس از بارگذاری با
 * قیمت زندهٔ پنل جایگزین میشود (همان الگوی StartingPrices و RoutePrice).
 */

import Link from "next/link"
import { useMemo } from "react"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { CallButton } from "@/components/shared/CallButton"
import { toman } from "@/lib/format-toman"
import { usePricingConfigState } from "@/lib/use-pricing-config"
import { computePrices, formatRange, type PriceModel } from "./price-model"

export type PriceFirstCtaVariant = "delivery" | "intercity" | "kish"
type Stage = "early" | "late"

const COPY: Record<
  PriceFirstCtaVariant,
  { title: Record<Stage, string>; body: string; primary: string; primaryHref?: string; pricingHref: string; fine: string }
> = {
  delivery: {
    title: {
      early: "این چکلیست را کارشناس ما در محل تحویل پر میکند",
      late: "قیمت را قبل از تماس ببینید: کارشناسی و کفی تا درب منزل",
    },
    body: "کارشناس خودرو همراه کفی به محل تحویل میآید، پیش از بارگیری خودرو را بررسی میکند و گزارش مکتوب میدهد. بارگیری فقط پس از تأیید شما انجام میشود و خودرو بدون یک متر حرکت روی زمین تا درب منزل میرسد.",
    primary: "تحویل از نمایندگی تا درب منزل",
    pricingHref: "/pricing/#kafi-tehran",
    fine: "مبلغ قطعی پیش از اعزام اعلام میشود؛ بدون هزینهٔ پنهان. شبانهروزی پاسخ میدهیم.",
  },
  intercity: {
    title: {
      early: "بدون سفر بخرید: کارشناس در شهر مبدأ، کفی تا درب خانه",
      late: "هزینهٔ حمل از شهر دیگر را قبل از تماس ببینید",
    },
    body: "کارشناس پیش از پرداخت نهایی خودرو را در محل بررسی میکند و گزارش مکتوب میدهد. فقط پس از تأیید شما خودرو بارگیری میشود و با بارنامهٔ رسمی تا درب خانه میرسد.",
    primary: "دریافت خودرو از شهر دیگر تا درب منزل",
    pricingHref: "/pricing/#bein-shahri",
    fine: "مبلغ جدول برای مسیر تهران به هر شهر است؛ مبلغ مسیر برگشت به تهران و هزینهٔ بارنامه و بیمهٔ حمل پیش از حرکت اعلام و قطعی میشود.",
  },
  kish: {
    title: {
      early: "قیمت حمل خودرو تهران به کیش را قبل از تماس ببینید",
      late: "یک مبلغ تا کیش: کفی تا بندر + عبور با لندینگ‌کرافت",
    },
    body: "خودرو با کفی و بدون کارکرد از تهران تا بندر می‌رود، با لندینگ‌کرافت به جزیره می‌رسد و در کیش تحویل داده می‌شود. هماهنگی بلیت شناور، نوبت بندر و مدارک تردد با تیم سیروان است.",
    primary: "حمل خودرو تهران به کیش",
    primaryHref: "/routes/tehran-kish/",
    pricingHref: "/pricing/#bein-shahri",
    fine: "مبلغ مسیر تهران به کیش شامل هزینه عبور دریایی (لندینگ‌کرافت) تا جزیره کیش است. حمل برگشت جداگانه هماهنگ می‌شود.",
  },
}

/** شهرهای نمونه در CTA بینشهری؛ باید با PRICE_TABLE_ROUTES یکی باشد */
const INTERCITY_CITIES = ["قم", "اصفهان", "مشهد"]

/** CTA مقالهٔ کیش فقط تعرفهٔ همان مسیر را نشان می‌دهد */
const KISH_CITIES = ["کیش"]

export function PriceFirstCta({
  variant,
  stage,
  initial,
}: {
  variant: PriceFirstCtaVariant
  stage: Stage
  /** قیمت زمان ساخت از سرور */
  initial: PriceModel
}) {
  const state = usePricingConfigState()
  const live = state.status === "live" ? state.config : null
  const p = useMemo(() => (live ? computePrices(live) : initial), [live, initial])
  const copy = COPY[variant]

  const chips: { label: string; value: string }[] = []
  if (variant === "delivery" && p.kafi) {
    chips.push({
      label: "کفی داخل تهران",
      value: `ورودی ${toman(p.kafi.basePrice)} + هر کیلومتر ${toman(p.kafi.perKm ?? p.general.cityPerKm)}`,
    })
  }
  if (variant !== "kish" && p.expert && p.inspectionFee > 0) {
    chips.push({ label: "کارشناسی همراه حمل", value: `${toman(p.inspectionFee)} ثابت` })
  }
  if (variant === "intercity" || variant === "kish") {
    const cities = variant === "kish" ? KISH_CITIES : INTERCITY_CITIES
    for (const r of p.routes) {
      if (!cities.includes(r.city)) continue
      chips.push({
        label: `تهران–${r.city}`,
        value: r.max ? formatRange(r.min, r.max) : toman(r.min),
      })
    }
  }

  return (
    <aside
      aria-label={copy.title[stage]}
      className="my-10 rounded-2xl border border-accent-500/30 bg-accent-100/40 p-5 md:p-6"
    >
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-accent-700" aria-hidden="true" />
        <div>
          <p className="text-lg font-black leading-8">{copy.title[stage]}</p>
          <p className="mt-2 text-sm leading-7 text-primary-500">{copy.body}</p>
        </div>
      </div>
      {chips.length > 0 && (
        <dl className="mt-4 grid gap-2 sm:grid-cols-2">
          {chips.map((c) => (
            <div key={c.label} className="rounded-xl border border-primary-900/10 bg-white p-3">
              <dt className="text-xs text-primary-500">{c.label}</dt>
              <dd className="mt-1 text-base font-black text-primary-900">{c.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <CallButton label="تماس و قیمت قطعی" showNumber analytics={`call-click-blog-${variant}`} />
        <Link
          href={copy.primaryHref ?? "/expert/dealer-to-home/"}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary-900 px-5 py-3 text-sm font-black text-white transition-colors hover:bg-primary-800"
        >
          {copy.primary}
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link href={copy.pricingHref} className="font-bold text-accent-700 underline underline-offset-4">
          جدول کامل قیمتها
        </Link>
        <Link href="/estimate/" className="font-bold text-accent-700 underline underline-offset-4">
          برآورد آنلاین قیمت مسیر شما
        </Link>
      </p>
      <p className="mt-3 text-xs leading-6 text-primary-500">{copy.fine}</p>
    </aside>
  )
}
