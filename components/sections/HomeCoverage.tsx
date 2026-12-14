import Link from "next/link"
import { ChevronLeft, MapPin } from "lucide-react"
import { childAreas, cities } from "@/content/cities"
import { HomeHeading } from "./HomeHeading"

const CHECKLIST = [
  "مبدأ و مقصد، ورودی و جهت بزرگراه.",
  "مدل خودرو و روشن‌شدن، وضعیت چرخ و فرمان.",
  "پارکینگ، ارتفاع ورودی یا شیب و محدودیت دسترسی.",
  "حضور گیرنده و زمان مدنظر برای تحویل.",
]

/**
 * Coverage on the homepage (light section) — replaces TehranHelp + CoverageSection here (both stay on
 * /coverage/): the four Tehran quadrants with landmarks and their 12 neighborhood pages,
 * the surrounding cities, the honest service-area note and the request checklist.
 */
export function HomeCoverage() {
  const quadrants = cities.filter((c) => c.slug.endsWith("-tehran"))
  const others = cities.filter((c) => !c.slug.endsWith("-tehran"))
  return (
    <section id="tehran-help" aria-labelledby="home-coverage-title" className="scroll-mt-24 bg-white px-4 py-12 text-primary-900 md:px-8 md:py-16">
      <div className="mx-auto max-w-page">
        <HomeHeading tone="light"
          id="home-coverage-title"
          title="مناطق تحت پوشش"
          lead="تمام مناطق تهران و شهرهای اطراف را شبانه‌روزی پوشش می‌دهیم؛ حمل بین‌شهری به سراسر کشور انجام می‌شود. نام محله برای شروع کافی است؛ زمان رسیدن و مبلغ پس از بررسی شرایط تأیید می‌شود."
        />

        <h3 className="mt-8 text-lg font-black text-primary-900">خودروبر در تهران؛ از کدام محدوده درخواست دارید؟</h3>
        <ul className="mt-4 grid items-stretch gap-3 md:grid-cols-[repeat(2,minmax(0,1fr))]">
          {quadrants.map((q) => {
            const kids = childAreas(q.slug)
            return (
              <li key={q.slug} className="h-full min-w-0 rounded-2xl border border-primary-900/10 bg-surface p-4">
                <Link
                  href={`/coverage/${q.slug}/`}
                  className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 hover:text-accent-700"
                >
                  <span className="flex items-center gap-2 font-black text-primary-900">
                    <MapPin className="h-5 w-5 shrink-0 text-accent-700" strokeWidth={1.75} aria-hidden="true" />
                    {q.title}
                  </span>
                  <span className="text-xs font-bold text-[#15803D]">{q.responseTime}</span>
                </Link>
                <p className="mt-1 text-sm leading-7 text-primary-500">{q.landmarks.slice(0, 3).join("، ")}</p>
                {kids.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2" aria-label={`محله‌های ${q.title}`}>
                    {kids.map((n) => (
                      <li key={n.slug}>
                        <Link
                          href={`/coverage/${n.slug}/`}
                          className="inline-flex min-h-10 items-center rounded-full border border-primary-900/10 bg-white px-3 text-sm text-primary-900 transition-colors hover:border-accent-700/60"
                        >
                          {n.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
        <p className="mt-4 text-sm leading-7 text-primary-500">
          این محدوده‌ها محل ارائه خدمت هستند، نه نشانی شعبه یا تضمین حضور ناوگان در هر محله. مرکز تهران را هم هنگام تماس با نشانی دقیق هماهنگ کنید.
        </p>

        <div className="mt-8 grid items-stretch gap-4 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
          <div>
            <h3 className="text-lg font-black text-primary-900">شهرهای اطراف تهران</h3>
            <ul className="mt-4 grid items-stretch gap-2 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
              {others.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/coverage/${c.slug}/`}
                    className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 h-full rounded-xl border border-primary-900/10 bg-surface px-4 py-2 transition-colors hover:border-accent-700/50"
                  >
                    <span className="font-bold text-primary-900">{c.title}</span>
                    <span className="text-xs font-bold text-[#15803D]">{c.responseTime}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-primary-900/10 bg-surface p-5">
            <h3 className="text-lg font-black text-primary-900">برای اعزام دقیق‌تر، این چهار مورد را آماده کنید</h3>
            <ol className="mt-4 list-decimal space-y-2 ps-5 text-sm leading-7 text-primary-500 marker:text-accent-700">
              {CHECKLIST.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
            <Link
              href="/coverage/#tehran-request"
              className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-accent-700"
            >
              هماهنگی حمل در تهران
              <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
