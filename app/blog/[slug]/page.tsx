import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { CtaBand } from "@/components/shared/CtaBand"
import { JsonLd } from "@/components/seo/JsonLd"
import { articleSchema } from "@/lib/schema"
import { getPost, posts } from "@/content/blog"
import { getService } from "@/content/services"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return {}
  return {
    title: { absolute: post.title },
    description: post.metaDescription,
    alternates: { canonical: `/blog/${post.slug}/` },
    openGraph: { type: "article", publishedTime: post.publishDate },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const related = post.relatedService ? getService(post.relatedService) : undefined

  return (
    <>
      <JsonLd
        data={articleSchema({
          title: post.title,
          description: post.metaDescription,
          slug: post.slug,
          datePublished: post.publishDate,
        })}
      />
      <Breadcrumbs
        items={[
          { name: "مجله", href: "/blog/" },
          { name: post.title, href: `/blog/${post.slug}/` },
        ]}
      />
      <article className="mx-auto max-w-content px-4 py-8 md:px-0">
        <span className="text-sm font-bold text-accent-600">{post.cluster}</span>
        <h1 className="mt-2 text-3xl leading-snug md:text-4xl">{post.title}</h1>
        <p className="mt-6 text-lg text-primary-500">{post.excerpt}</p>
        {post.sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="text-2xl">{section.heading}</h2>
            {section.paragraphs.map((p) => (
              <p key={p.slice(0, 24)} className="mt-4 text-primary-500">
                {p}
              </p>
            ))}
          </section>
        ))}
        {related && (
          <div className="mt-12 rounded-xl bg-surface p-6">
            <p className="font-bold">مرتبط با این مطلب:</p>
            <Link
              href={`/services/${related.slug}/`}
              className="mt-2 inline-flex items-center gap-1 font-bold text-accent-600"
            >
              {related.title}
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </article>
      <CtaBand />
    </>
  )
}
