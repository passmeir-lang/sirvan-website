import { cn } from "@/lib/utils"

/**
 * Homepage section heading.
 *  - tone="dark" (top showcase band): white title + short amber underline + muted lead.
 *  - tone="light" (everything below the services banner): the pre-redesign Section heading
 *    look — primary-900 title, primary-500 lead, no underline.
 */
export function HomeHeading({
  id,
  title,
  lead,
  align = "start",
  tone = "dark",
  className,
}: {
  id?: string
  title: string
  lead?: string
  align?: "start" | "center"
  tone?: "dark" | "light"
  className?: string
}) {
  const center = align === "center"
  const light = tone === "light"
  return (
    <div className={cn("home-heading", center && "text-center", className)}>
      <h2
        id={id}
        className={cn("text-2xl font-black", light ? "text-primary-900 md:text-4xl" : "text-white md:text-3xl")}
      >
        {title}
      </h2>
      {!light && (
        <span
          aria-hidden="true"
          className={cn("mt-3 block h-1 w-12 rounded-full bg-accent-500", center && "mx-auto")}
        />
      )}
      {lead && (
        <p
          className={cn(
            "mt-4 max-w-content",
            light
              ? "text-base leading-8 text-primary-500 md:text-lg"
              : "text-sm leading-7 text-[#A1A1AA] md:text-base md:leading-8",
            center && "mx-auto",
          )}
        >
          {lead}
        </p>
      )}
    </div>
  )
}
