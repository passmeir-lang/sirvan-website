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
import {
  getRelatedRoutes,
  getRoute,
  routePriceNote,
  routeTariffCities,
  routes,
} from "@/content/routes"
import { RoutePrice } from "@/components/pricing/RoutePrice"
import { computeRoutePrice } from "@/components/pricing/price-model"
import { getBuildPricing } from "@/lib/build-pricing"
import { mergePriceFaq, routePriceFaq } from "@/lib/price-faqs"
import { toman } from "@/lib/format-toman"
import { faDigits } from "@/lib/utils"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return routes.map((r) => ({ slug: r.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const route = getRoute(slug)
  if (!route) return {}
  // pageMetadata کنونیکال، openGraph.url و توییتر را یکجا و سازگار می‌سازد
  // «از X میلیون» from the build-time tariff; routes without a tariff (Kerman) keep their title
  const price = computeRoutePrice(getBuildPricing().config, routeTariffCities(route.slug))
  const from = price?.kind === "tariff" ? toman(price.min) : null
  // مبلغ کل قطعی با شمول تأییدشده (کیش) → «X، شامل …» به‌جای «از X»
  const inclusive =
    price?.kind === "tariff" && price.max === null && Boolean(route.priceIncludes && route.priceIncludesShort)
  return pageMetadata({
    title: from
      ? inclusive
        ? `${route.title} | ${from}، ${route.priceIncludesShort}`
        : `${route.seoTitle ?? route.title} با کفی | از ${from}`
      : route.metaTitle,
    description: from
      ? inclusive
        ? `${from}؛ ${route.priceIncludes}. ${route.metaDescription}`
        : `قیمت حمل از ${from}؛ ${route.metaDescription}`
      : route.metaDescription,
    path: `/routes/${route.slug}/`,
  })
}

export default async function RoutePage({ params }: Props) {
  const { slug } = await params
  const route = getRoute(slug)
  if (!route) notFound()
  const tariffCities = routeTariffCities(route.slug)
  const initialPrice = computeRoutePrice(getBuildPricing().config, tariffCities)
  // یادداشت بلوک قیمت: شمول تأییدشده (مثلاً عبور دریایی کیش) + توضیح مسیر
  const priceNote =
    [route.priceIncludes ? `مبلغ کل ${route.priceIncludes} است.` : null, routePriceNote(route.slug)]
      .filter(Boolean)
      .join(" ") || undefined
  // FAQ قیمت از تعرفهٔ زمان ساخت؛ همان عدد بلوک قیمت و عنوان متا
  const faqs = mergePriceFaq(
    routePriceFaq(getBuildPricing().config, route, tariffCities, routePriceNote(route.slug)),
    route.faqs ?? [],
  )

  return (
    <>
      <JsonLd
        data={serviceSchema({
          name: route.title,
          description: route.metaDescription,
          path: `/routes/${route.slug}/`,
          areaServed: ["تهران", route.destination],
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
          <RouteIcon className="h-4 w-4 text-accent-700" aria-hidden="true" />
          {faDigits(route.distance)} · زمان تقریبی حمل: {route.duration}
        </p>
        <RoutePrice
          destination={route.destination}
          tariffCities={tariffCities}
          initial={initialPrice}
          note={priceNote}
        />
        <div className="mt-6 max-w-content space-y-4 text-primary-500">
          {route.intro.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          {route.contextLinks?.map((l) => (
            <p key={l.href}>
              {l.before}
              <Link href={l.href} className="font-bold text-accent-700 underline underline-offset-4">
                {l.label}
              </Link>
              {l.after}
            </p>
          ))}
          <p className="text-sm">
            مبلغ این مسیر را با سایر شهرها مقایسه کنید:{" "}
            <Link href="/pricing/#bein-shahri" className="font-bold text-accent-700 underline underline-offset-4">
              جدول قیمت حمل خودرو بین‌شهری
            </Link>
          </p>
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
              className="font-bold text-accent-700 underline underline-offset-4"
            >
              آشنایی کامل با کفی خودروبر سیروان
            </Link>
          </div>
        </Section>
      )}
      {route.extraSections?.map((sec, i) => (
        <Section key={sec.heading} title={sec.heading} tone={i % 2 === 0 ? "soft" : undefined}>
          <div className="max-w-content space-y-4 text-primary-500">
            {sec.paragraphs.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
          {sec.list && sec.list.length > 0 && (
            <ul className="mt-4 grid max-w-content gap-3">
              {sec.list.map((item) => (
                <li key={item.slice(0, 24)} className="flex items-start gap-3">
                  <Check className="mt-1 h-5 w-5 shrink-0 text-success-600" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
          {sec.links && sec.links.length > 0 && (
            <p className="mt-6 flex flex-wrap gap-4">
              {sec.links.map((l) => (
                <Link
                  key={l.href + l.label}
                  href={l.href}
                  className="font-bold text-accent-700 underline underline-offset-4"
                >
                  {l.label}
                </Link>
              ))}
            </p>
          )}
        </Section>
      ))}
      {/* روند واقعی سفارش بین‌شهری — از قواعد موتور قیمت (pricing/document-fees.ts) */}
      <Section
        title={`از برآورد تا تحویل در مسیر ${route.destination}`}
        lead="حمل بین‌شهری چند مرحله‌ی مشخص دارد؛ دانستن آن‌ها پیش از تماس، زمان هماهنگی را کوتاه می‌کند."
      >
        <ol className="grid max-w-content gap-4">
          {[
            {
              t: "اطلاعاتی که هنگام تماس لازم است",
              d: "آدرس دقیق مبدأ و مقصد، مدل خودرو، وضعیت آن (روشن می‌شود یا نه، تصادفی است یا نه)، زمان دلخواه بارگیری و ارزش تقریبی خودرو.",
            },
            {
              t: "برآورد و تأیید قیمت",
              d: "برآوردگر آنلاین بازه‌ی قیمت را از مسافت واقعی مسیر و گروه نرخ‌نامه‌ی خودرو نشان می‌دهد. این عدد برآورد است؛ قیمت نهایی پس از بررسی شرایط پشت تلفن و پیش از اعزام تأیید می‌شود.",
            },
            {
              t: "بارنامه و بیمه‌نامه حمل",
              d: "برای حمل بین‌شهری بارنامه و بیمه‌نامه حمل صادر می‌شود و هزینه‌ی آن بر اساس ارزش اعلامی خودرو، جداگانه در برآورد نشان داده می‌شود.",
            },
            {
              t: "بارگیری و صورت‌جلسه",
              d: "پیش از بارگیری، وضعیت ظاهری و کیلومتر خودرو با حضور شما یا نماینده‌تان ثبت می‌شود؛ در مقصد همان صورت‌جلسه مبنای تحویل است.",
            },
          ].map((step, i) => (
            <li key={step.t} className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-900 font-black text-white"
              >
                {faDigits(String(i + 1))}
              </span>
              <span>
                <span className="block font-black">{step.t}</span>
                <span className="mt-1 block text-primary-500">{step.d}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-6 max-w-content text-sm text-primary-500">
          راهنمای کامل مدارک:{" "}
          <Link
            href="/blog/barname-bime-haml-khodro/"
            className="font-bold text-accent-700 underline underline-offset-4"
          >
            بارنامه و بیمه حمل خودرو؛ چک‌لیست حمل بین‌شهری
          </Link>
        </p>
      </Section>
      {faqs.length > 0 && (
        <Section title="سوالات متداول این مسیر" tone="soft">
          <div className="max-w-content">
            <FaqAccordion faqs={faqs} withSchema />
          </div>
        </Section>
      )}
      <Section title="مسیرهای مرتبط">
        <ul className="grid gap-4 sm:grid-cols-3">
          {getRelatedRoutes(route.slug).map((r) => (
            <li key={r.slug}>
              <Link
                href={`/routes/${r.slug}/`}
                className="flex h-full flex-col gap-1 rounded-xl border border-primary-900/10 p-5 transition-colors hover:border-accent-600"
              >
                <span className="font-bold">{r.title}</span>
                <span className="text-sm text-primary-500">
                  {faDigits(r.distance)} · {r.duration}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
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
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary-900/15 px-6 py-3 font-bold transition-colors hover:border-accent-600 hover:text-accent-700"
          >
            سایر مسیرهای بین‌شهری
          </Link>
        </div>
      </Section>
      <CtaBand title={`برای ${route.title} همین حالا قیمت بگیرید`} />
    </>
  )
}
