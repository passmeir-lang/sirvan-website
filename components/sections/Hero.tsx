import Link from "next/link"
import { Calculator, ChevronLeft, Clock, Phone, ShieldCheck, Truck } from "lucide-react"
import { HeroPriceCard } from "@/components/pricing/HeroPriceCard"
import type { PriceModel } from "@/components/pricing/price-model"
import { SirvanImage } from "@/components/media/SirvanImage"
import { site, telLink } from "@/config/site"
import { heroPhoto } from "@/content/gallery"
import { cn } from "@/lib/utils"

/**
 * Short micro-labels so all three sit on exactly one line in equal columns; the full
 * «بیمه و بارنامه رسمی» wording stays in TrustBadges and the light sections below.
 */
const TRUST = [
  { icon: Clock, label: "۲۴ ساعته" },
  { icon: Truck, label: "کفی مجهز" },
  { icon: ShieldCheck, label: "بیمه‌نامه حمل" },
]

/**
 * Mobile-first dark hero (2026-12 redesign): status pill → single H1 → one-line promise →
 * real Sirvan fleet photo (content/gallery.ts heroPhoto) faded into the charcoal background →
 * live base-fare card → call / estimate CTAs → 3-item trust row.
 * `prices` is the build-time snapshot; HeroPriceCard swaps in live admin prices after load,
 * so no number is hardcoded. WhatsApp lives only in the mobile sticky bar, never here.
 * Desktop: two columns (copy + actions on the right, photo on the left in RTL).
 */
export function Hero({ prices }: { prices: PriceModel }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="home-hero relative isolate overflow-hidden bg-[#0A0A0C] text-white"
    >
      <div className="mx-auto grid max-w-page lg:grid-cols-2 lg:items-center lg:gap-x-12 lg:px-8 lg:py-16">
        <div className="px-4 pt-6 text-center lg:col-start-1 lg:row-start-1 lg:px-0 lg:pt-0 lg:text-start">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-4 py-1.5 text-sm font-bold text-white/90">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-[#22C55E] shadow-[0_0_0_3px_rgba(34,197,94,.18)]"
              aria-hidden="true"
            />
            شبانه‌روزی در تهران
          </p>
          <h1
            id="hero-title"
            className="mt-4 font-display text-[clamp(2rem,9.5vw,3.75rem)] font-black leading-[1.25] lg:mt-6"
          >
            <span className="block">خودروبر شبانه‌روزی</span>
            <span className="block text-accent-500">تهران</span>
          </h1>
          <p className="mt-3 text-[15px] leading-7 text-white/80 md:text-lg">
            قیمت شفاف، اعزام سریع و حمل ایمن خودرو
          </p>
          <span
            aria-hidden="true"
            className="mx-auto mt-4 block h-1 w-16 rounded-full bg-accent-500 lg:mx-0"
          />
        </div>

        <div className="relative mt-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <div className="relative aspect-[4/3] w-full overflow-hidden lg:rounded-3xl lg:border lg:border-white/10">
            <SirvanImage
              photo={heroPhoto}
              sizes="(min-width: 1024px) 36rem, 100vw"
              priority
              className="h-full w-full"
              imgClassName="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,#0A0A0C_0%,transparent_24%,transparent_60%,#0A0A0C_100%)] lg:bg-[linear-gradient(to_bottom,transparent_55%,rgba(10,10,12,.7)_100%)]"
            />
          </div>
        </div>

        <div className="relative z-10 -mt-12 px-4 pb-8 lg:col-start-1 lg:row-start-2 lg:mt-8 lg:px-0 lg:pb-0">
          <div className="mx-auto max-w-md lg:mx-0">
            <HeroPriceCard initial={prices} />

            <div role="group" aria-label="راه‌های درخواست خودروبر" className="mt-5 flex flex-col gap-3">
              <a
                href={telLink()}
                data-analytics="call-click-hero"
                className="flex min-h-[52px] w-full items-center gap-3 rounded-full bg-accent-500 px-5 py-3 font-black text-[#0A0A0C] shadow-[0_10px_28px_rgba(245,166,35,.25)] transition-colors hover:bg-accent-600"
              >
                <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="flex-1 whitespace-nowrap text-center text-[15px] leading-6 sm:text-base">
                  تماس فوری و درخواست خودروبر
                </span>
                <ChevronLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="sr-only">{` — ${site.primaryPhone.display}`}</span>
              </a>
              <Link
                href="/estimate/"
                className="flex min-h-[52px] w-full items-center gap-3 rounded-full border border-white/25 px-5 py-3 font-bold text-white transition-colors hover:border-accent-500 hover:text-accent-500"
              >
                <Calculator className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="flex-1 whitespace-nowrap text-center text-[15px] leading-6 sm:text-base">
                  محاسبه آنلاین هزینه حمل
                </span>
                <ChevronLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
              </Link>
            </div>

            <ul
              data-hero-trust
              className="mt-6 grid grid-cols-[repeat(3,minmax(0,1fr))] items-stretch border-t border-white/10 pt-5"
            >
              {TRUST.map(({ icon: Icon, label }, i) => (
                <li
                  key={label}
                  className={cn(
                    "flex h-full min-w-0 flex-col items-center gap-2 px-1 text-center",
                    i > 0 && "border-s border-white/10",
                  )}
                >
                  <Icon className="h-6 w-6 text-accent-500" strokeWidth={1.75} aria-hidden="true" />
                  <span className="whitespace-nowrap text-[clamp(12px,3.5vw,14px)] font-bold leading-5 text-white">
                    {label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
