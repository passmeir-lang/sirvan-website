import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { CtaBand } from "@/components/shared/CtaBand"
import { routes } from "@/content/routes"
import { JsonLd } from "@/components/seo/JsonLd"
import { itemListSchema } from "@/lib/schema"

export const metadata: Metadata = pageMetadata({
  title: "مسیرهای حمل خودرو بین‌شهری از تهران | خودروبر سیروان",
  description: "حمل خودرو با خودروبر از تهران به مشهد، شمال، اصفهان، شیراز، تبریز و سراسر کشور — با بارنامه رسمی، بیمه حمل و قیمت قطعی قبل از حرکت.",
  path: "/routes/",
})

export default function RoutesPage() {
  return (
    <>
      <JsonLd
        data={itemListSchema({
          name: "مسیرهای حمل خودرو از تهران",
          items: routes.map((r) => ({ name: r.title, href: `/routes/${r.slug}/` })),
        })}
      />
      <Breadcrumbs items={[{ name: "حمل بین‌شهری", href: "/routes/" }]} />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">
          حمل خودرو بین‌شهری از تهران به سراسر کشور
        </h1>
        <p className="mt-4 max-w-content text-primary-500">
          خودروی شما با کفی استاندارد، مهار از طوقه چرخ و بارنامه رسمی حمل می‌شود. مبلغ
          قطعی قبل از حرکت اعلام می‌شود و در مقصد تغییر نمی‌کند. مسیرهای زیر پرترددترین
          مقاصد ما هستند؛ برای سایر شهرها نیز کافی است تماس بگیرید.
        </p>
      </div>
      <Section>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {routes.map((r) => (
            <li key={r.slug}>
              <Link
                href={`/routes/${r.slug}/`}
                className="flex h-full flex-col gap-2 rounded-xl border border-primary-900/10 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="text-lg font-bold">{r.title}</span>
                <span className="text-sm text-primary-500">
                  {r.distance} · حدود {r.duration}
                </span>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-bold text-accent-700">
                  جزئیات مسیر
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <CtaBand title="مقصد شما در لیست نیست؟ تماس بگیرید تا هماهنگ کنیم" />
    </>
  )
}
