import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import { Clock, MapPin } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { CtaBand } from "@/components/shared/CtaBand"
import { JsonLd } from "@/components/seo/JsonLd"
import { serviceSchema } from "@/lib/schema"
import { pageMetadata } from "@/lib/seo"
import { getCity, cities } from "@/content/cities"
import { serviceHref, services } from "@/content/services"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return cities.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const city = getCity(slug)
  if (!city) return {}
  return pageMetadata({
    title: city.metaTitle,
    description: city.metaDescription,
    path: `/coverage/${city.slug}/`,
  })
}

export default async function CityPage({ params }: Props) {
  const { slug } = await params
  const city = getCity(slug)
  if (!city) notFound()

  return (
    <>
      {/* اسکیمای خدمت با محدوده‌ی همین منطقه — لنگر سئوی محلی این صفحه */}
      <JsonLd
        data={serviceSchema({
          name: `کفی خودروبر و امداد خودرو در ${city.title}`,
          description: city.metaDescription,
          path: `/coverage/${city.slug}/`,
          areaServed: [city.title],
          category: "حمل خودرو با کفی",
        })}
      />
      <Breadcrumbs
        items={[
          { name: "مناطق پوشش", href: "/coverage/" },
          { name: city.title, href: `/coverage/${city.slug}/` },
        ]}
      />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">
          کفی خودروبر و امداد خودرو در {city.title}
        </h1>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-success-100 px-4 py-1.5 text-sm font-bold text-success-700">
          <Clock className="h-4 w-4" aria-hidden="true" />
          زمان حدودی در شرایط عادی: {city.responseTime}
        </p>
        <div className="mt-6 max-w-content space-y-4 text-primary-500">
          {city.intro.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </div>
      <p className="mx-auto mt-3 max-w-page px-4 text-sm leading-7 text-primary-500 md:px-8">این زمان تضمین اعزام نیست؛ وضعیت ترافیک، محل ناوگان و دسترسی هنگام تماس بررسی می‌شود. محدوده خدمت به معنی نشانی شعبه نیست.</p>
      <Section title="محدوده پوشش در این منطقه" tone="soft">
        <ul className="flex max-w-content flex-wrap gap-3">
          {city.landmarks.map((l) => (
            <li
              key={l}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold shadow-ambient"
            >
              <MapPin className="h-4 w-4 text-accent-700" aria-hidden="true" />
              {l}
            </li>
          ))}
        </ul>
      </Section>
      <Section title={`خدمات ما در ${city.title}`}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {services.map((s) => (
            <li key={s.slug}>
              <Link
                href={serviceHref(s)}
                className="flex h-full flex-col gap-2 rounded-xl border border-primary-900/10 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="font-bold">{s.title}</span>
                <span className="text-sm text-primary-500">{s.excerpt}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      {city.localFaqs.length > 0 && (
        <Section title="سوالات رایج این منطقه" tone="soft">
          <div className="max-w-content">
            <FaqAccordion faqs={city.localFaqs} withSchema />
          </div>
        </Section>
      )}
      <CtaBand title={`در ${city.title} هستید؟ همین حالا تماس بگیرید`} />
    </>
  )
}
