import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { CallButton } from "@/components/shared/CallButton"
import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ShieldCheck, Wrench } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { CtaBand } from "@/components/shared/CtaBand"
import { JsonLd } from "@/components/seo/JsonLd"
import { serviceSchema } from "@/lib/schema"
import { getSegment, segments } from "@/content/segments"
import { PhotoFigure } from "@/components/media/PhotoFigure"
import { photoForSegment } from "@/content/gallery"
import { KafiPriceChip } from "@/components/pricing/KafiPriceChip"
import { computePrices } from "@/components/pricing/price-model"
import { getBuildPricing } from "@/lib/build-pricing"

type Props = { params: Promise<{ segment: string }> }

export function generateStaticParams() {
  return segments.map((s) => ({ segment: s.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { segment } = await params
  const seg = getSegment(segment)
  if (!seg) return {}
  return pageMetadata({
    title: seg.metaTitle,
    description: seg.metaDescription,
    path: `/khodrobar/${seg.slug}/`,
  })
}

export default async function SegmentPage({ params }: Props) {
  const { segment } = await params
  const seg = getSegment(segment)
  if (!seg) notFound()

  const related = segments.filter((s) => s.slug !== seg.slug).slice(0, 4)
  // عکس واقعی همین سگمنت؛ اگر برای این دسته عکسی نداریم چیزی رندر نمی‌شود
  const photo = photoForSegment(seg.slug)
  // قیمت کفی زمان ساخت؛ پس از بارگذاری با قیمت زندهٔ پنل جایگزین می‌شود
  const prices = computePrices(getBuildPricing().config)

  return (
    <>
      <JsonLd
        data={serviceSchema({
          name: seg.title,
          description: seg.metaDescription,
          path: `/khodrobar/${seg.slug}/`,
        })}
      />
      <Breadcrumbs
        items={[
          { name: "کفی خودروبر", href: "/khodrobar/" },
          { name: seg.title, href: `/khodrobar/${seg.slug}/` },
        ]}
      />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">{seg.h1}</h1>
        <KafiPriceChip initial={prices} showEta className="mt-5 max-w-content" />
        <div className="mt-4 flex flex-wrap gap-3">
          <CallButton size="lg" showNumber analytics="call-click-segment" />
          <WhatsAppButton size="lg" />
        </div>
        <div className="mt-6 max-w-content space-y-4 text-primary-500">
          {seg.intro.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          {seg.contextLinks?.map((l) => (
            <p key={l.href}>
              {l.before}
              <Link href={l.href} className="font-bold text-accent-700 underline underline-offset-4">
                {l.label}
              </Link>
              {l.after}
            </p>
          ))}
        </div>
        {photo && (
          <PhotoFigure
            photo={photo}
            sizes="(min-width: 1024px) 900px, 100vw"
            ratio="16 / 9"
            className="max-w-4xl"
            context={`segment:${seg.slug}`}
          />
        )}
      </div>
      <Section title="چرا فقط با کفی خودروبر؟">
        <ul className="grid max-w-content gap-3">
          {seg.whyFlatbed.map((item) => (
            <li key={item.slice(0, 24)} className="flex items-start gap-3">
              <ShieldCheck
                className="mt-1 h-5 w-5 shrink-0 text-success-600"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="تجهیزات و روش کار ما" tone="soft">
        <ul className="grid gap-4 sm:grid-cols-2">
          {seg.equipment.map((item) => (
            <li
              key={item.slice(0, 24)}
              className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-ambient"
            >
              <Wrench className="h-5 w-5 shrink-0 text-accent-700" aria-hidden="true" />
              <span className="text-sm font-bold">{item}</span>
            </li>
          ))}
        </ul>
      </Section>
      <Section
        title="هزینه را همین حالا برآورد کنید"
        lead="بدون تماس و بدون ثبت‌نام — مسیر و مشخصات خودرو را انتخاب کنید تا بازه قیمت و زمان حمل را ببینید."
      >
        <Link
          href="/estimate/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-500 px-6 py-3 font-black text-primary-900 transition-colors hover:bg-accent-600"
        >
          برآورد آنلاین قیمت حمل
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Section>
      <Section title="سوالات متداول" tone="soft">
        <div className="max-w-content">
          <FaqAccordion faqs={seg.faqs} withSchema />
        </div>
      </Section>
      <Section title="سایر خدمات تخصصی کفی خودروبر">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {related.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/khodrobar/${s.slug}/`}
                className="flex h-full flex-col gap-1 rounded-xl border border-primary-900/10 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="font-bold">{s.title}</span>
                <span className="text-sm text-primary-500">{s.excerpt}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <Link
            href="/khodrobar/"
            className="inline-flex items-center gap-1 font-bold text-accent-700"
          >
            صفحه اصلی کفی خودروبر
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>
      <CtaBand title={`برای ${seg.title} همین حالا تماس بگیرید`} />
    </>
  )
}
