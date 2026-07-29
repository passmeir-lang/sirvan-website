"use client"

import { useEffect, useState } from "react"
import { MessageCircle, Phone } from "lucide-react"
import { site, telLink, waLink } from "@/config/site"

/**
 * نوار اقدام شناور موبایل — مهم‌ترین عنصر تبدیل سایت.
 *
 * طراحی پرمیوم شناور (Glassmorphism):
 * - کانتینر شناور با فاصله از لبه‌ها، گوشه‌های گرد، بلر پس‌زمینه و سایه نرم
 * - پشتیبانی safe-area آیفون/اندروید
 * - فقط پس از عبور از CTA اصلی هیرو ظاهر می‌شود تا بالای صفحه
 *   فقط یک CTA غالب دیده شود (کاهش تکرار دکمه‌های تماس)
 * - لمس‌گاه بزرگ (≥۵۶px) + مایکرواینترکشن فشرده‌شدن
 * - فقط در موبایل/تبلت نمایش داده می‌شود
 */
export function StickyActionBar() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 240)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <nav
      aria-label="تماس سریع"
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-floating px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] transition-all duration-300 ease-out motion-reduce:transition-none lg:hidden ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-6 opacity-0"
      }`}
    >
      <div className="mx-auto flex max-w-md items-stretch gap-2 rounded-3xl border border-white/10 bg-primary-900/85 p-2 shadow-overlay backdrop-blur-xl supports-[backdrop-filter]:bg-primary-900/70">
        <a
          href={telLink()}
          tabIndex={visible ? 0 : -1}
          data-analytics="call-click-sticky"
          className="flex min-h-14 flex-1 items-center justify-center gap-3 rounded-2xl bg-accent-500 px-4 text-primary-900 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 active:scale-[0.97] motion-reduce:active:scale-100"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-900/10">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col items-start leading-tight">
            <span className="text-sm font-black">تماس فوری</span>
            <span className="ltr-numbers text-2xs font-bold opacity-80">
              {site.primaryPhone.display}
            </span>
          </span>
        </a>
        <a
          href={waLink()}
          tabIndex={visible ? 0 : -1}
          target="_blank"
          rel="noopener"
          data-analytics="whatsapp-click-sticky"
          aria-label="گفتگو در واتساپ"
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-success-600/40 bg-success-600/15 px-5 text-sm font-black text-success-100 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success-100/80 active:scale-[0.97] motion-reduce:active:scale-100"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          واتساپ
        </a>
      </div>
    </nav>
  )
}
