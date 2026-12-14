import Link from "next/link"
import { ChevronLeft, Clock, ShieldCheck, ThumbsUp } from "lucide-react"
import { HomeHeading } from "./HomeHeading"

const BADGES = [
  { icon: ThumbsUp, label: "رضایت مشتریان" },
  { icon: Clock, label: "۲۴ ساعته" },
  { icon: ShieldCheck, label: "بیمه و بارنامه رسمی" },
]

/** «اعتماد شما، افتخار ماست» — three circular badges directly above the moderated real reviews. */
export function TrustBadges() {
  return (
    <section aria-labelledby="home-trust-title" className="bg-white px-4 pb-10 pt-12 text-primary-900 md:px-8 md:pb-12 md:pt-16">
      <div className="mx-auto max-w-page">
        <HomeHeading tone="light" id="home-trust-title" title="اعتماد شما، افتخار ماست" align="center" />
        <ul className="mx-auto mt-8 grid max-w-xl grid-cols-[repeat(3,minmax(0,1fr))] items-stretch gap-2 sm:gap-6">
          {BADGES.map(({ icon: Icon, label }) => (
            <li key={label} className="flex h-full min-w-0 flex-col items-center gap-3 text-center">
              <span className="flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border border-primary-900/10 bg-surface shadow-ambient sm:h-24 sm:w-24">
                <Icon className="h-7 w-7 text-accent-700 sm:h-8 sm:w-8" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="whitespace-nowrap text-[clamp(11px,3.1vw,14px)] font-bold leading-5 text-primary-900">{label}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center">
          <Link
            href="/reviews/"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-accent-700 underline-offset-4 hover:underline"
          >
            دیدگاه‌ها و تجربه کاربران
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </p>
      </div>
    </section>
  )
}
