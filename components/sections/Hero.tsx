import { KafiPriceChip } from "@/components/pricing/KafiPriceChip"
import Link from "next/link"
import { ArrowLeft, BadgeCheck, Clock, ShieldCheck, Truck } from "lucide-react"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { TrustChip } from "@/components/shared/TrustChip"
import { StartingPrices } from "@/components/pricing/PriceTables"
import type { PriceModel } from "@/components/pricing/price-model"
import { site } from "@/config/site"
import { SirvanImage } from "@/components/media/SirvanImage"
import { captionFor, heroPhoto } from "@/content/gallery"

/**
 * Brand hero with one responsive action group and a real fleet photograph.
 * Positioning 2026-12 «عدد، قبل از تماس»: the visitor sees real starting prices before
 * calling. `prices` is the build-time snapshot; StartingPrices swaps in live admin prices
 * after load, so the hero never hardcodes a number.
 */
export function Hero({ prices }: { prices: PriceModel }) {
  return (
    <div className="glass-hero relative isolate overflow-hidden text-white">
      <div className="relative mx-auto grid max-w-page items-center gap-8 px-4 py-5 md:px-8 md:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:py-20">
        <div className="glass-copy flex min-w-0 flex-col items-start gap-4 p-4 sm:gap-6 md:p-8">
          <p className="glass-pill inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-bold text-white/90">
            <Truck className="h-4 w-4 text-accent-500" aria-hidden="true" />
            کفی خودروبر · داخل تهران و بین‌شهری · شبانه‌روزی
          </p>
          <h1 className="max-w-3xl text-3xl leading-snug md:text-5xl md:leading-snug">
            {site.name}، کفی خودروبر تهران:{" "}
            <span className="text-accent-500">قیمت را قبل از تماس ببینید</span>
          </h1>
          <KafiPriceChip initial={prices} tone="dark" showEta showLink={false} className="w-full max-w-content" />
          <p className="max-w-content text-base text-white/70 md:text-lg">
            ورودی و نرخ هر کیلومتر را همین‌جا نوشته‌ایم؛ با برآورد آنلاین، عدد مسیرتان را در
            چند ثانیه ببینید. قیمت قطعی را قبل از اعزام می‌گوییم، بدون هزینه پنهان.
            شبانه‌روزی پاسخ می‌دهیم.
          </p>

          <div className="hero-actions" aria-label="راه‌های درخواست خودروبر">
            <CallButton size="lg" showNumber className="hero-call shadow-raised" />
            <WhatsAppButton size="lg" />
            <Link href="/estimate/" className="hero-estimate inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-4 py-3 text-sm font-bold text-white transition-colors hover:border-accent-500 hover:text-accent-500">
              محاسبه قیمت مسیر من
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          {/* عدد، قبل از تماس: قیمت‌های شروع از همان منبع /pricing */}
          <div className="w-full max-w-content">
            <StartingPrices tone="dark" initial={prices} />
            <Link
              href="/pricing/"
              className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-accent-500 underline underline-offset-4"
            >
              جدول کامل قیمت‌ها و تعرفه‌ها
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-2 flex flex-wrap gap-3">
            <TrustChip icon={Clock} label="۲۴ ساعته، ۷ روز هفته" />
            <TrustChip icon={ShieldCheck} label="بارنامه و بیمه‌نامه در حمل بین‌شهری" />
            <TrustChip icon={BadgeCheck} label="ناوگان کفی هیدرولیک مجهز" />
          </div>
        </div>

        <figure className="w-full">
          <div className="glass-photo overflow-hidden rounded-2xl shadow-overlay ring-1 ring-white/10">
            <SirvanImage
              photo={heroPhoto}
              sizes="(min-width: 1024px) 30rem, 100vw"
              priority
              className="h-full w-full"
              imgClassName="h-full w-full object-cover"
            />
          </div>
          <figcaption className="mt-3 text-sm leading-relaxed text-white/70">
            {captionFor(heroPhoto, "hero")}
          </figcaption>
        </figure>
      </div>
    </div>
  )
}
