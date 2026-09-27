import Link from "next/link"
import { ArrowLeft, BadgeCheck, Clock, MessageCircle, ShieldCheck } from "lucide-react"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { TrustChip } from "@/components/shared/TrustChip"
import { site, waLink } from "@/config/site"
import { SirvanImage } from "@/components/media/SirvanImage"
import { captionFor, heroPhoto } from "@/content/gallery"

/**
 * هیروی تیره مطابق هویت برند — سلسله‌مراتب CTA بازطراحی‌شده:
 *
 * موبایل: فقط یک CTA غالب (تماس) بالای فولد — واتساپ و برآورد قیمت
 * به‌صورت اقدامات ثانویه کم‌وزن زیر آن قرار می‌گیرند (کاهش بار شناختی).
 * دسکتاپ: چیدمان قبلی تقریباً بدون تغییر حفظ شده است.
 * تصویر هیرو یک عکس واقعی از حمل انجام‌شده است: در دسکتاپ ستون دوم و در موبایل زیر
 * CTA قرار می‌گیرد تا LCP همچنان تیتر بماند. تنها تصویر سایت با fetchPriority=high.
 */
export function Hero() {
  return (
    <div className="relative isolate overflow-hidden bg-primary-900 text-white">
      {/* پس‌زمینه پرمیوم دسکتاپ — هاله‌های کهربایی بسیار ملایم + خط نور در لبه بالا */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
      >
        <div className="absolute -top-40 start-[-8rem] h-[26rem] w-[26rem] rounded-full bg-accent-500/10 blur-3xl" />
        <div className="absolute -bottom-48 end-[-10rem] h-[30rem] w-[30rem] rounded-full bg-accent-500/[0.06] blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      </div>
      <div className="relative mx-auto grid max-w-page items-center gap-10 px-4 py-14 md:px-8 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:py-24">
        <div className="flex flex-col items-start gap-6">
          <p className="inline-flex items-center gap-2 rounded-full bg-success-600/15 px-4 py-1.5 text-sm font-bold text-success-100">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-600 opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success-600" />
            </span>
            همین حالا آماده اعزام هستیم
          </p>
          <h1 className="max-w-3xl text-3xl leading-snug md:text-5xl md:leading-snug">
            {site.name}؛ متخصص کفی خودروبر و{" "}
            <span className="text-accent-500">حمل امن خودرو با کفی</span>
          </h1>
          <p className="max-w-content text-base text-white/70 md:text-lg">
            خودروی لوکس، صفر، تصادفی یا روشن‌نشو — روی کفی استاندارد، با مهار از طوقه چرخ
            و بیمه حمل، بدون یک متر حرکت روی زمین جابه‌جا می‌شود. امداد سیار و یدک‌کش هم
            در کنار شماست. میانگین رسیدن کفی در تهران: {site.avgResponseTehran}.
          </p>

          {/* CTA اصلی — در موبایل تنها دکمه غالب، تمام‌عرض */}
          <div className="w-full sm:w-auto">
            <CallButton size="lg" showNumber className="w-full shadow-raised sm:w-auto" />

            {/* اقدامات ثانویه موبایل — کم‌وزن، بدون رقابت بصری با CTA اصلی */}
            <div className="mt-3 flex items-center justify-center gap-5 sm:hidden">
              <a
                href={waLink()}
                target="_blank"
                rel="noopener"
                data-analytics="whatsapp-click"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-success-100/90 transition-colors active:text-success-100"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                پیام در واتساپ
              </a>
              <span aria-hidden="true" className="h-4 w-px bg-white/20" />
              <Link
                href="/estimate/"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-white/75 transition-colors active:text-white"
              >
                برآورد آنلاین قیمت
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {/* دسکتاپ — چیدمان سه‌دکمه‌ای قبلی */}
            <div className="mt-0 hidden items-center gap-4 sm:mt-4 sm:flex sm:flex-wrap">
              <WhatsAppButton size="lg" />
              <Link
                href="/estimate/"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 font-bold text-white transition-colors hover:border-accent-500 hover:text-accent-500"
              >
                برآورد آنلاین قیمت
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap gap-3">
            <TrustChip icon={Clock} label="۲۴ ساعته، ۷ روز هفته" />
            <TrustChip icon={ShieldCheck} label="بیمه حمل خودرو" />
            <TrustChip icon={BadgeCheck} label="ناوگان کفی هیدرولیک مجهز" />
          </div>
        </div>

        {/* عکس واقعی از یک حمل انجام‌شده — تنها تصویر سایت که با اولویت بالا بارگذاری می‌شود */}
        <figure className="w-full">
          <div className="overflow-hidden rounded-2xl shadow-overlay ring-1 ring-white/10">
            <SirvanImage
              photo={heroPhoto}
              sizes="(min-width: 1024px) 30rem, 100vw"
              priority
              className="h-full w-full"
              imgClassName="h-full w-full object-cover"
            />
          </div>
          <figcaption className="mt-3 text-xs leading-relaxed text-white/50">
            {captionFor(heroPhoto, "hero")}
          </figcaption>
        </figure>
      </div>
    </div>
  )
}
