import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Check, Wrench } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { CtaBand } from "@/components/shared/CtaBand"
import { JsonLd } from "@/components/seo/JsonLd"
import { serviceSchema } from "@/lib/schema"
import { getService, services } from "@/content/services"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const service = getService(slug)
  if (!service) return {}
  return {
    title: { absolute: service.metaTitle },
    description: service.metaDescription,
    alternates: { canonical: `/services/${service.slug}/` },
  }
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params
  const service = getService(slug)
  if (!service) notFound()

  return (
    <>
      <JsonLd
        data={serviceSchema({
          name: service.title,
          description: service.metaDescription,
          path: `/services/${service.slug}/`,
        })}
      />
      <Breadcrumbs
        items={[
          { name: "خدمات", href: "/services/" },
          { name: service.title, href: `/services/${service.slug}/` },
        ]}
      />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">{service.title}</h1>
        <div className="mt-6 max-w-content space-y-4 text-primary-500">
          {service.intro.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </div>
      <Section title="چه مواردی را پوشش می‌دهیم؟">
        <ul className="grid max-w-content gap-3">
          {service.included.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <Check
                className="mt-1 h-5 w-5 shrink-0 text-success-600"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="تجهیزات ما" tone="soft">
        <ul className="grid gap-4 sm:grid-cols-3">
          {service.equipment.map((item) => (
            <li
              key={item}
              className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-ambient"
            >
              <Wrench className="h-5 w-5 shrink-0 text-accent-600" aria-hidden="true" />
              <span className="text-sm font-bold">{item}</span>
            </li>
          ))}
        </ul>
      </Section>
      <Section
        title="هزینه به چه عواملی بستگی دارد؟"
        lead="مبلغ دقیق همیشه قبل از اعزام پشت تلفن اعلام می‌شود و در پایان کار تغییر نمی‌کند."
      >
        <ol className="grid max-w-content list-inside list-decimal gap-2 text-primary-500">
          {service.pricingFactors.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ol>
      </Section>
      <Section title="سوالات متداول" tone="soft">
        <div className="max-w-content">
          <FaqAccordion faqs={service.faqs} withSchema />
        </div>
      </Section>
      <CtaBand title={`برای ${service.title} همین حالا تماس بگیرید`} />
    </>
  )
}
