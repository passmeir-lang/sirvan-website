"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Calculator, House, MessageCircle, Phone, Truck } from "lucide-react"
import { site, telLink, waLink } from "@/config/site"
import { NAV_TOGGLE_EVENT } from "./nav-items"

/** پنج مسیر اصلی، همیشه در دسترس موبایل؛ جایگزین نوار شناور قبلی. */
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
  const servicesActive = ["/services", "/khodrobar", "/expert"].some((path) =>
    pathname?.startsWith(path),
  )
  const linkClass =
    "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-500"
  const iconClass = "h-5 w-5 shrink-0"
  const onPricing = ["/pricing", "/estimate"].some((path) => pathname?.startsWith(path))

  return (
    <nav
      aria-label="دسترسی سریع پایین صفحه"
      aria-hidden={!visible}
      inert={!visible}
      data-bottom-nav
      className={`glass-dock-wrap fixed inset-x-0 bottom-0 z-50 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 text-white lg:hidden print:hidden ${visible ? "" : "pointer-events-none invisible"}`}
    >
      <div className="glass-dock mx-auto grid max-w-xl grid-cols-5 gap-1">
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className={`${linkClass} ${pathname === "/" ? "bg-white/10 text-accent-500" : "text-white hover:bg-white/10"}`}
        >
          <House className={iconClass} aria-hidden="true" />
          خانه
        </Link>
        <Link
          href="/services/"
          aria-current={servicesActive ? "location" : undefined}
          className={`${linkClass} ${servicesActive ? "bg-white/10 text-accent-500" : "text-white hover:bg-white/10"}`}
        >
          <Truck className={iconClass} aria-hidden="true" />
          خدمات
        </Link>
        <Link
          href="/estimate/"
          aria-label="برآورد آنلاین قیمت"
          aria-current={pathname?.startsWith("/estimate") ? "page" : undefined}
          className={`${linkClass} ${pathname?.startsWith("/estimate") ? "bg-white/10 text-accent-500" : "text-white hover:bg-white/10"}`}
        >
          <Calculator className={iconClass} aria-hidden="true" />
          قیمت
        </Link>
        <a
          href={waLink(onPricing ? site.whatsappPricingPrefill : undefined)}
          target="_blank"
          rel="noopener noreferrer"
          data-analytics="whatsapp-click-bottom-nav"
          aria-label="پیام در واتساپ (در تب جدید)"
          className={`${linkClass} dock-action dock-action-whatsapp`}
        >
          <span className="dock-action-icon" aria-hidden="true">
            <MessageCircle className={iconClass} />
          </span>
          واتساپ
        </a>
        <a
          href={telLink()}
          data-analytics="call-click-bottom-nav"
          aria-label={`تماس فوری با سیروان: ${site.primaryPhone.display}`}
          className={`${linkClass} dock-action dock-action-call`}
        >
          <span className="dock-action-icon" aria-hidden="true">
            <Phone className={iconClass} />
          </span>
          تماس
        </a>
      </div>
    </nav>
  )
}
