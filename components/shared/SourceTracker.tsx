"use client"

import { useEffect } from "react"
import { captureSource, track } from "@/lib/track"

/**
 * SourceTracker — پاسخ پروژه به این سوال: مشتری از کدام تبلیغ آمد؟
 * ═════════════════════════════════════════════════════
 * در این کسب‌وکار همه‌ی فروش با تماس تلفنی بسته می‌شود؛ پس بی‌رهگیری، بودجه‌ی
 * تبلیغ کورکورانه خرج می‌شود. این کامپوننت:
 *   ۱) منبع ورود (utm یا ارجاع‌دهنده) را در نشست نگه می‌دارد
 *   ۲) با یک شنونده‌ی واحد، هر کلیک روی عناصر data-analytics را می‌شمارد
 *      (دکمه‌های تماس و واتساپ از قبل این ویژگی را دارند — هیچ کدی دستکاری نشد)
 *
 * همه‌ی داده در دامنه‌ی خودمان می‌ماند؛ هیچ ابزار خارجی تحریم‌شدنی در کار نیست.
 */
export function SourceTracker() {
  useEffect(() => {
    captureSource()
    track("pageview")

    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      const node = target.closest("[data-analytics]")
      if (!node) return
      const name = node.getAttribute("data-analytics")
      if (!name) return

      // نام‌های موجود مانند call-click-sticky را به دو بخش می‌شکنیم:
      // رویداد اصلی (call) و جایگاه دکمه (sticky)
      const kind = name.startsWith("call")
        ? "call"
        : name.startsWith("whatsapp")
          ? "whatsapp"
          : name
      track(kind, name)
    }

    document.addEventListener("click", onClick, { capture: true, passive: true })
    return () => document.removeEventListener("click", onClick, { capture: true })
  }, [])

  return null
}
