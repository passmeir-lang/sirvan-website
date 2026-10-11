import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { ServicesGrid } from "@/components/sections/ServicesGrid"
import { CtaBand } from "@/components/shared/CtaBand"
import { JsonLd } from "@/components/seo/JsonLd"
import { itemListSchema } from "@/lib/schema"
import { serviceHref, services } from "@/content/services"

export const metadata: Metadata = pageMetadata({
  title: "خدمات خودروبر سیروان | کفی، یدک‌کش و امداد خودرو تهران",
  description: "خدمات خودروبر سیروان: کفی خودروبر، حمل همراه با کارشناس، حمل بین‌شهری، یدک‌کش، امداد سیار، باتری‌به‌دست، تعمیر در محل و رهاسازی با وینچ — شبانه‌روزی در تهران.",
  path: "/services/",
})

export default function ServicesPage() {
  return (
    <>
      <JsonLd
        data={itemListSchema({
          name: "خدمات حمل و امداد خودرو خودروبر سیروان",
          items: services.map((s) => ({ name: s.title, href: serviceHref(s) })),
        })}
      />
      <Breadcrumbs items={[{ name: "خدمات", href: "/services/" }]} />
      <h1 className="mx-auto max-w-page px-4 pt-6 text-3xl md:px-8 md:text-4xl">
        خدمات امداد و حمل خودرو
      </h1>
      <p className="mx-auto max-w-page px-4 pt-3 text-sm leading-7 text-primary-500 md:px-8">
        نمی‌دانید کدام سرویس مناسب خودروی شماست؟{" "}
        <Link
          href="/compare/"
          className="font-bold text-accent-700 underline underline-offset-4"
        >
          مقایسه هوشمند خدمات
        </Link>{" "}
        با چند سوال کوتاه، امن‌ترین گزینه را با دلیل فنی مشخص می‌کند.
      </p>
      <ServicesGrid />
      <CtaBand />
    </>
  )
}
