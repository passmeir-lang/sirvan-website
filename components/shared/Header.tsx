import Link from "next/link"
import { Phone } from "lucide-react"
import { Logo } from "@/components/shared/Logo"
import { site, telLink } from "@/config/site"
import { HeaderNav } from "@/components/shared/HeaderNav"
import { MobileNav } from "@/components/shared/MobileNav"

/**
 * هدر تیره مطابق هویت برند — شماره تماس همیشه در دید.
 *
 * ممیزی ۱۴۰۵: نسخه قبلی عمداً منوی موبایل نداشت؛ در نتیجه مجله، تعرفه‌ها،
 * پرسش‌های پرتکرار و صفحات دیگر روی موبایل و تبلت فقط از فوتر در دسترس بودند.
 * اکنون:
 *   • زیر ۱۰۲۴px: لوگو + دکمه «منو» (کشویی، دسترس‌پذیر) + دکمه تماس
 *   • ۱۰۲۴ تا ۱۲۷۹px: ۵ لینک اصلی + «منو» برای بقیه
 *   • ۱۲۸۰px به بالا: همه لینک‌ها، بدون دکمه منو
 * در موبایل، هدر فقط لوگو و منو دارد؛ تماس و واتساپ در نوار پایین‌اند.
 * در دسکتاپ که نوار پایین پنهان است، تماس در هدر باقی می‌ماند.
 */
export function Header() {
  return (
    <header className="glass-header sticky top-0 z-40 text-white">
      <div className="glass-header-inner mx-auto flex h-16 max-w-page items-center justify-between gap-3 px-4 md:px-8">
        <Link
          href="/"
          aria-label={site.name}
          className="flex shrink-0 items-center rounded-lg py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70"
        >
          <Logo />
        </Link>
        <HeaderNav />
        <div className="flex shrink-0 items-center gap-2">
          <MobileNav />
          <a
            href={telLink()}
            data-analytics="call-click-header"
            className="hidden min-h-11 items-center gap-2 rounded-full bg-accent-500 px-4 py-2 font-black text-primary-900 transition-colors hover:bg-accent-600 lg:inline-flex"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span className="ltr-numbers hidden sm:inline">
              {site.primaryPhone.display}
            </span>
            <span className="sm:hidden">تماس</span>
          </a>
        </div>
      </div>
    </header>
  )
}
