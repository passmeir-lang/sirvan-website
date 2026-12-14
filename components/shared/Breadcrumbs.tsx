import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { JsonLd } from "@/components/seo/JsonLd"
import { breadcrumbSchema } from "@/lib/schema"

type BreadcrumbsProps = {
  items: Array<{ name: string; href: string }>
}

/** مسیر راهبری + اسکیمای BreadcrumbList */
export function Breadcrumbs({ items }: BreadcrumbsProps) {
  const all = [{ name: "خانه", href: "/" }, ...items]
  return (
    <nav aria-label="مسیر راهبری" className="mx-auto max-w-page px-4 pt-6 md:px-8">
      <JsonLd data={breadcrumbSchema(all)} />
      <ol className="flex flex-wrap items-center gap-1 text-sm text-primary-500">
        {all.map((item, i) => {
          const last = i === all.length - 1
          return (
            <li key={item.href} className="flex items-center gap-1">
              {last ? (
                <span aria-current="page" className="font-bold text-primary-900">
                  {item.name}
                </span>
              ) : (
                <>
                  <Link href={item.href} className="-my-3 inline-flex min-h-6 items-center py-3 hover:text-primary-900">
                    {item.name}
                  </Link>
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
