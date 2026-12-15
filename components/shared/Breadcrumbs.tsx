import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { JsonLd } from "@/components/seo/JsonLd"
import { breadcrumbSchema } from "@/lib/schema"
import { cn } from "@/lib/utils"

type BreadcrumbsProps = {
  items: Array<{ name: string; href: string }>
  /** تُن رنگی — light روی زمینه روشن (پیش‌فرض)، dark روی زمینه تیره */
  tone?: "light" | "dark"
  className?: string
}

const TONE_CLASSES = {
  light: {
    list: "text-primary-500",
    link: "hover:text-primary-900",
    chevron: "",
    current: "font-bold text-primary-900",
  },
  dark: {
    list: "text-white/60",
    link: "hover:text-white",
    chevron: "text-white/40",
    current: "font-bold text-white",
  },
} as const satisfies Record<
  NonNullable<BreadcrumbsProps["tone"]>,
  { list: string; link: string; chevron: string; current: string }
>

/** مسیر راهبری + اسکیمای BreadcrumbList */
export function Breadcrumbs({ items, tone = "light", className }: BreadcrumbsProps) {
  const t = TONE_CLASSES[tone]
  const all = [{ name: "خانه", href: "/" }, ...items]
  return (
    <nav aria-label="مسیر راهبری" className={cn("mx-auto max-w-page px-4 pt-6 md:px-8", className)}>
      <JsonLd data={breadcrumbSchema(all)} />
      <ol className={cn("flex flex-wrap items-center gap-1 text-sm", t.list)}>
        {all.map((item, i) => {
          const last = i === all.length - 1
          return (
            <li key={item.href} className="flex items-center gap-1">
              {last ? (
                <span aria-current="page" className={t.current}>
                  {item.name}
                </span>
              ) : (
                <>
                  <Link href={item.href} className={cn("-my-3 inline-flex min-h-6 items-center py-3", t.link)}>
                    {item.name}
                  </Link>
                  <ChevronLeft className={cn("h-4 w-4", t.chevron)} aria-hidden="true" />
                </>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
