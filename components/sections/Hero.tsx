import { BadgeCheck, Clock, ShieldCheck } from "lucide-react"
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
          {site.name}؛ امداد خودرو و حمل خودرو،{" "}
          <span className="text-accent-500">شبانه‌روزی و مطمئن</span>
        </h1>
        <p className="max-w-content text-base text-white/70 md:text-lg">
          هر ساعت از شبانه‌روز، در هر نقطه‌ای که باشید، ناوگان مجهز ما با بیمه حمل در کنار
          شماست. میانگین رسیدن به شما در تهران: {site.avgResponseTehran}.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <CallButton size="lg" showNumber />
          <WhatsAppButton size="lg" />
        </div>
        <div className="mt-2 flex flex-wrap gap-3">
          <TrustChip icon={Clock} label="۲۴ ساعته، ۷ روز هفته" />
          <TrustChip icon={ShieldCheck} label="بیمه حمل خودرو" />
          <TrustChip icon={BadgeCheck} label="ناوگان کفی مجهز" />
        </div>
      </div>
    </div>
  )
}
