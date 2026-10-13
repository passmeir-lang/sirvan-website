import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type TrustChipProps = {
  icon: LucideIcon
  label: string
  tone?: "dark" | "light"
}

/** نشان اعتماد کوچک — ۲۴/۷، بیمه حمل، مجوز و... */
export function TrustChip({ icon: Icon, label, tone = "dark" }: TrustChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold",
        tone === "dark" && "glass-pill bg-white/10 text-white",
        tone === "light" && "bg-primary-900/5 text-primary-900",
      )}
    >
      <Icon className="h-4 w-4 text-accent-500" aria-hidden="true" />
      {label}
    </span>
  )
}
