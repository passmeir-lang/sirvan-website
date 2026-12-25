import { CommentSection } from "@/components/comments/CommentSection"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Download, ExternalLink } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { CtaBand } from "@/components/shared/CtaBand"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { JsonLd } from "@/components/seo/JsonLd"
import { articleSchema } from "@/lib/schema"
import { getPost, posts } from "@/content/blog"
import { getService, serviceHref } from "@/content/services"
import { ExpertCrossSell } from "@/components/expert/ExpertCta"
import { faDigits } from "@/lib/utils"
import { InlineLinkRow } from "@/components/seo/RelatedLinks"
import { articleLinkBundle } from "@/lib/internal-links"
import { PhotoFigure } from "@/components/media/PhotoFigure"
import { photoFallbackSrc, photoForPost } from "@/content/gallery"
import { site } from "@/config/site"
import { pageMetadata } from "@/lib/seo"
import { Fragment } from "react"
import { PriceFirstCta } from "@/components/pricing/PriceFirstCta"
import { computePrices } from "@/components/pricing/price-model"
import { getBuildPricing } from "@/lib/build-pricing"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return {}
  const leadPhoto = photoForPost(post.slug)
  return pageMetadata({
    title: post.metaTitle ?? post.title,
    description: post.metaDescription,
    path: `/blog/${post.slug}/`,
    type: "article",
    publishedTime: post.publishDate,
    modifiedTime: post.dateModified ?? post.publishDate,
    ...(leadPhoto
      ? {
          image: {
            url: photoFallbackSrc(leadPhoto),
            alt: leadPhoto.alt,
            width: leadPhoto.width,
            height: leadPhoto.height,
          },
        }
      : {}),
  })
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()
  // CTA قیمتمحور داخل متن — قیمت زمان ساخت، پس از بارگذاری قیمت زندهٔ پنل
  const cta = post.conversionCta
  const ctaPrices = cta ? computePrices(getBuildPricing().config) : undefined

  const related = post.relatedService ? getService(post.relatedService) : undefined
  const relatedPosts = (post.relatedPosts ?? [])
    .map((s) => getPost(s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
  // تصویر شاخص واقعی مقاله — فقط برای مقالاتی که عکس مرتبط داریم
  const leadPhoto = photoForPost(post.slug)

  return (
    <>
      <JsonLd
        data={{
          ...articleSchema({
            title: post.title,
            description: post.metaDescription,
            slug: post.slug,
            datePublished: post.publishDate,
            dateModified: post.dateModified,
            section: post.cluster,
            image: leadPhoto ? `${site.url}${photoFallbackSrc(leadPhoto)}` : undefined,
          }),
        }}
      />
      <Breadcrumbs
        items={[
          { name: "مجله", href: "/blog/" },
          { name: post.title, href: `/blog/${post.slug}/` },
        ]}
      />
      <article className="mx-auto max-w-content px-4 py-8 md:px-0">
        <span className="text-sm font-bold text-accent-700">{post.cluster}</span>
        <h1 className="mt-2 text-3xl leading-snug md:text-4xl">
          {post.h1 ?? post.title}
        </h1>
        <p className="mt-3 text-xs text-primary-500">
          {post.publishDate && (
            <>
              <time dateTime={post.publishDate}>
                انتشار: {new Intl.DateTimeFormat("fa-IR", {
                  year: "numeric", month: "long", day: "numeric",
                }).format(new Date(`${post.publishDate}T12:00:00Z`))}
              </time>
              {" · "}
            </>
          )}
          زمان مطالعه: {faDigits(String(post.readingMinutes))} دقیقه
        </p>
        <p className="mt-6 text-lg text-primary-500">{post.excerpt}</p>
        {post.download && (
          <div className="mt-6 flex flex-col items-start gap-2 rounded-xl border border-primary-900/10 bg-surface p-5">
            <a
              href={post.download.file}
              download
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent-500 px-6 py-3 font-black text-primary-900 transition-colors hover:bg-accent-600"
            >
              <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
              {post.download.label}
            </a>
            {post.download.note && <p className="text-sm text-primary-500">{post.download.note}</p>}
          </div>
        )}

        {leadPhoto && (
          <PhotoFigure
            photo={leadPhoto}
            sizes="(min-width: 1024px) 720px, 100vw"
            ratio="16 / 9"
            context={`blog:${post.slug}`}
          />
        )}

        {post.sections.length >= 4 && (
          <nav aria-label="فهرست مطالب" className="mt-8 rounded-xl bg-surface p-6">
            <p className="font-black">در این مطلب می‌خوانید</p>
            <ol className="mt-3 space-y-2 text-sm">
              {post.sections.map((s, i) => (
                <li key={s.heading}>
                  <a href={`#section-${i + 1}`} className="font-bold text-accent-700">
                    {s.heading}
                  </a>
                </li>
              ))}
              {post.faqs && post.faqs.length > 0 && (
                <li>
                  <a href="#faq" className="font-bold text-accent-700">
                    سوالات متداول
                  </a>
                </li>
              )}
            </ol>
          </nav>
        )}

        {post.sections.map((section, i) => (
          <Fragment key={section.heading}>
          <section
            id={`section-${i + 1}`}
            className="mt-10 scroll-mt-24"
          >
            <h2 className="text-2xl">{section.heading}</h2>
            {section.paragraphs.map((p) => (
              <p key={p.slice(0, 24)} className="mt-4 leading-8 text-primary-500">
                {p}
              </p>
            ))}
            {section.table && (
              <div className="mt-4 overflow-x-auto rounded-xl border border-primary-900/10">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-surface">
                      {section.table.headers.map((h) => (
                        <th key={h} className="border-b border-primary-900/10 px-4 py-2 text-right font-black text-primary-900">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row, ri) => (
                      <tr key={row.join("-") + ri} className="odd:bg-white even:bg-surface/50">
                        {row.map((cell, ci) => (
                          <td key={ci} className="border-b border-primary-900/5 px-4 py-2 text-right text-primary-500">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {section.list && section.list.length > 0 && (
              <ul className="mt-4 list-disc space-y-2 pr-6 text-primary-500">
                {section.list.map((item) => (
                  <li key={item.slice(0, 24)}>{item}</li>
                ))}
              </ul>
            )}
            {section.links && section.links.length > 0 && (
              <p className="mt-4 flex flex-wrap gap-2">
                {section.links.map((l) => (
                  <Link
                    key={l.href + l.label}
                    href={l.href}
                    className="inline-flex items-center gap-1 rounded-full bg-surface px-4 py-1.5 text-sm font-bold text-accent-700"
                  >
                    {l.label}
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ))}
              </p>
            )}
          </section>
          {cta && ctaPrices && cta.afterSections.includes(i) && (
            <PriceFirstCta
              variant={cta.variant}
              stage={cta.afterSections.indexOf(i) === 0 ? "early" : "late"}
              initial={ctaPrices}
            />
          )}
          </Fragment>
        ))}

        {post.faqs && post.faqs.length > 0 && (
          <section id="faq" className="mt-12 scroll-mt-24">
            <h2 className="text-2xl">سوالات متداول</h2>
            <div className="mt-4">
              <FaqAccordion faqs={post.faqs} withSchema />
            </div>
          </section>
        )}

        {post.sources && post.sources.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl">منابع و مطالعه بیشتر</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {post.sources.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-accent-700"
                  >
                    {s.label}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* پل تبدیل — موتور لینک داخلی برای هر مقاله خدمت، منطقه، مسیر،
            کارشناسی و برآورد قیمت مرتبط را با لنگر متنی متنوع انتخاب می‌کند */}
        <div className="mt-12">
          <InlineLinkRow
            label="ادامه‌ی مسیر شما"
            targets={articleLinkBundle(post).commercial}
            sourceKey={post.slug}
          />
        </div>

        <ExpertCrossSell />

        {related && (
          <div className="mt-12 rounded-xl bg-surface p-6">
            <p className="font-bold">مرتبط با این مطلب:</p>
            <Link
              href={serviceHref(related)}
              className="mt-2 inline-flex items-center gap-1 font-bold text-accent-700"
            >
              {related.title}
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}

        {relatedPosts.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl">مقاله‌های مرتبط</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {relatedPosts.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/blog/${p.slug}/`}
                    className="flex h-full flex-col gap-2 rounded-xl border border-primary-900/10 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
                  >
                    <span className="text-xs font-bold text-accent-700">{p.cluster}</span>
                    <span className="font-bold">{p.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
      <div className="mx-auto max-w-content px-4 pb-12"><CommentSection target={"blog:"+post.slug}/></div>
      <CtaBand title={post.ctaTitle} />
    </>
  )
}
