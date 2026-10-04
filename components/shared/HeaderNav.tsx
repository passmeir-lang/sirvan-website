"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { activeHref, HEADER_NAV } from "./nav-items"

/** منوی افقی دسکتاپ با نشانگر صفحه فعال (aria-current) */
export function HeaderNav() {
  const pathname = usePathname()
  const current = activeHref(
    pathname,
    HEADER_NAV.map((i) => i.href),
  )
  return (
    <nav aria-label="منوی اصلی" className="hidden min-w-0 lg:block">
      <ul className="flex items-center gap-1 text-sm font-medium text-white/80 xl:gap-2">
        {HEADER_NAV.map((item) => {
          const active = item.href === current
          return (
            <li
              key={item.href}
              className={
                item.priority === "secondary" ? "hidden xl:list-item" : undefined
              }
            >
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70 ${
                  active ? "bg-white/10 font-bold text-white" : ""
                }`}
              >
                {item.label}
                {active ? (
                  <span
                    className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-accent-500"
                    aria-hidden="true"
                  />
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
