import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { CoverageSection } from "@/components/sections/CoverageSection"
import { Section } from "@/components/shared/Section"
import { CtaBand } from "@/components/shared/CtaBand"
import { IranMap } from "@/components/map/IranMap"
import { JsonLd } from "@/components/seo/JsonLd"
import { itemListSchema } from "@/lib/schema"
import { cities } from "@/content/cities"

export const metadata: Metadata = pageMetadata({
  title: "مناطق تحت پوشش | خودروبر سیروان",
  description: "مناطق پوشش خودروبر سیروان: تمام مناطق تهران، کرج، اسلامشهر، شهریار، پردیس و فرودگاه امام. اعزام سریع شبانه‌روزی.",
  path: "/coverage/",
})

export default function CoveragePage() {
  return (
    <>
      <JsonLd
        data={itemListSchema({
          name: "مناطق تحت پوشش خودروبر سیروان",
          items: cities.map((c) => ({ name: c.title, href: `/coverage/${c.slug}/` })),
        })}
      />
      <Breadcrumbs items={[{ name: "مناطق پوشش", href: "/coverage/" }]} />
      <h1 className="mx-auto max-w-page px-4 pt-6 text-3xl md:px-8 md:text-4xl">
        مناطق تحت پوشش
      </h1>
      <Section
        title="پوشش سراسری کفی خودروبر روی نقشه"
        lead="پایگاه اصلی ما تهران است و حمل بین‌شهری به تمام مراکز استان انجام می‌شود. برای برآورد مسیر و قیمت، از برآوردگر آنلاین استفاده کنید."
      >
        <div className="rounded-xl bg-primary-900 p-4 md:p-6">
          <IranMap labels="major" className="mx-auto max-w-3xl" />
        </div>
        <div className="mt-6">
          <Link
            href="/estimate/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-500 px-6 py-3 font-black text-primary-900 transition-colors hover:bg-accent-600"
          >
            برآورد آنلاین مسیر و قیمت
          </Link>
        </div>
      </Section>
      <CoverageSection />
      <CtaBand />
    </>
  )
}
