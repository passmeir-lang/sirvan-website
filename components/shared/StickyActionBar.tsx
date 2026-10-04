"use client"

import { useEffect, useState } from "react"
import { MessageCircle, Phone } from "lucide-react"
import { site, telLink, waLink } from "@/config/site"
import { NAV_TOGGLE_EVENT } from "./nav-items"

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
  const [scrolled, setScrolled] = useState(false)
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 240)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // وقتی منوی کشویی باز است، نوار شناور پنهان می‌شود (خود منو دکمه تماس دارد)
  useEffect(() => {
    const onToggle = (e: Event) =>
      setNavOpen(Boolean((e as CustomEvent<{ open: boolean }>).detail?.open))
    window.addEventListener(NAV_TOGGLE_EVENT, onToggle)
    return () => window.removeEventListener(NAV_TOGGLE_EVENT, onToggle)
  }, [])

  const visible = scrolled && !navOpen

  return (
    <nav
      aria-label="تماس سریع"
      aria-hidden={!visible}
      /* inert: وقتی نوار پنهان است، دکمه‌هایش با Tab هم قابل دسترسی نباشند (WCAG 2.4.7/4.1.2) */
      inert={!visible}
      className={`fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] transition-all duration-300 ease-out motion-reduce:transition-none lg:hidden ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-6 opacity-0"
      }`}
    >
      <div className="mx-auto flex max-w-md items-stretch gap-2 rounded-[1.75rem] border border-white/10 bg-primary-900/85 p-2 shadow-overlay backdrop-blur-xl supports-[backdrop-filter]:bg-primary-900/70">
        <a
          href={telLink()}
          data-analytics="call-click-sticky"
          className="flex min-h-14 flex-1 items-center justify-center gap-3 rounded-3xl bg-accent-500 px-4 text-primary-900 transition-transform duration-150 active:scale-[0.97] motion-reduce:active:scale-100"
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
          target="_blank"
          rel="noopener"
          data-analytics="whatsapp-click-sticky"
          aria-label="گفتگو در واتساپ"
          className="flex min-h-14 items-center justify-center gap-2 rounded-3xl border border-success-600/40 bg-success-600/15 px-5 text-sm font-black text-success-100 transition-transform duration-150 active:scale-[0.97] motion-reduce:active:scale-100"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          واتساپ
        </a>
      </div>
    </nav>
  )
}
