import { ChevronDown } from "lucide-react"
import { JsonLd } from "@/components/seo/JsonLd"
import { faqSchema } from "@/lib/schema"

type FaqAccordionProps = {
  faqs: Array<{ q: string; a: string }>
  /** فقط در یک بلوک در هر صفحه true باشد */
  withSchema?: boolean
}

/**
 * آکاردئون بدون جاوااسکریپت — details/summary بومی مرورگر.
 * کیبورد، صفحه‌خوان و SEO بدون یک بایت JS.
 */
export function FaqAccordion({ faqs, withSchema = false }: FaqAccordionProps) {
  return (
    <div className="divide-y divide-primary-900/10 rounded-xl border border-primary-900/10 bg-white shadow-ambient">
      {withSchema && <JsonLd data={faqSchema(faqs)} />}
      {faqs.map(({ q, a }) => (
        <details key={q} className="group px-5 py-4">
          <summary className="flex min-h-11 cursor-pointer select-none list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
            <span>{q}</span>
            <ChevronDown
              className="h-5 w-5 shrink-0 text-primary-500 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </summary>
          <p className="mt-3 max-w-content text-primary-500">{a}</p>
        </details>
      ))}
    </div>
  )
}
