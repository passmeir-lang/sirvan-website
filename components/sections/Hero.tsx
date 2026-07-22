import Link from "next/link"
import { ArrowLeft, BadgeCheck, Clock, ShieldCheck } from "lucide-react"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { TrustChip } from "@/components/shared/TrustChip"
import { site } from "@/config/site"

/**
 * هیروی تیره مطابق هویت برند — پیام اصلی + دو CTA + نشان‌های اعتماد.
 * بدون عکس سنگین — LCP همان تیتر است (سریع‌ترین حالت ممکن).
 */
export function Hero() {
  return (
    <div className="bg-primary-900 text-white">
      <div className="mx-auto flex max-w-page flex-col items-start gap-6 px-4 py-16 md:px-8 md:py-24">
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
          خودروی لوکس، صفر، تصادفی یا روشن‌نشو — روی کفی استاندارد، با مهار از طوقه چرخ و
          بیمه حمل، بدون یک متر حرکت روی زمین جابه‌جا می‌شود. امداد سیار و یدک‌کش هم در
          کنار شماست. میانگین رسیدن کفی در تهران: {site.avgResponseTehran}.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <CallButton size="lg" showNumber />
          <WhatsAppButton size="lg" />
          <Link
            href="/estimate/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 font-bold text-white transition-colors hover:border-accent-500 hover:text-accent-500"
          >
            برآورد آنلاین قیمت
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-2 flex flex-wrap gap-3">
          <TrustChip icon={Clock} label="۲۴ ساعته، ۷ روز هفته" />
          <TrustChip icon={ShieldCheck} label="بیمه حمل خودرو" />
          <TrustChip icon={BadgeCheck} label="ناوگان کفی هیدرولیک مجهز" />
        </div>
      </div>
    </div>
  )
}
