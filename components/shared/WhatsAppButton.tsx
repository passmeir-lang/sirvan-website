import { MessageCircle } from "lucide-react"
import { waLink } from "@/config/site"
import { cn } from "@/lib/utils"

type WhatsAppButtonProps = {
  label?: string
  size?: "md" | "lg"
  variant?: "solid" | "soft"
  className?: string
  /** لینک سفارشی واتساپ — مثلاً با پیام آماده از برآوردگر */
  href?: string
}

/** CTA دوم — پیام واتساپ با متن آماده */
export function WhatsAppButton({
  label = "پیام در واتساپ",
  size = "md",
  variant = "solid",
  className,
  href,
}: WhatsAppButtonProps) {
  return (
    <a
      href={href ?? waLink()}
      target="_blank"
      rel="noopener"
      data-analytics="whatsapp-click"
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success-600/60 focus-visible:ring-offset-2 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100",
        size === "md" && "px-6 py-3 text-base",
        size === "lg" && "px-8 py-4 text-lg",
        variant === "solid" && "bg-success-600 text-white hover:bg-success-700",
        variant === "soft" &&
          "bg-success-100 text-success-700 hover:bg-success-600 hover:text-white",
        className,
      )}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      <span>{label}</span>
    </a>
  )
}
