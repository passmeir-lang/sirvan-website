import Link from "next/link"
import { Instagram } from "lucide-react"
import { Logo } from "@/components/shared/Logo"
import { site, waLink } from "@/config/site"
import { serviceHref, services } from "@/content/services"
import { cities } from "@/content/cities"
import { popularRoutes } from "@/content/routes"

/** فوتر — NAP کامل + لینک‌سازی داخلی خدمات و مناطق (مهم برای سئوی محلی) */
export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-primary-900 text-white">
      <div className="mx-auto max-w-page px-4 py-14 md:px-8 md:py-16 lg:py-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-10">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-7 text-white/60">
              کفی خودروبر، یدک‌کش و امداد خودرو با پاسخ‌گویی شبانه‌روزی در تهران؛ حمل
              بین‌شهری با بارنامه و بیمه‌نامه حمل.
            </p>
          </div>
          <nav aria-label="خدمات">
            <h2 className="text-xs font-black uppercase text-white/50">خدمات</h2>
            <ul className="mt-3 space-y-0 text-sm">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={serviceHref(s)}
                    className="inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white"
                  >
                    {s.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/estimate/"
                  className="inline-flex min-h-11 items-center font-bold text-accent-500 hover:text-accent-100"
                >
                  برآورد آنلاین قیمت حمل
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing/"
                  className="inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white"
                >
                  تعرفه‌ها
                </Link>
              </li>
              <li>
                <Link
                  href="/compare/"
                  className="inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white"
                >
                  مقایسه خدمات
                </Link>
              </li>
              <li><Link href="/reviews/" className="inline-flex min-h-11 items-center text-white/80 hover:text-white">دیدگاه‌ها و تجربه کاربران</Link></li>
              <li>
                <Link
                  href="/gallery/"
                  className="inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white"
                >
                  نمونه حمل‌های انجام‌شده
                </Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="مناطق پوشش">
            <h2 className="text-xs font-black uppercase text-white/50">مناطق پوشش</h2>
            <ul className="mt-3 space-y-0 text-sm">
              {cities.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/coverage/${c.slug}/`}
                    className="inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white"
                  >
                    {c.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/coverage/"
                  className="inline-flex min-h-11 items-center font-bold text-accent-500 hover:text-accent-100"
                >
                  همه مناطق ←
                </Link>
              </li>
            </ul>
          </nav>
          {/* مسیرهای پرتردد — خوشه‌ی حمل بین‌شهری تا پیش از این هیچ لینک سراسری نداشت */}
          <nav aria-label="مسیرهای حمل خودرو">
            <h2 className="text-xs font-black uppercase text-white/50">مسیرهای پرتردد</h2>
            <ul className="mt-3 space-y-0 text-sm">
              {popularRoutes().map((r) => (
                <li key={r.slug}>
                  <Link
                    href={`/routes/${r.slug}/`}
                    className="inline-flex min-h-11 items-center text-white/80 transition-colors hover:text-white"
                  >
                    {r.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/routes/"
                  className="inline-flex min-h-11 items-center font-bold text-accent-500 hover:text-accent-100"
                >
                  همه مسیرها ←
                </Link>
              </li>
            </ul>
          </nav>
          <div>
            <h2 className="text-xs font-black uppercase text-white/50">تماس با ما</h2>
            <ul className="mt-3 space-y-0 text-sm text-white/80">
              {site.phones.map((p) => (
                <li key={p.e164}>
                  <a
                    href={`tel:${p.e164}`}
                    className="ltr-numbers inline-flex min-h-11 items-center font-bold hover:text-white"
                  >
                    {p.display}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={waLink()}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-11 items-center transition-colors hover:text-white"
                >
                  پیام در واتساپ
                </a>
              </li>
              <li>
                <a
                  href={site.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 py-2 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  aria-label={`اینستاگرام خودروبر سیروان: ${site.instagram.handle} (در تب جدید)`}
                >
                  <Instagram className="h-5 w-5" aria-hidden="true" />
                  اینستاگرام سیروان
                </a>
              </li>
              <li>{site.hoursHuman}</li>
              <li>{site.city}</li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/50">
          <p>
            © {new Date().getFullYear()} {site.name} — همه حقوق محفوظ است.
          </p>
          <div className="flex gap-5">
            <Link href="/about/" className="inline-flex min-h-11 items-center transition-colors hover:text-white">
              درباره ما
            </Link>
            <Link href="/faq/" className="inline-flex min-h-11 items-center transition-colors hover:text-white">
              سوالات متداول
            </Link>
            <Link href="/privacy/" className="inline-flex min-h-11 items-center transition-colors hover:text-white">
              حریم خصوصی
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
