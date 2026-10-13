import { cn } from "@/lib/utils"

type SectionProps = {
  id?: string
  title?: string
  lead?: string
  tone?: "white" | "soft" | "dark"
  children: React.ReactNode
  className?: string
}

/** بخش استاندارد صفحه — ریتم عمودی یکنواخت و عنوان‌گذاری معنایی */
export function Section({
  id,
  title,
  lead,
  tone = "white",
  children,
  className,
}: SectionProps) {
  return (
    <section
      id={id}
      className={cn(
        "py-16 md:py-24",
        tone === "soft" && "glass-section bg-surface",
        tone === "dark" && "bg-primary-900 text-white",
        className,
      )}
    >
      <div className="mx-auto max-w-page px-4 md:px-8">
        {title && <h2 className="text-2xl md:text-4xl">{title}</h2>}
        {lead && (
          <p
            className={cn(
              "mt-4 max-w-content text-base md:text-lg",
              tone === "dark" ? "text-white/70" : "text-primary-500",
            )}
          >
            {lead}
          </p>
        )}
        <div className={cn((title || lead) && "mt-10")}>{children}</div>
      </div>
    </section>
  )
}
