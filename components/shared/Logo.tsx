import { cn } from "@/lib/utils"

/**
 * لوگوی برداری خودروبر سیروان — بازطراحی تمیز لوگوی کارت ویزیت
 * (کامیون کفی + سواری) به‌صورت SVG درون‌خطی — بدون درخواست شبکه اضافه.
 * روی زمینه تیره استفاده شود.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 48"
      role="img"
      aria-label="خودروبر سیروان"
      className={cn("select-none", className)}
    >
      {/* کامیون کفی + خودرو — لاین‌آرت سفید مطابق کارت */}
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-white"
      >
        {/* کابین کامیون */}
        <path d="M6 34v-9c0-1.5 1-2.5 2.5-2.5H15l4-6h8v17.5" />
        <path d="M15 22.5V34" />
        {/* سطح کفی */}
        <path d="M27 31.5 62 26.5" />
        <path d="M27 34h37" />
        {/* خودروی سواری روی کفی */}
        <path d="M38 29.5c2-3.5 5-5.5 9-5.5 3 0 5.5 1 7.5 3l4 2" />
      </g>
      {/* چرخ‌ها */}
      <g fill="none" stroke="currentColor" strokeWidth="2" className="text-white">
        <circle cx="14" cy="38" r="3.5" />
        <circle cx="32" cy="38" r="3.5" />
        <circle cx="52" cy="38" r="3.5" />
      </g>
      {/* وردمارک */}
      <text
        x="214"
        y="26"
        textAnchor="end"
        fontFamily="Estedad, Vazirmatn, Tahoma, sans-serif"
        fontWeight="900"
        fontSize="19"
        fill="#F5A623"
      >
        سیروان
      </text>
      <text
        x="214"
        y="43"
        textAnchor="end"
        fontFamily="Vazirmatn, Tahoma, sans-serif"
        fontWeight="500"
        fontSize="13"
        fill="currentColor"
        className="text-white"
      >
        خودروبر
      </text>
    </svg>
  )
}
