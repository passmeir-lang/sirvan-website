import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { CtaBand } from "@/components/shared/CtaBand"
import { generalFaqs } from "@/content/faq"

export const metadata: Metadata = pageMetadata({
  title: "سوالات متداول | خودروبر سیروان",
  description: "پاسخ سوالات رایج درباره امداد خودرو، حمل با خودروبر کفی، هزینه‌ها، بیمه حمل و حمل خودرو بین‌شهری.",
  path: "/faq/",
})

export default function FaqPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "سوالات متداول", href: "/faq/" }]} />
      <div className="mx-auto max-w-page px-4 py-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">سوالات متداول</h1>
        <div className="mt-8 max-w-content">
          <FaqAccordion faqs={generalFaqs} withSchema />
        </div>
      </div>
      <CtaBand title="پاسخ سوالتان را پیدا نکردید؟ تماس بگیرید" />
    </>
  )
}
