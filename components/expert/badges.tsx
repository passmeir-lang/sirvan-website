/**
 * نشان‌های بصری سرویس «همراه با کارشناس».
 * همه سروری هستند (بدون use client) تا در خروجی استاتیک وزنی اضافه نکنند.
 */

type BadgeSize = "sm" | "md"

const sizeClass: Record<BadgeSize, string> = {
  sm: "gap-1 px-2 py-0.5 text-2xs",
  md: "gap-1.5 px-3 py-1 text-xs",
}

/** نشان «همراه با کارشناس» — روی کارت سرویس، مقاله و نتیجه‌ی برآورد */
export function ExpertBadge({ size = "md" }: { size?: BadgeSize }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-accent-100 font-semibold text-accent-700 ${sizeClass[size]}`}
    >
      <span aria-hidden>✓</span>
      همراه با کارشناس
    </span>
  )
}

/** نشان سرویس ویژه — برای جدا کردن این سرویس از سرویس‌های عادی */
export function PremiumServiceBadge({ size = "md" }: { size?: BadgeSize }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-primary-900 font-semibold text-white ${sizeClass[size]}`}
    >
      <span aria-hidden>★</span>
      سرویس ویژه
    </span>
  )
}

/** نشان تعداد بندهای بازرسی */
export function CheckpointBadge({
  count,
  size = "md",
}: {
  count: number
  size?: BadgeSize
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-sky-100 font-semibold text-sky-700 ${sizeClass[size]}`}
    >
      <span className="ltr-numbers">{count}</span>
      بند بازرسی
    </span>
  )
}

/** نشان وضعیت یک بند گزارش */
export function FindingBadge({ status }: { status: "ok" | "warn" | "bad" }) {
  const map = {
    ok: { text: "سالم", cls: "bg-success-100 text-success-700" },
    warn: { text: "نیاز به توجه", cls: "bg-accent-100 text-accent-700" },
    bad: { text: "ایراد جدی", cls: "bg-danger-100 text-danger-600" },
  } as const
  const item = map[status]
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-2xs font-semibold ${item.cls}`}
    >
      {item.text}
    </span>
  )
}
