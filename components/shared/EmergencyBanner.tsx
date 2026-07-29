import { site, telLink } from "@/config/site"

/** نوار اضطراری بالای سایت — پیام سرعت پاسخ‌گویی + لینک تماس */
export function EmergencyBanner() {
  return (
    <div className="bg-danger-600 text-white">
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-sm font-bold">
        <span>
          خودروتان خراب شده؟ در تهران در {site.avgResponseTehran} کنار شما هستیم.
        </span>
        {/* در موبایل فقط پیام متنی — دکمه تماس به CTA غالب هیرو واگذار شده (کاهش تکرار) */}
        <a
          href={telLink()}
          data-analytics="call-click-banner"
          className="ltr-numbers hidden rounded-full bg-white/15 px-3 py-0.5 font-black underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:inline-block"
        >
          {site.primaryPhone.display}
        </a>
      </div>
    </div>
  )
}
