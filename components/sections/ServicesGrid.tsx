import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Section } from "@/components/shared/Section"
import { services } from "@/content/services"

/** کارت‌های خدمات — لینک به صفحات پیلار (لینک‌سازی داخلی) */
export function ServicesGrid() {
  return (
    <Section
      title="خدمات ما"
      lead="از امداد فوری کنار خیابان تا حمل تخصصی بین‌شهری — هر چهار خدمت با بیمه حمل و تجهیزات استاندارد ارائه می‌شود."
      tone="soft"
    >
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((s) => {
          const Icon = s.icon
          return (
            <Link
              key={s.slug}
              href={`/services/${s.slug}/`}
              className="group flex flex-col gap-4 rounded-xl bg-white p-6 shadow-ambient transition-shadow hover:shadow-raised"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-100 text-accent-600">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="text-lg">{s.title}</h3>
              <p className="text-sm text-primary-500">{s.excerpt}</p>
              <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-accent-600">
                جزئیات خدمت
                <ArrowLeft
                  className="h-4 w-4 transition-transform group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </Link>
          )
        })}
      </div>
    </Section>
  )
}
