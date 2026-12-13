import Link from "next/link"
import { MapPin } from "lucide-react"
import { Section } from "@/components/shared/Section"
import { cities } from "@/content/cities"

/** مناطق پوشش — لینک به صفحات شهری (ستون فقرات سئوی محلی) */
export function CoverageSection() {
  return (
    <Section
      title="مناطق تحت پوشش"
      lead="تمام مناطق تهران و شهرهای اطراف را شبانه‌روزی پوشش می‌دهیم؛ حمل بین‌شهری به سراسر کشور انجام می‌شود."
      tone="soft"
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cities.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/coverage/${c.slug}/`}
              className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
            >
              <span className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-accent-700" aria-hidden="true" />
                <span className="font-bold">{c.title}</span>
              </span>
              <span className="text-xs font-bold text-success-700">{c.responseTime}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  )
}
