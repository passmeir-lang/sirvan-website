import Link from "next/link"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { CtaBand } from "@/components/shared/CtaBand"
import { posts } from "@/content/blog"
import { faDigits } from "@/lib/utils"
import { JsonLd } from "@/components/seo/JsonLd"
import { itemListSchema, webPageSchema } from "@/lib/schema"
import { pageMetadata } from "@/lib/seo"

export const metadata = pageMetadata({
  title: "مجله حمل خودرو و امداد جاده‌ای | خودروبر سیروان",
  description:
    "راهنماهای تخصصی و کاربردی حمل خودرو با کفی، امداد جاده‌ای، هزینه خودروبر، بیمه و بارنامه، خودروهای اتوماتیک، برقی، لوکس و تصادفی.",
  path: "/blog/",
})

export default function BlogPage() {
  return (
    <>
      <JsonLd
        data={webPageSchema({
          name: "مجله سیروان — راهنمای حمل خودرو با کفی و امداد خودرو",
          description:
            "راهنماهای کاربردی درباره‌ی حمل خودرو با کفی، هزینه‌ها، کارشناسی پیش از تحویل و امداد خودروی اضطراری.",
          path: "/blog/",
          type: "CollectionPage",
        })}
      />
      <JsonLd
        data={itemListSchema({
          name: "مقاله‌های مجله خودروبر سیروان",
          items: posts.map((post) => ({
            name: post.title,
            href: `/blog/${post.slug}/`,
          })),
        })}
      />
      <Breadcrumbs items={[{ name: "مجله", href: "/blog/" }]} />
      <div className="mx-auto max-w-page px-4 py-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">مجله سیروان</h1>
        <p className="mt-4 max-w-content text-primary-500">
          راهنماهای کاربردی برای هماهنگی حمل خودرو، مقایسه هزینه و تحویل؛ دستور سازنده و بررسی متخصص برای تصمیم فنی هر خودرو مقدم است.
        </p>
        <ul className="mt-10 grid gap-6 md:grid-cols-2">
          {posts.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/blog/${p.slug}/`}
                className="flex h-full flex-col gap-3 rounded-xl border border-primary-900/10 p-6 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="text-xs font-bold text-accent-700">{p.cluster}</span>
                <h2 className="text-xl">{p.title}</h2>
                <p className="text-sm text-primary-500">{p.excerpt}</p>
                <span className="mt-auto pt-2 text-xs text-primary-500">
                  {p.publishDate && (
                    <>
                      <time dateTime={p.publishDate}>
                        {new Intl.DateTimeFormat("fa-IR", {
                          year: "numeric", month: "long", day: "numeric",
                        }).format(new Date(`${p.publishDate}T12:00:00Z`))}
                      </time>
                      {" · "}
                    </>
                  )}
                  {faDigits(String(p.readingMinutes))} دقیقه مطالعه
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <CtaBand />
    </>
  )
}
