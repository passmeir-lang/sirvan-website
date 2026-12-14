import Link from "next/link"
import { Phone } from "lucide-react"
import { LogoMark } from "@/components/shared/Logo"
import { site, telLink } from "@/config/site"
import { HeaderNav } from "@/components/shared/HeaderNav"
import { MobileNav } from "@/components/shared/MobileNav"

/**
 * Slim dark header (2026-12 redesign), one row:
 *   • right (RTL): hamburger (below 1280px) + flatbed mark + stacked «سیروان» / «خودروبر»
 *   • middle (≥1024px): HeaderNav
 *   • left: below 1024px a compact outlined «تماس» pill; from 1024px the amber number button
 *     (the mobile sticky bar is hidden there).
 * It sits in normal flow (sticky), so pages need no top offset under it.
 * Restrained glass: 80% charcoal + 12px blur / 1.25 saturation (explicit -webkit- for Safari < 18,
 * which autoprefixer does not emit for Tailwind's var-based filter) and a white/10 hairline, so the
 * logo, hamburger and «تماس» pill stay legible over the dark hero and the light sections below.
 */
export function Header() {
  return (
    <header className="site-header sticky top-0 z-40 border-b border-white/10 bg-[#0A0A0C]/80 text-white backdrop-blur-md backdrop-saturate-[1.25] [-webkit-backdrop-filter:blur(12px)_saturate(1.25)] print:static">
      <div className="mx-auto flex h-14 max-w-page items-center justify-between gap-2 px-2 sm:px-4 md:h-16 md:px-8">
        <div className="flex min-w-0 items-center gap-1">
          <MobileNav />
          <Link
            href="/"
            aria-label={site.name}
            className="flex shrink-0 items-center gap-2 rounded-lg px-1 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70"
          >
            <LogoMark className="h-7 w-auto text-white md:h-8" />
            <span className="flex flex-col items-start" aria-hidden="true">
              <span className="font-display text-lg font-black leading-none text-accent-500 md:text-xl">
                سیروان
              </span>
              <span className="mt-1 text-xs font-bold leading-none text-white">خودروبر</span>
            </span>
          </Link>
        </div>
        <HeaderNav />
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={telLink()}
            data-analytics="call-click-header"
            aria-label={`تماس با سیروان: ${site.primaryPhone.display}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-4 text-sm font-bold text-white transition-colors hover:border-accent-500/60 lg:hidden"
          >
            <Phone className="h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
            تماس
          </a>
          <a
            href={telLink()}
            data-analytics="call-click-header"
            className="hidden min-h-11 items-center gap-2 rounded-full bg-accent-500 px-4 py-2 font-black text-primary-900 transition-colors hover:bg-accent-600 lg:inline-flex"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span className="ltr-numbers">{site.primaryPhone.display}</span>
          </a>
        </div>
      </div>
    </header>
  )
}
