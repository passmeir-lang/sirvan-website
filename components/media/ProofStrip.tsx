import Link from "next/link"
import { ArrowLeft, Camera } from "lucide-react"
import { Section } from "@/components/shared/Section"
import { SirvanImage } from "@/components/media/SirvanImage"
import { captionFor, proofPhotos } from "@/content/gallery"

/**
 * نوار «نمونه حمل‌های انجام‌شده» — اثبات بصری روی صفحه‌ی اصلی.
 * هر کارت به مرتبط‌ترین صفحه‌ی خدمت لینک می‌دهد تا صرفاً تزئینی نباشد.
 */
export function ProofStrip() {
  return (
    <Section
      id="nemoone-haml"
      tone="soft"
      title="نمونه حمل‌های انجام‌شده با کفی سیروان"
      lead="تصاویر زیر از عملیات واقعی خودروبر سیروان ثبت شده‌اند — خودروی لوکس، برقی، وارداتی و کلاسیک روی کفی. هیچ عکس آرشیوی یا استوکی در این صفحه استفاده نشده است."
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {proofPhotos.map((photo) => {
          const target = photo.relatedPages[0]
          return (
            <li key={photo.id}>
              <Link
                href={target.href}
                className="group block h-full overflow-hidden rounded-2xl bg-white shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
              >
                <span
                  className="block overflow-hidden"
                  style={{ aspectRatio: "4 / 3" }}
                >
                  <SirvanImage
                    photo={photo}
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
                  />
                </span>
                <span className="block p-4">
                  <span className="text-2xs font-bold text-accent-600">
                    {photo.vehicleType}
                  </span>
                  <span className="mt-2 block text-sm leading-relaxed text-primary-500">
                    {captionFor(photo, "proof")}
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary-900">
                    {target.label}
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link
          href="/gallery/"
          className="inline-flex items-center gap-2 rounded-xl bg-primary-900 px-6 py-3 font-bold text-white transition duration-300 hover:bg-primary-800"
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          دیدن همه نمونه‌های حمل خودرو
        </Link>
        <p className="text-sm text-primary-500">
          عکس‌ها بدون روتوش و مربوط به خودروهایی است که واقعاً جابه‌جا کرده‌ایم.
        </p>
      </div>
    </Section>
  )
}
