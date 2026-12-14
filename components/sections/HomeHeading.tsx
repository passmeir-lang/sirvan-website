import { cn } from "@/lib/utils"

/** Dark homepage section heading: white title + short amber underline + optional muted lead. */
export function HomeHeading({
  id,
  title,
  lead,
  align = "start",
  className,
}: {
  id?: string
  title: string
  lead?: string
  align?: "start" | "center"
  className?: string
}) {
  const center = align === "center"
  return (
    <div className={cn("home-heading", center && "text-center", className)}>
      <h2 id={id} className="text-2xl font-black text-white md:text-3xl">
        {title}
      </h2>
      <span
        aria-hidden="true"
        className={cn("mt-3 block h-1 w-12 rounded-full bg-accent-500", center && "mx-auto")}
      />
      {lead && (
        <p
          className={cn(
            "mt-4 max-w-content text-sm leading-7 text-[#A1A1AA] md:text-base md:leading-8",
            center && "mx-auto",
          )}
        >
          {lead}
        </p>
      )}
    </div>
  )
}
