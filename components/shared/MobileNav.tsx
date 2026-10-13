"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, MessageCircle, Phone, X } from "lucide-react"

import { site, telLink, waLink } from "@/config/site"
import { activeHref, DRAWER_NAV, NAV_TOGGLE_EVENT } from "./nav-items"

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * منوی کشویی موبایل و تبلت (زیر ۱۲۸۰px).
 * ─────────────────────────────────────
 * • دکمه با aria-expanded / aria-controls
 * • پنل role="dialog" + aria-modal، تله فوکوس، بستن با Escape، کلیک پس‌زمینه
 *   و تغییر صفحه؛ فوکوس به دکمه برمی‌گردد
 * • قفل اسکرول بدنه هنگام باز بودن
 * • صفحه فعال با aria-current="page"
 * • safe-area آیفون و لمس‌گاه‌های ≥۴۸px
 * • از portal استفاده می‌کند چون هدر backdrop-filter دارد و موقعیت fixed
 *   فرزندانش را به خود هدر محدود می‌کرد.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const uid = useId()
  const panelId = `${uid}-panel`
  const titleId = `${uid}-title`

  useEffect(() => setMounted(true), [])

  const close = useCallback((restoreFocus = true) => {
    setOpen(false)
    if (restoreFocus) requestAnimationFrame(() => buttonRef.current?.focus())
  }, [])

  // بستن خودکار پس از رفتن به صفحه دیگر
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  // اعلام وضعیت به نوار تماس شناور + قفل اسکرول
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(NAV_TOGGLE_EVENT, { detail: { open } }))
    if (!open) return
    const { overflow } = document.body.style
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = overflow
    }
  }, [open])

  // فوکوس اولیه + تله فوکوس + Escape
  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus()
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault()
        close()
        return
      }
      if (e.key !== "Tab" || !panel) return
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return
      const firstEl = items[0]
      const lastEl = items[items.length - 1]
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault()
        lastEl.focus()
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault()
        firstEl.focus()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, close])

  // اگر کاربر پنجره را بزرگ کند (دسکتاپ کامل)، منو بسته شود
  useEffect(() => {
    if (!open) return
    const mq = window.matchMedia("(min-width: 1280px)")
    const onChange = () => mq.matches && close(false)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [open, close])

  const current = activeHref(
    pathname,
    DRAWER_NAV.flatMap((g) => g.items.map((i) => i.href)),
  )

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open ? "true" : "false"}
        aria-controls={panelId}
        aria-haspopup="dialog"
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-white/15 px-3 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70 xl:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
        <span>منو</span>
      </button>

      {mounted && open
        ? createPortal(
            <div className="fixed inset-0 z-[60] xl:hidden">
              <div
                className="absolute inset-0 bg-primary-950/70 backdrop-blur-sm"
                onClick={() => close()}
                aria-hidden="true"
              />
              <div
                ref={panelRef}
                id={panelId}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="glass-drawer absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col overflow-hidden bg-primary-900 text-white shadow-overlay"
              >
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4 pt-[env(safe-area-inset-top)]">
                  <p id={titleId} className="text-base font-black">
                    منوی سایت
                  </p>
                  <button
                    type="button"
                    onClick={() => close()}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70"
                    aria-label="بستن منو"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <nav
                  aria-label="منوی موبایل"
                  className="flex-1 overflow-y-auto overscroll-contain px-3 py-4"
                >
                  {DRAWER_NAV.map((group) => (
                    <div key={group.title} className="mb-4">
                      <p className="px-3 pb-1.5 text-xs font-bold text-white/60">
                        {group.title}
                      </p>
                      <ul className="space-y-0.5">
                        {group.items.map((item) => {
                          const active = item.href === current
                          return (
                            <li key={item.href}>
                              <Link
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                onClick={() => close(false)}
                                className={`flex min-h-12 items-center rounded-2xl px-3 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70 ${
                                  active
                                    ? "bg-accent-500/15 text-accent-100"
                                    : "text-white/90 hover:bg-white/5 hover:text-white"
                                }`}
                              >
                                {active ? (
                                  <span
                                    className="me-2 h-5 w-1 rounded-full bg-accent-500"
                                    aria-hidden="true"
                                  />
                                ) : null}
                                {item.label}
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  ))}
                </nav>

                <div className="shrink-0 space-y-2 border-t border-white/10 p-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
                  <a
                    href={telLink()}
                    data-analytics="call-click-drawer"
                    className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-accent-500 px-4 font-black text-primary-900 transition-colors hover:bg-accent-600"
                  >
                    <Phone className="h-5 w-5" aria-hidden="true" />
                    تماس فوری
                    <span className="ltr-numbers text-sm">
                      {site.primaryPhone.display}
                    </span>
                  </a>
                  <a
                    href={waLink()}
                    target="_blank"
                    rel="noopener"
                    data-analytics="whatsapp-click-drawer"
                    className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-success-600/40 bg-success-600/15 px-4 font-black text-success-100"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    گفتگو در واتساپ
                  </a>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
