import type { Metadata } from "next"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { CoverageSection } from "@/components/sections/CoverageSection"
import { CtaBand } from "@/components/shared/CtaBand"

export const metadata: Metadata = {
  title: "مناطق تحت پوشش",
  description:
    "مناطق پوشش خودروبر سیروان: تمام مناطق تهران، کرج، اسلامشهر، شهریار، پردیس و فرودگاه امام. اعزام سریع شبانه‌روزی.",
  alternates: { canonical: "/coverage/" },
}

export default function CoveragePage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "مناطق پوشش", href: "/coverage/" }]} />
      <h1 className="mx-auto max-w-page px-4 pt-6 text-3xl md:px-8 md:text-4xl">
        مناطق تحت پوشش
      </h1>
      <CoverageSection />
      <CtaBand />
    </>
  )
}
