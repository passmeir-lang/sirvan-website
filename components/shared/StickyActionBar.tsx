"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Phone } from "lucide-react"
import { site, telLink, waLink } from "@/config/site"
import { WhatsAppIcon } from "./WhatsAppIcon"
import { NAV_TOGGLE_EVENT } from "./nav-items"

/**
 * Mobile sticky bar: two conversion actions only — amber «تماس فوری» (right in RTL, 44%)
 * and the green WhatsApp request (left, 56%), both single-line (whitespace-nowrap).
 * A near-opaque dark rail with a soft top shadow keeps contrast over the dark showcase band
 * and over the light page below it.
 * Hidden (and inert) while the mobile menu drawer is open or a form field is focused;
 * body bottom padding in globals.css keeps footer links and FAQs uncovered.
 */
export function StickyActionBar() {
  const pathname = usePathname()
  const [navOpen, setNavOpen] = useState(false)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    const onToggle = (event: Event) =>
      setNavOpen(Boolean((event as CustomEvent<{ open: boolean }>).detail?.open))
    const onFocus = () =>
      queueMicrotask(() => {
        setEditing(
          Boolean(
            document.activeElement?.matches(
              "input, textarea, select, [contenteditable='true']",
            ),
          ),
        )
      })
    window.addEventListener(NAV_TOGGLE_EVENT, onToggle)
    document.addEventListener("focusin", onFocus)
    document.addEventListener("focusout", onFocus)
    return () => {
      window.removeEventListener(NAV_TOGGLE_EVENT, onToggle)
      document.removeEventListener("focusin", onFocus)
      document.removeEventListener("focusout", onFocus)
    }
  }, [])

  if (pathname?.startsWith("/admin")) return null
  const visible = !navOpen && !editing
  const onPricing = ["/pricing", "/estimate"].some((path) => pathname?.startsWith(path))
  const pill =
    "flex min-h-[52px] min-w-0 items-center justify-center gap-1.5 rounded-full px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"

  return (
    <nav
      aria-label="تماس سریع"
      aria-hidden={!visible}
      inert={!visible}
      data-bottom-nav
      className={`sticky-bar fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#0E0E11]/95 px-3 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 text-white shadow-[0_-8px_24px_rgba(0,0,0,.22)] backdrop-blur-md lg:hidden print:hidden ${visible ? "" : "pointer-events-none invisible"}`}
    >
      <div className="mx-auto grid max-w-xl grid-cols-[minmax(0,44fr)_minmax(0,56fr)] gap-2">
        <a
          href={telLink()}
          data-analytics="call-click-bottom-nav"
          aria-label={`تماس فوری با سیروان: ${site.primaryPhone.display}`}
          className={`${pill} bg-accent-500 text-[clamp(14px,4vw,16px)] font-black text-[#0A0A0C] hover:bg-accent-600`}
        >
          <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">تماس فوری</span>
        </a>
        <a
          href={waLink(onPricing ? site.whatsappPricingPrefill : undefined)}
          target="_blank"
          rel="noopener noreferrer"
          data-analytics="whatsapp-click-bottom-nav"
          aria-label="درخواست از طریق واتساپ (در تب جدید)"
          className={`${pill} bg-[#15803D] text-[clamp(11.5px,3.25vw,14px)] font-bold text-white hover:bg-[#166534]`}
        >
          <WhatsAppIcon className="h-5 w-5 shrink-0" />
          <span className="whitespace-nowrap">درخواست از طریق واتساپ</span>
        </a>
      </div>
    </nav>
  )
}
