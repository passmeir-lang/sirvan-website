import type { Metadata } from "next"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { ServicesGrid } from "@/components/sections/ServicesGrid"
import { CtaBand } from "@/components/shared/CtaBand"

export const metadata: Metadata = {
  title: "خدمات امداد و حمل خودرو",
  description:
    "خدمات خودروبر سیروان: امداد خودرو سیار، یدک‌کش، خودروبر کفی و حمل خودرو بین‌شهری — شبانه‌روزی با بیمه حمل.",
  alternates: { canonical: "/services/" },
}

export default function ServicesPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "خدمات", href: "/services/" }]} />
      <h1 className="mx-auto max-w-page px-4 pt-6 text-3xl md:px-8 md:text-4xl">
        خدمات امداد و حمل خودرو
      </h1>
      <ServicesGrid />
      <CtaBand />
    </>
  )
}
