import Link from "next/link"
import { ArrowLeft, BadgeCheck } from "lucide-react"
import { Section } from "@/components/shared/Section"
import { flagshipService, serviceHref, supportingServices } from "@/content/services"

/**
 * کارت‌های خدمات — کفی خودروبر به‌عنوان خدمت اصلی برجسته می‌شود؛
 * بقیه‌ی خدمات با ترتیب فیلد order نمایش داده می‌شوند (content/services.ts).
 * همه‌ی کارت‌ها یک اندازه، یک قاب و یک ریتم دارند تا شبکه به‌هم‌ریخته دیده نشود.
 */
export function ServicesGrid() {
  const FlagIcon = flagshipService.icon
  return (
    <Section
      title="خدمات ما"
      lead="تخصص اصلی ما حمل خودرو با کفی است؛ حمل همراه با کارشناس، حمل بین‌شهری، امداد در محل، یدک‌کش، باتری‌به‌دست، تعمیر اضطراری، رهاسازی با وینچ و حمل موتورسیکلت هم با همان استاندارد انجام می‌شود."
      tone="soft"
    >
      <Link
        href={serviceHref(flagshipService)}
        className="group flex flex-col gap-4 rounded-xl bg-primary-900 p-6 text-white shadow-raised transition duration-300 hover:-translate-y-0.5 hover:shadow-overlay motion-reduce:transform-none md:flex-row md:items-center md:gap-8 md:p-8"
      >
        <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent-500 text-primary-900">
          <FlagIcon className="h-7 w-7" aria-hidden="true" />
        </span>
        <span className="flex-1">
          <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-accent-500/15 px-3 py-0.5 text-xs font-bold text-accent-500">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            تخصص اصلی سیروان
          </span>
          <span className="block text-xl font-black md:text-2xl">
            {flagshipService.title} — حمل امن خودرو روی کفی
          </span>
          <span className="mt-2 block max-w-2xl text-sm text-white/70">
            خودروی لوکس، صفر، تصادفی، اسپرت کف‌پایین یا برقی — هر خودرویی که ارزش مراقبت
            دارد، بدون یک متر حرکت روی زمین، با مهار استاندارد و بیمه حمل جابه‌جا می‌شود.
          </span>
        </span>
        <span className="inline-flex items-center gap-1 font-bold text-accent-500">
          صفحه کفی خودروبر
          <ArrowLeft
            className="h-4 w-4 transition-transform group-hover:-translate-x-1"
            aria-hidden="true"
          />
        </span>
      </Link>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {supportingServices.map((s) => {
          const Icon = s.icon
          return (
            <li key={s.slug}>
              <Link
                href={serviceHref(s)}
                className="group flex h-full flex-col gap-3 rounded-xl bg-white p-5 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-100 text-accent-600">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-base leading-7 md:text-lg">{s.title}</h3>
                <p className="text-sm leading-7 text-primary-500">{s.excerpt}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-1 text-sm font-bold text-accent-600">
                  جزئیات خدمت
                  <ArrowLeft
                    className="h-4 w-4 transition-transform group-hover:-translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
