import Link from "next/link"
import { Phone } from "lucide-react"
import { Logo } from "@/components/shared/Logo"
import { site, telLink } from "@/config/site"

const NAV = [
  { href: "/khodrobar/", label: "کفی خودروبر" },
  { href: "/estimate/", label: "برآورد قیمت" },
  { href: "/services/", label: "خدمات" },
  { href: "/routes/", label: "حمل بین‌شهری" },
  { href: "/coverage/", label: "مناطق پوشش" },
  { href: "/blog/", label: "مجله" },
  { href: "/contact/", label: "تماس" },
]

/**
 * هدر تیره مطابق هویت برند — شماره تماس همیشه در دید.
 * بدون منوی همبرگری — در موبایل ناوبری از طریق فوتر و لینک‌های درون‌متنی انجام می‌شود؛
 * کاربر اضطراری فقط به دکمه تماس نیاز دارد (حداقل JS، حداکثر تبدیل).
 */
export function Header() {
  return (
    <header className="sticky top-0 z-header border-b border-white/10 bg-primary-900/95 text-white backdrop-blur">
      <div className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-4 md:px-8">
        <Link
          href="/"
          aria-label={site.name}
          className="flex shrink-0 items-center rounded-xl py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70"
        >
          <Logo />
        </Link>
        <nav aria-label="منوی اصلی" className="hidden lg:block">
          <ul className="flex items-center gap-6 text-sm font-medium text-white/80">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-900"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <a
          href={telLink()}
          data-analytics="call-click-header"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-500 px-4 py-2 font-black text-primary-900 transition hover:bg-accent-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-900 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          <span className="ltr-numbers hidden sm:inline">
            {site.primaryPhone.display}
          </span>
          <span className="sm:hidden">تماس</span>
        </a>
      </div>
    </header>
  )
}
