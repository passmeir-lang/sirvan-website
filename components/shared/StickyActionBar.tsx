"use client"

import { usePathname } from "next/navigation"
import { useEffect, useLayoutEffect, useState } from "react"
import { Phone } from "lucide-react"
import { site, telLink, waLink } from "@/config/site"
import { WhatsAppIcon } from "./WhatsAppIcon"
import { NAV_TOGGLE_EVENT } from "./nav-items"

/** Call / WhatsApp actions inside <main> that make the sticky bar redundant while on screen. */
const CTA_SELECTOR = [
  'a[href^="tel:"]',
  'a[href*="wa.me"]',
  'a[href*="whatsapp.com"]',
  '[data-analytics*="call-click"]',
  '[data-analytics*="whatsapp-click"]',
].join(",")
/** Button-sized only: an inline phone number in article prose must not hide the bar. */
const MIN_CTA_HEIGHT = 38
/** Hide while ≥15% of an inline CTA is in view; reappear promptly once it is scrolled past. */
const CTA_THRESHOLD = 0.15

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

function isProminentCta(el: Element): boolean {
  if (el.closest("[data-bottom-nav], [data-sticky-ignore]")) return false
  if (el.hasAttribute("data-sticky-cta")) return true
  const style = getComputedStyle(el)
  if (style.display === "none" || style.visibility === "hidden") return false
  if (style.display === "inline" && el.closest("p")) return false
  return el.getBoundingClientRect().height >= MIN_CTA_HEIGHT
}

/** Same rule as the observer threshold, measured synchronously (no first-paint flash). */
function ctaRatioInView(el: Element): number {
  const r = el.getBoundingClientRect()
  if (r.width <= 0 || r.height <= 0) return 0
  const h = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0)
  const w = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0)
  return h <= 0 || w <= 0 ? 0 : (h * w) / (r.width * r.height)
}

/**
 * Mobile sticky bar: a floating smoked-glass dock (44% amber «تماس فوری» + 56% green WhatsApp,
 * single-line labels) inside a full-width bottom zone whose `.sticky-blur` layer gives a
 * progressive (feathered) backdrop blur — strongest at the screen edge, fading to none upward —
 * over both the dark showcase band and the light sections below (see globals.css).
 *
 * Always mounted. Hidden (opacity 0 + 16px down, pointer-events none, inert + aria-hidden; blur
 * and dock fade/slide together over 300ms, identically in and out) while:
 *  - any button-sized Call / WhatsApp CTA inside <main> is in view (IntersectionObserver,
 *    re-scanned on route change, DOM changes and resize; header/footer/drawer are never observed),
 *  - the mobile menu drawer is open, or a form field is focused.
 * It starts hidden and is measured before first paint, so above-the-fold CTAs never flash it.
 */
export function StickyActionBar() {
  const pathname = usePathname()
  const [navOpen, setNavOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [ctaInView, setCtaInView] = useState(true)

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

  useIsomorphicLayoutEffect(() => {
    if (pathname?.startsWith("/admin")) return
    const main = document.getElementById("main-content") ?? document.querySelector("main")
    if (!main || typeof IntersectionObserver === "undefined") {
      setCtaInView(false)
      return
    }
    const visibleCtas = new Set<Element>()
    let observed = new Set<Element>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= CTA_THRESHOLD - 0.001)
            visibleCtas.add(entry.target)
          else visibleCtas.delete(entry.target)
        }
        setCtaInView(visibleCtas.size > 0)
      },
      { threshold: [0, CTA_THRESHOLD] },
    )
    const scan = () => {
      const next = new Set(Array.from(main.querySelectorAll(CTA_SELECTOR)).filter(isProminentCta))
      for (const el of observed)
        if (!next.has(el)) {
          io.unobserve(el)
          visibleCtas.delete(el)
        }
      for (const el of next) {
        if (!observed.has(el)) io.observe(el)
        if (ctaRatioInView(el) >= CTA_THRESHOLD) visibleCtas.add(el)
        else visibleCtas.delete(el)
      }
      observed = next
      setCtaInView(visibleCtas.size > 0)
    }
    scan()
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(scan)
    }
    const mutations = new MutationObserver(schedule)
    mutations.observe(main, { childList: true, subtree: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(frame)
      mutations.disconnect()
      io.disconnect()
      window.removeEventListener("resize", schedule)
    }
  }, [pathname])

  if (pathname?.startsWith("/admin")) return null
  const visible = !navOpen && !editing && !ctaInView
  const onPricing = ["/pricing", "/estimate"].some((path) => pathname?.startsWith(path))
  // Symmetric enter/exit on each layer (not on the zone: opacity/will-change on a parent becomes a
  // backdrop root and kills the children's blur). No `visibility` toggle, so the blur layers stay
  // composited while hidden and never re-rasterize (pop) on the first frame of the entrance.
  const motion = `transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform] motion-reduce:transition-none ${
    visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
  }`
  const pill =
    "flex min-h-[52px] min-w-0 items-center justify-center gap-1.5 rounded-full px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"

  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      data-sticky-zone
      data-visible={visible ? "true" : "false"}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-[calc(116px_+_env(safe-area-inset-bottom,0px))] lg:hidden print:hidden"
    >
      <div aria-hidden="true" className={`sticky-blur pointer-events-none absolute inset-0 ${motion}`} />
      <nav
        aria-label="تماس سریع"
        data-bottom-nav
        className={`sticky-bar glass-dock absolute inset-x-3 bottom-[calc(12px_+_env(safe-area-inset-bottom,0px))] mx-auto max-w-md rounded-full border border-white/15 bg-[#111115]/60 p-1.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150 ${motion} ${visible ? "pointer-events-auto" : "pointer-events-none"}`}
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
    </div>
  )
}
