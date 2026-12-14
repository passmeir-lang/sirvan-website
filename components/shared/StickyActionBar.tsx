"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Phone } from "lucide-react"
import { site, telLink, waLink } from "@/config/site"
import { WhatsAppIcon } from "./WhatsAppIcon"
import { NAV_TOGGLE_EVENT } from "./nav-items"

/**
 * Mobile sticky bar as a floating glass dock: detached from the screen edges (12px sides,
 * 12px + safe-area bottom), smoked translucent surface with backdrop blur + saturation, a
 * hairline specular border and a soft shadow, so it reads over the dark showcase band and
 * over the light page below. Two single-line actions only — amber «تماس فوری» (right in RTL,
 * 44%) and the green WhatsApp request (left, 56%). `.glass-dock` in globals.css adds the
 * Safari prefix and an opaque fallback where backdrop-filter is unsupported.
 * Hidden (and inert) while the mobile menu drawer is open or a form field is focused;
 * body bottom padding in globals.css keeps the last footer link clear of the dock.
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
      className={`sticky-bar glass-dock fixed inset-x-3 bottom-[calc(12px_+_env(safe-area-inset-bottom,0px))] z-50 mx-auto max-w-md rounded-full border border-white/15 bg-[#111115]/65 p-1.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150 lg:hidden print:hidden ${visible ? "" : "pointer-events-none invisible"}`}
    >
      <div className="grid grid-cols-[minmax(0,44fr)_minmax(0,56fr)] gap-1.5">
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
          className={`${pill} bg-[#15803D] text-[clamp(11px,3.1vw,14px)] font-bold text-white hover:bg-[#166534]`}
        >
          <WhatsAppIcon className="h-5 w-5 shrink-0" />
          <span className="whitespace-nowrap">درخواست از طریق واتساپ</span>
        </a>
      </div>
    </nav>
  )
}
