import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { SirvanImage } from "@/components/media/SirvanImage"
import { getPhoto, heroPhoto } from "@/content/gallery"
import { orderedServices, serviceHref } from "@/content/services"
import { HomeHeading } from "./HomeHeading"

/** A real fleet photo not used by the hero, proof gallery or recent jobs — no repeated image. */
const photo = getPhoto("audi-electric-new-2026") ?? heroPhoto

/**
 * «خدمات ما» on the dark homepage: split card (copy + softly blended real photo) and a compact
 * list linking every service page. The light ServicesGrid stays in use on /services/.
 */
export function HomeServices() {
  return (
    <section
      id="khadamat"
      aria-labelledby="home-services-title"
      className="scroll-mt-24 px-4 py-12 md:px-8 md:py-20"
    >
      <div className="mx-auto max-w-page">
        <div className="relative grid min-h-[15rem] grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] overflow-hidden rounded-2xl border border-white/10 bg-[#151518] md:min-h-[20rem] md:grid-cols-2">
          <div className="relative z-10 flex flex-col justify-center p-4 sm:p-6 md:p-10">
            <HomeHeading id="home-services-title" title="خدمات ما" />
            <p className="mt-4 text-sm leading-7 text-[#A1A1AA] md:text-base md:leading-8">
              حمل انواع خودروهای سبک و سنگین با کفی استاندارد و تجهیزات کامل
            </p>
            <Link
              href="/services/"
              className="mt-5 inline-flex min-h-11 w-fit max-w-full items-center gap-2 rounded-full border border-accent-500/70 px-4 text-sm font-bold text-white transition-colors hover:bg-accent-500 hover:text-[#0A0A0C]"
            >
              مشاهده همه خدمات
              <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              href="/khodrobar/"
              className="mt-2 inline-flex min-h-11 w-fit items-center text-sm font-bold text-accent-500 underline-offset-4 hover:underline"
            >
              کفی خودروبر تهران
            </Link>
          </div>
          <div className="relative">
            <SirvanImage
              photo={photo}
              sizes="(min-width: 768px) 38rem, 40vw"
              className="absolute inset-0 h-full w-full"
              imgClassName="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#151518]/20 via-[#151518]/30 to-[#151518]"
            />
          </div>
        </div>

        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {orderedServices.map((s) => {
            const Icon = s.icon
            return (
              <li key={s.slug}>
                <Link
                  href={serviceHref(s)}
                  className="flex h-full items-start gap-3 rounded-xl border border-white/10 bg-[#111114] p-4 transition-colors hover:border-accent-500/50"
                >
                  <Icon className="mt-1 h-5 w-5 shrink-0 text-accent-500" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block font-bold text-white">{s.title}</span>
                    <span className="mt-1 line-clamp-2 block text-sm leading-6 text-[#A1A1AA]">
                      {s.excerpt}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
