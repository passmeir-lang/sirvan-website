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
  /** نشانگر شمارشگر دروندامنه؛ باید با call شروع شود */
  analytics?: string
}

/**
 * CTA اصلی سایت — رنگ کهربایی فقط برای همین دکمه استفاده می‌شود.
 * کلیک از طریق SourceTracker در شمارشگر درون‌دامنه ثبت می‌شود؛ نه تماس برقرارشده.
 */
export function CallButton({
  label = "تماس فوری",
  showNumber = false,
  size = "md",
  variant = "solid",
  className,
  analytics = "call-click",
}: CallButtonProps) {
  return (
    <a
      href={telLink()}
      data-analytics={analytics}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-bold transition-colors",
        showNumber && "call-with-number",
        size === "md" && "px-6 py-3 text-base",
        size === "lg" && "px-8 py-4 text-lg",
        variant === "solid" && "bg-accent-500 text-primary-900 hover:bg-accent-600",
        variant === "outline" &&
          "border-2 border-accent-500 text-accent-500 hover:bg-accent-500 hover:text-primary-900",
        variant === "dark" && "bg-primary-900 text-white hover:bg-primary-700",
        className,
      )}
    >
      <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="call-label whitespace-nowrap">{label}</span>
      {showNumber && (
        <span className="call-number ltr-numbers whitespace-nowrap font-black">{site.primaryPhone.display}</span>
      )}
    </a>
  )
}
