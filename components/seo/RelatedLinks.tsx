import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { anchorFor, type LinkTarget } from "@/lib/internal-links"

/**
 * بلوک لینک داخلی — Server Component با صفر جاوااسکریپت سمت کلاینت.
 * لینک‌ها باید در HTML اولیه به شکل <a href> واقعی حاضر باشند تا اقتدار منتقل شود.
 */
const KIND_LABEL: Record<LinkTarget["kind"], string> = {
  service: "خدمت",
  segment: "نوع خودرو",
  city: "منطقه",
  route: "مسیر",
  expert: "کارشناسی",
  article: "راهنما",
  tool: "ابزار",
}

export function RelatedLinks({
  title,
  lead,
  targets,
  sourceKey,
  tone = "soft",
  showKind = true,
}: {
  title: string
  lead?: string
  targets: LinkTarget[]
  sourceKey: string
  tone?: "white" | "soft"
  showKind?: boolean
}) {
  if (targets.length === 0) return null
  return (
    <section className={tone === "soft" ? "bg-surface py-16 md:py-24" : "py-16 md:py-24"}>
      <div className="mx-auto max-w-page px-4 md:px-8">
        <h2 className="text-2xl md:text-4xl">{title}</h2>
        {lead ? <p className="mt-4 max-w-content text-primary-500">{lead}</p> : null}
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {targets.map((t) => (
            <li key={`${t.kind}-${t.slug}`}>
              <Link
                href={t.href}
                className="flex h-full flex-col gap-2 rounded-xl border border-primary-900/10 bg-white p-5 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
              >
                {showKind ? (
                  <span className="text-2xs font-bold text-accent-600">
                    {KIND_LABEL[t.kind]}
                  </span>
                ) : null}
                <span className="font-bold leading-7">{anchorFor(t, sourceKey)}</span>
                <span className="text-sm leading-6 text-primary-500">{t.blurb}</span>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-bold text-accent-600">
                  مشاهده
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** ردیف لینک جمع‌وجور — مناسب پایان مقاله */
export function InlineLinkRow({
  label,
  targets,
  sourceKey,
}: {
  label: string
  targets: LinkTarget[]
  sourceKey: string
}) {
  if (targets.length === 0) return null
  return (
    <div className="rounded-xl border border-primary-900/10 bg-surface p-5">
      <p className="text-sm font-bold text-primary-900">{label}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {targets.map((t) => (
          <li key={`${t.kind}-${t.slug}`}>
            <Link
              href={t.href}
              className="inline-flex rounded-full border border-primary-900/10 bg-white px-4 py-1.5 text-sm text-primary-900 transition duration-300 hover:border-accent-600/40 hover:text-accent-600"
            >
              {anchorFor(t, sourceKey)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
