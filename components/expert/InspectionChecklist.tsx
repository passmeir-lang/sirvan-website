import {
  checklistFor,
  checklistGroups,
  type ChecklistGroup,
} from "@/content/expert/checklist"

/**
 * چک‌لیست کارشناسی.
 * از <details> بومی استفاده می‌کند تا بدون جاوااسکریپت کار کند و با خروجی
 * استاتیک سازگار باشد. برای دسترسی‌پذیری، گروه اول باز است.
 */
export function InspectionChecklist({
  kind,
  groups,
  defaultOpenFirst = true,
}: {
  kind?: "zero-km" | "used" | "imported" | "luxury"
  groups?: ChecklistGroup[]
  defaultOpenFirst?: boolean
}) {
  const data = groups ?? (kind ? checklistFor(kind) : checklistGroups)
  const total = data.reduce((sum, group) => sum + group.items.length, 0)

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        <span className="font-bold text-primary-950 ltr-numbers">{total}</span>{" "}
        بند در{" "}
        <span className="font-bold text-primary-950 ltr-numbers">
          {data.length}
        </span>{" "}
        گروه — هر بند با دلیل اهمیتش.
      </p>

      {data.map((group, groupIndex) => (
        <details
          key={group.id}
          open={defaultOpenFirst && groupIndex === 0}
          className="group rounded-xl border border-slate-200 bg-surface shadow-ambient"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl p-4 hover:bg-slate-100/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500">
            <span className="min-w-0">
              <span className="block font-display text-sm font-bold text-primary-950">
                {group.title}
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">
                {group.summary}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-2xs font-semibold text-slate-600 ltr-numbers">
                {group.items.length}
              </span>
              <span
                aria-hidden
                className="text-slate-400 transition-transform group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </summary>

          <ul className="space-y-3 border-t border-slate-100 p-4 pt-3">
            {group.items.map((item) => (
              <li key={item.title} className="flex gap-2">
                <span
                  aria-hidden
                  className="mt-1 h-4 w-4 shrink-0 rounded-full border-2 border-success-600"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-primary-950">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-6 text-slate-600">
                    {item.why}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  )
}

/** نسخه‌ی خلاصه — فقط عنوان گروه‌ها برای استفاده در مقاله و لندینگ */
export function ChecklistSummary({
  kind,
}: {
  kind?: "zero-km" | "used" | "imported" | "luxury"
}) {
  const data = kind ? checklistFor(kind) : checklistGroups
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {data.map((group) => (
        <li
          key={group.id}
          className="flex items-center justify-between gap-2 rounded-lg bg-slate-100/70 px-3 py-2"
        >
          <span className="text-sm font-semibold text-primary-950">
            {group.title}
          </span>
          <span className="shrink-0 text-2xs font-bold text-slate-500 ltr-numbers">
            {group.items.length}
          </span>
        </li>
      ))}
    </ul>
  )
}
