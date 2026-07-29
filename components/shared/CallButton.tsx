import { Phone } from "lucide-react"
import { site, telLink } from "@/config/site"
import { cn } from "@/lib/utils"

type CallButtonProps = {
  /** متن دکمه */
  label?: string
  /** نمایش شماره کنار متن */
  showNumber?: boolean
  size?: "md" | "lg"
  variant?: "solid" | "outline" | "dark"
  className?: string
}

/**
 * CTA اصلی سایت — رنگ کهربایی فقط برای همین دکمه استفاده می‌شود.
 * رویداد کلیک با data-analytics برای Cloudflare Web Analytics قابل رهگیری است.
 */
export function CallButton({
  label = "تماس فوری",
  showNumber = false,
  size = "md",
  variant = "solid",
  className,
}: CallButtonProps) {
  return (
    <a
      href={telLink()}
      data-analytics="call-click"
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/70 focus-visible:ring-offset-2 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100",
        size === "md" && "px-6 py-3 text-base",
        size === "lg" && "px-8 py-4 text-lg",
        variant === "solid" &&
          "bg-accent-500 text-primary-900 shadow-raised hover:bg-accent-600",
        variant === "outline" &&
          "border-2 border-accent-500 text-accent-500 hover:bg-accent-500 hover:text-primary-900",
        variant === "dark" && "bg-primary-900 text-white hover:bg-primary-700",
        className,
      )}
    >
      <Phone className="h-5 w-5" aria-hidden="true" />
      <span>{label}</span>
      {showNumber && (
        <span className="ltr-numbers font-black">{site.primaryPhone.display}</span>
      )}
    </a>
  )
}
