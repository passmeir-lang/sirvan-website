"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { analyticsActionFor } from "@/lib/analytics-action"
import { captureSource, track } from "@/lib/track"

/** First-party events; one delegated listener also covers plain footer contact links. */
export function SourceTracker() {
  const pathname = usePathname()
  const lastPath = useRef<string | null>(null)
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || lastPath.current === pathname)
      return
    lastPath.current = pathname
    captureSource()
    track("pageview")
  }, [pathname])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      if (event.target.closest(".admin-shell")) return
      const node = event.target.closest("a[href], [data-analytics]")
      if (!node) return
      const action = analyticsActionFor(
        node.getAttribute("href"),
        node.getAttribute("data-analytics"),
      )
      if (action) track(action.event, action.detail)
    }
    document.addEventListener("click", onClick, { capture: true, passive: true })
    return () => document.removeEventListener("click", onClick, { capture: true })
  }, [])
  return null
}
