import { MessageCircle, Phone } from "lucide-react"
import { telLink, waLink } from "@/config/site"

/**
 * نوار چسبان موبایل — مهم‌ترین عنصر تبدیل سایت.
 * همیشه در دسترس، فقط در موبایل/تبلت نمایش داده می‌شود.
 */
export function StickyActionBar() {
  return (
    <nav
      aria-label="تماس سریع"
      className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 gap-px border-t border-primary-700 bg-primary-700 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <a
        href={telLink()}
        data-analytics="call-click-sticky"
        className="flex min-h-14 items-center justify-center gap-2 bg-accent-500 px-4 font-black text-primary-900"
      >
        <Phone className="h-5 w-5" aria-hidden="true" />
        تماس فوری
      </a>
      <a
        href={waLink()}
        target="_blank"
        rel="noopener"
        data-analytics="whatsapp-click-sticky"
        className="flex min-h-14 items-center justify-center gap-2 bg-success-600 px-4 font-black text-white"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        واتساپ
      </a>
    </nav>
  )
}
