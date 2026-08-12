import type { Metadata } from "next"
import Link from "next/link"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { CtaBand } from "@/components/shared/CtaBand"
import { posts } from "@/content/blog"
import { faDigits } from "@/lib/utils"
import { JsonLd } from "@/components/seo/JsonLd"
import { webPageSchema } from "@/lib/schema"

export const metadata: Metadata = {
  title: "مجله سیروان — راهنمای امداد و حمل خودرو",
  description:
    "راهنماهای کاربردی برای رانندگان: خرابی خودرو در جاده، باتری‌به‌دست امن، حمل خودروی اتوماتیک و لوکس، هزینه‌های حمل و نکات سفر.",
  alternates: { canonical: "/blog/" },
}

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
      <Breadcrumbs items={[{ name: "مجله", href: "/blog/" }]} />
      <div className="mx-auto max-w-page px-4 py-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">مجله سیروان</h1>
        <p className="mt-4 max-w-content text-primary-500">
          راهنماهای کاربردی و بدون اغراق برای رانندگان — نوشته‌شده بر اساس تجربه واقعی تیم
          امداد و حمل سیروان.
        </p>
        <ul className="mt-10 grid gap-6 md:grid-cols-2">
          {posts.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/blog/${p.slug}/`}
                className="flex h-full flex-col gap-3 rounded-xl border border-primary-900/10 p-6 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="text-xs font-bold text-accent-600">{p.cluster}</span>
                <h2 className="text-xl">{p.title}</h2>
                <p className="text-sm text-primary-500">{p.excerpt}</p>
                <span className="mt-auto pt-2 text-xs text-primary-500">
                  زمان مطالعه: {faDigits(String(p.readingMinutes))} دقیقه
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
