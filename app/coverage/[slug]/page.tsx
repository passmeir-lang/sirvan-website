import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import { Clock, MapPin } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { CtaBand } from "@/components/shared/CtaBand"
import { CallButton } from "@/components/shared/CallButton"
import { JsonLd } from "@/components/seo/JsonLd"
import { serviceSchema } from "@/lib/schema"
import { pageMetadata } from "@/lib/seo"
import { getCity, coverageAreas, childAreas } from "@/content/cities"
import { NeighborhoodTariff } from "@/components/pricing/NeighborhoodTariff"
import { getRoute } from "@/content/routes"
import { serviceHref, services } from "@/content/services"
import { StartingPrices } from "@/components/pricing/PriceTables"
import { computePrices } from "@/components/pricing/price-model"
import { getBuildPricing } from "@/lib/build-pricing"
import { coveragePriceFaq, mergePriceFaq } from "@/lib/price-faqs"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return coverageAreas.map((c) => ({ slug: c.slug }))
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
  // Starting prices in static HTML = build-time prices; replaced by live admin prices after load
  const prices = computePrices(getBuildPricing().config)
  // FAQ قیمت از تعرفهٔ زمان ساخت (کفی داخل تهران یا مبلغ مسیر منطقه)
  const faqs = mergePriceFaq(coveragePriceFaq(getBuildPricing().config, city), city.localFaqs)
  // لنگر توصیفی به هاب (صفحهٔ اصلی) برای کلیدواژهٔ اصلی؛ بریدکرامب «خانه» دست نمی‌خورد
  const hubAnchor = city.slug.endsWith("-tehran") || city.parent ? "کفی خودروبر تهران" : "خودروبر تهران"

  const parent = city.parent ? getCity(city.parent) : undefined
  const children = childAreas(city.slug)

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
          ...(parent ? [{ name: parent.title, href: `/coverage/${parent.slug}/` }] : []),
          { name: city.title, href: `/coverage/${city.slug}/` },
        ]}
      />
      <div className="mx-auto max-w-page px-4 pb-8 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">
          کفی خودروبر و امداد خودرو در {city.title}
        </h1>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-success-100 px-4 py-1.5 text-sm font-bold text-success-700">
          <Clock className="h-4 w-4" aria-hidden="true" />
          زمان حدودی در شرایط عادی: {city.responseTime}
        </p>
        <p className="mt-3 max-w-content text-sm leading-7 text-primary-500">این زمان تضمین اعزام نیست؛ وضعیت ترافیک، محل ناوگان و دسترسی هنگام تماس بررسی می‌شود. محدوده خدمت به معنی نشانی شعبه نیست.</p>
        <div className="mt-5 flex flex-wrap items-center gap-3" role="group" aria-label={`درخواست خودروبر در ${city.title}`}>
          <CallButton label="تماس برای درخواست" showNumber />
          <Link href="/estimate/" className="inline-flex min-h-12 items-center justify-center rounded-full border border-primary-900/20 px-5 py-3 text-sm font-bold text-primary-900 transition-colors hover:border-accent-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-700">
            برآورد آنلاین قیمت
          </Link>
        </div>
        {city.parent ? (
          <NeighborhoodTariff initial={prices} responseTime={city.responseTime} fare={city.fareExample} />
        ) : (
          <StartingPrices initial={prices} className="mt-5 max-w-content md:grid-cols-4" />
        )}
        <p className="mt-3 text-sm text-primary-500">
          <Link
            href="/pricing/#kafi-tehran"
            className="font-bold text-accent-700 underline underline-offset-4"
          >
            جدول کامل قیمت‌ها: کفی داخل تهران، بین‌شهری، یدک‌کش و امداد
          </Link>
        </p>
        <div className="mt-6 max-w-content space-y-4 text-primary-500">
          {city.intro.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          {parent && (
            <p>
              {city.title} بخشی از محدودهٔ{" "}
              <Link href={`/coverage/${parent.slug}/`} className="font-bold text-accent-700 underline underline-offset-4">
                کفی خودروبر {parent.title}
              </Link>{" "}
              است؛ نرخ، زمان رسیدن و روش هماهنگی در همهٔ محله‌های تهران یکسان است.
            </p>
          )}
          <p>
            {city.title} در محدودهٔ اعزام{" "}
            <Link href="/" className="font-bold text-accent-700 underline underline-offset-4">
              {hubAnchor}
            </Link>{" "}
            سیروان است و پاسخگویی شبانه‌روزی است. مبلغ‌ها را پیش از تماس در صفحهٔ{" "}
            <Link href="/pricing/" className="font-bold text-accent-700 underline underline-offset-4">
              قیمت کفی خودروبر تهران
            </Link>{" "}
            ببینید؛ مبلغ قطعی پیش از اعزام اعلام می‌شود.
          </p>
        </div>
      </div>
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
      {city.scenarios && city.scenarios.length > 0 && (
        <Section title={`موقعیت‌های رایج در ${city.title}`}>
          <div className="grid max-w-content gap-4">
            {city.scenarios.map((s) => (
              <div key={s.heading} className="rounded-xl border border-primary-900/10 p-5">
                <h3 className="font-black">{s.heading}</h3>
                <p className="mt-2 leading-8 text-primary-500">{s.text}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
      {children.length > 0 && (
        <Section title={`محله‌های ${city.title}`} tone="soft">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {children.map((n) => (
              <li key={n.slug}>
                <Link
                  href={`/coverage/${n.slug}/`}
                  className="flex h-full flex-col gap-1 rounded-xl border border-primary-900/15 bg-white p-4 transition hover:border-accent-600"
                >
                  <span className="font-bold">کفی خودروبر {n.title}</span>
                  <span className="text-sm text-primary-500">{n.landmarks.slice(0, 3).join("، ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {getRoute(`tehran-${city.slug}`) && (
        <Section title={`حمل خودرو بین تهران و ${city.title}`}>
          <p className="max-w-content text-primary-500">
            برای جابه‌جایی خودرو بین تهران و این منطقه، مسافت، زمان تقریبی و نکات مسیر را در صفحه‌ی اختصاصی ببینید:{" "}
            <Link
              href={`/routes/tehran-${city.slug}/`}
              className="font-bold text-accent-700 underline underline-offset-4"
            >
              {getRoute(`tehran-${city.slug}`)!.title}
            </Link>
          </p>
        </Section>
      )}
      {faqs.length > 0 && (
        <Section title="سوالات رایج این منطقه" tone="soft">
          <div className="max-w-content">
            <FaqAccordion faqs={faqs} withSchema />
          </div>
        </Section>
      )}
      <CtaBand title={`در ${city.title} هستید؟ همین حالا تماس بگیرید`} />
    </>
  )
}
