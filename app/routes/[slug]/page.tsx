import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Check, Route as RouteIcon, ShieldCheck } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { CtaBand } from "@/components/shared/CtaBand"
import { JsonLd } from "@/components/seo/JsonLd"
import { serviceSchema } from "@/lib/schema"
import { getRoute, routes } from "@/content/routes"
import { faDigits } from "@/lib/utils"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return routes.map((r) => ({ slug: r.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const route = getRoute(slug)
  if (!route) return {}
  return {
    title: { absolute: route.metaTitle },
    description: route.metaDescription,
    alternates: { canonical: `/routes/${route.slug}/` },
  }
}

export default async function RoutePage({ params }: Props) {
  const { slug } = await params
  const route = getRoute(slug)
  if (!route) notFound()

  return (
    <>
      <JsonLd
        data={serviceSchema({
          name: route.title,
          description: route.metaDescription,
          path: `/routes/${route.slug}/`,
        })}
      />
      <Breadcrumbs
        items={[
          { name: "حمل بین‌شهری", href: "/routes/" },
          { name: route.title, href: `/routes/${route.slug}/` },
        ]}
      />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">{route.title}</h1>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface px-4 py-1.5 text-sm font-bold">
          <RouteIcon className="h-4 w-4 text-accent-600" aria-hidden="true" />
          {faDigits(route.distance)} · زمان تقریبی حمل: {route.duration}
        </p>
        <div className="mt-6 max-w-content space-y-4 text-primary-500">
          {route.intro.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </div>
      <Section title="نکات این مسیر" tone="soft">
        <ul className="grid max-w-content gap-3">
          {route.notes.map((n) => (
            <li key={n} className="flex items-start gap-3">
              <Check
                className="mt-1 h-5 w-5 shrink-0 text-success-600"
                aria-hidden="true"
              />
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </Section>
      {route.whyFlatbed && route.whyFlatbed.length > 0 && (
        <Section title="چرا در این مسیر کفی خودروبر توصیه می‌شود؟">
          <ul className="grid max-w-content gap-3">
            {route.whyFlatbed.map((w) => (
              <li key={w.slice(0, 24)} className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-1 h-5 w-5 shrink-0 text-success-600"
                  aria-hidden="true"
                />
                <span>{w}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Link
              href="/khodrobar/"
              className="font-bold text-accent-600 underline underline-offset-4"
            >
              آشنایی کامل با کفی خودروبر سیروان
            </Link>
          </div>
        </Section>
      )}
      {route.faqs && route.faqs.length > 0 && (
        <Section title="سوالات متداول این مسیر" tone="soft">
          <div className="max-w-content">
            <FaqAccordion faqs={route.faqs} withSchema />
          </div>
        </Section>
      )}
      <Section
        title="هزینه این مسیر را همین حالا برآورد کنید"
        lead="مبدأ و مقصد را در برآوردگر آنلاین انتخاب کنید تا مسافت، زمان حمل و بازه قیمت را ببینید — قیمت نهایی توسط کارشناس تأیید می‌شود."
      >
        <div className="flex flex-wrap gap-4">
          <Link
            href="/estimate/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-500 px-6 py-3 font-black text-primary-900 transition-colors hover:bg-accent-600"
          >
            برآورد آنلاین قیمت حمل
          </Link>
          <Link
            href="/routes/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary-900/15 px-6 py-3 font-bold transition-colors hover:border-accent-600 hover:text-accent-600"
          >
            سایر مسیرهای بین‌شهری
          </Link>
        </div>
      </Section>
      <CtaBand title={`برای ${route.title} همین حالا قیمت بگیرید`} />
    </>
  )
}
