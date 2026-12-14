import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { SirvanImage } from "@/components/media/SirvanImage"
import { getPhoto, heroPhoto } from "@/content/gallery"
import { orderedServices, serviceHref } from "@/content/services"
import { HomeHeading } from "./HomeHeading"

/**
 * Banner photo: the VW ID.4 on a Sirvan flatbed reads clearly in the narrow mobile slot (dark
 * body, wheel and amber deck edge, little background). It is not used by the hero, the proof
 * gallery or recent jobs, so no photo repeats on the homepage.
 */
const photo = getPhoto("id4-new-operation-2026") ?? getPhoto("id4-barghi") ?? heroPhoto

/**
 * Services banner — last block of the dark showcase band (mockup). One dark card: the real
 * photo fills the end side (~42%, left in RTL) and fades into the card through a wide
 * horizontal gradient; the copy takes ~68% from the start side and overlaps the faded edge.
 * Only the heading, a two-line description and a single-line outlined pill to /services/.
 */
export function HomeServices() {
  return (
    <section
      id="khadamat"
      aria-labelledby="home-services-title"
      className="scroll-mt-24 bg-[#0A0A0C] px-4 pb-10 pt-4 text-white md:px-8 md:pb-14 md:pt-6"
    >
      <div className="mx-auto max-w-page">
        <div
          data-services-banner
          className="relative flex min-h-[13.5rem] items-center overflow-hidden rounded-2xl border border-white/10 bg-[#141417] md:min-h-[19rem]"
        >
          <div className="absolute inset-y-0 end-0 w-[42%] md:w-[44%]">
            <SirvanImage
              photo={photo}
              sizes="(min-width: 768px) 34rem, 80vw"
              className="h-full w-full"
              imgClassName="h-full w-full object-cover"
              objectPosition="38% 58%"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(130%_100%_at_35%_55%,transparent_50%,rgba(20,20,23,.6)_100%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#141417] from-0% via-[#141417]/75 via-25% to-transparent to-65%"
            />
          </div>
          <div className="relative z-10 flex w-[68%] flex-col items-start gap-3 px-4 py-5 min-[380px]:p-5 sm:w-[64%] md:w-[58%] md:gap-4 md:p-10">
            <HomeHeading id="home-services-title" title="خدمات ما" />
            <p className="text-[clamp(13px,3.6vw,14px)] leading-7 text-[#D4D4D8] md:text-base md:leading-8">
              حمل انواع خودروهای سبک و سنگین با کفی استاندارد و تجهیزات کامل
            </p>
            <Link
              href="/services/"
              data-services-cta
              className="mt-1 inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-[#0A0A0C]/70 px-4 text-[13px] font-bold text-white transition-colors hover:border-accent-500 hover:text-accent-500 sm:text-sm"
            >
              مشاهده همه خدمات
              <ChevronLeft className="h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/**
 * First light section under the dark band: every service page as a light card (pre-redesign
 * look), the copy that used to sit inside the «چرا سیروان؟» cells, and the /khodrobar/ link
 * that moved out of the banner.
 */
export function HomeServiceList() {
  return (
    <section
      aria-labelledby="home-service-list-title"
      className="bg-white px-4 py-12 text-primary-900 md:px-8 md:py-16"
    >
      <div className="mx-auto max-w-page">
        <HomeHeading
          tone="light"
          id="home-service-list-title"
          title="خدمات خودروبر سیروان"
          lead="شبانه‌روزی و حتی در تعطیلات، نزدیک‌ترین کفی آزاد به محل شما اعزام می‌شود. کفی استاندارد با مهاربند تسمه‌ای برای خودروهای دنده اتوماتیک، برقی و لوکس؛ وضعیت خودرو پیش از بارگیری ثبت می‌شود و برای حمل بین‌شهری بارنامه و بیمه‌نامه حمل صادر می‌شود. قیمت را پیش از اعزام اعلام می‌کنیم و از تماس تا تحویل، یک کارشناس مشخص پاسخگوی شماست."
        />
        <ul className="mt-8 grid items-stretch gap-3 sm:grid-cols-[repeat(2,minmax(0,1fr))] lg:grid-cols-[repeat(4,minmax(0,1fr))]">
          {orderedServices.map((s) => {
            const Icon = s.icon
            return (
              <li key={s.slug} className="min-w-0">
                <Link
                  href={serviceHref(s)}
                  className="flex h-full items-start gap-3 rounded-xl border border-primary-900/10 bg-white p-4 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-100 text-accent-700">
                    <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-primary-900">{s.title}</span>
                    <span className="mt-1 line-clamp-2 block text-sm leading-6 text-primary-500">{s.excerpt}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
          <Link href="/services/" className="inline-flex min-h-11 items-center gap-1 font-bold text-accent-700">
            همه خدمات و شرایط هر سرویس
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
          <Link href="/khodrobar/" className="inline-flex min-h-11 items-center gap-1 font-bold text-accent-700">
            کفی خودروبر تهران
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
