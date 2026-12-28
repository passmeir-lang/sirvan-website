import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Check } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { CtaBand } from "@/components/shared/CtaBand"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { JsonLd } from "@/components/seo/JsonLd"
import { serviceSchema } from "@/lib/schema"
import { ExpertBadge } from "@/components/expert/badges"
import { InspectionTimelineCompact } from "@/components/expert/InspectionTimeline"
import { InspectionChecklist } from "@/components/expert/InspectionChecklist"
import { ExpertTrustGrid } from "@/components/expert/ExpertTrust"
import { ExpertStickyCta } from "@/components/expert/ExpertCta"
import {
  EXPERT_SERVICE_NAME,
  EXPERT_SERVICE_PATH,
  expertLandings,
  getLanding,
  landingHref,
  relatedLandings,
} from "@/content/expert"
import { getPost } from "@/content/blog"
import { PhotoFigure } from "@/components/media/PhotoFigure"
import { photoForExpertLanding } from "@/content/gallery"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return expertLandings.map((landing) => ({ slug: landing.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const landing = getLanding(slug)
  if (!landing) return {}
  return pageMetadata({
    title: landing.metaTitle,
    description: landing.metaDescription,
    keywords: landing.keywords,
    path: landingHref(landing.slug),
  })
}

export default async function ExpertLandingPage({ params }: Props) {
  const { slug } = await params
  const landing = getLanding(slug)
  if (!landing) notFound()

  const siblings = relatedLandings(landing.slug)
  const articles = landing.relatedArticles
    .map((articleSlug) => getPost(articleSlug))
    .filter((post): post is NonNullable<typeof post> => Boolean(post))
  const photo = photoForExpertLanding(landing.slug)

  return (
    <>
      <JsonLd
        data={serviceSchema({
          name: landing.title,
          description: landing.metaDescription,
          path: landingHref(landing.slug),
        })}
      />
      <Breadcrumbs
        items={[
          { name: "خدمات", href: "/services/" },
          { name: EXPERT_SERVICE_NAME, href: EXPERT_SERVICE_PATH },
          { name: landing.title, href: landingHref(landing.slug) },
        ]}
      />

      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <ExpertBadge />
        <h1 className="mt-4 text-3xl md:text-4xl">{landing.title}</h1>
        <p className="mt-4 max-w-content text-lg text-primary-500">{landing.excerpt}</p>
        <p className="mt-2 max-w-content text-sm text-primary-400">{landing.audience}</p>

        {landing.contextLinks?.map((l) => (
          <p key={l.href} className="mt-3 max-w-content text-sm text-primary-500">
            {l.before}
            <Link
              href={l.href}
              className="font-bold text-accent-700 underline underline-offset-4"
            >
              {l.label}
            </Link>
            {l.after}
          </p>
        ))}

        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {landing.heroPoints.map((point) => (
            <li
              key={point}
              className="flex items-start gap-3 rounded-xl border border-primary-900/10 bg-white p-4 shadow-ambient"
            >
              <Check
                className="mt-0.5 h-5 w-5 shrink-0 text-success-600"
                aria-hidden="true"
              />
              <span className="text-sm font-bold">{point}</span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <CallButton size="lg" showNumber />
          <WhatsAppButton size="lg" variant="soft" />
          <Link
            href="/estimate/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary-900/10 bg-white px-5 font-bold shadow-ambient transition hover:shadow-raised"
          >
            برآورد قیمت این حالت
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {landing.sections.map((section, index) => (
        <Section
          key={section.heading}
          title={section.heading}
          tone={index % 2 === 0 ? "white" : "soft"}
        >
          <div className="max-w-content space-y-4 text-primary-500">
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 32)}>{paragraph}</p>
            ))}
            {section.list && (
              <ul className="grid gap-2 pt-2">
                {section.list.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Check
                      className="mt-1 h-4 w-4 shrink-0 text-success-600"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Section>
      ))}

      {photo && (
        <div className="mx-auto max-w-page px-4 md:px-8">
          <PhotoFigure
            photo={photo}
            sizes="(min-width: 1024px) 900px, 100vw"
            ratio="16 / 9"
            className="max-w-4xl"
            context={`expert:${landing.slug}`}
          />
        </div>
      )}

      <Section
        title="مسیر کار در یک نگاه"
        lead="از ثبت سفارش تا تحویل در مقصد."
        tone="soft"
      >
        <InspectionTimelineCompact />
        <p className="mt-6 text-sm text-primary-500">
          شرح کامل هر مرحله را در{" "}
          <Link
            href={`${EXPERT_SERVICE_PATH}#how-it-works`}
            className="font-bold text-accent-700 hover:underline"
          >
            صفحه‌ی سرویس همراه با کارشناس
          </Link>{" "}
          بخوانید.
        </p>
      </Section>

      <Section
        title="چک‌لیست کارشناسی مخصوص این حالت"
        lead="بندهایی که در این وضعیت واقعاً بررسی می‌شوند."
      >
        <InspectionChecklist kind={landing.checklistKind} />
      </Section>

      <Section title="چرا گزارش ما قابل اتکاست؟" tone="soft">
        <ExpertTrustGrid limit={4} />
      </Section>

      <Section title="سوالات متداول این حالت">
        <div className="max-w-content">
          <FaqAccordion faqs={landing.faqs} withSchema />
        </div>
      </Section>

      {(siblings.length > 0 || articles.length > 0) && (
        <Section title="ادامه‌ی مطالعه" tone="soft">
          <div className="grid gap-8 lg:grid-cols-2">
            {siblings.length > 0 && (
              <div>
                <h3 className="font-black">حالت‌های مرتبط</h3>
                <ul className="mt-4 grid gap-3">
                  {siblings.map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={landingHref(item.slug)}
                        className="flex items-start gap-2 rounded-xl border border-primary-900/10 bg-white p-4 text-sm shadow-ambient transition hover:shadow-raised"
                      >
                        <ArrowLeft
                          className="mt-1 h-4 w-4 shrink-0 text-accent-700"
                          aria-hidden="true"
                        />
                        <span>
                          <span className="font-bold">{item.title}</span>
                          <span className="mt-1 block text-primary-500">
                            {item.excerpt}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {articles.length > 0 && (
              <div>
                <h3 className="font-black">مقاله‌های مرتبط</h3>
                <ul className="mt-4 grid gap-3">
                  {articles.map((post) => (
                    <li key={post.slug}>
                      <Link
                        href={`/blog/${post.slug}/`}
                        className="flex items-start gap-2 rounded-xl border border-primary-900/10 bg-white p-4 text-sm shadow-ambient transition hover:shadow-raised"
                      >
                        <ArrowLeft
                          className="mt-1 h-4 w-4 shrink-0 text-accent-700"
                          aria-hidden="true"
                        />
                        <span>
                          <span className="font-bold">{post.title}</span>
                          <span className="mt-1 block text-primary-500">
                            {post.excerpt}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <p className="mt-8 text-sm text-primary-500">
            همه‌ی حالت‌های این سرویس را در{" "}
            <Link href="/expert/" className="font-bold text-accent-700 hover:underline">
              فهرست حمل همراه با کارشناس
            </Link>{" "}
            ببینید.
          </p>
        </Section>
      )}

      <ExpertStickyCta />

      <CtaBand title={`${landing.title} — همین حالا هماهنگ کنید`} />
    </>
  )
}
