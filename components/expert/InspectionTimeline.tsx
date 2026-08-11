import { timelineSteps, type TimelineStep } from "@/content/expert/journey"

const trackStyle: Record<TimelineStep["track"], { label: string; cls: string }> =
  {
    inspection: { label: "کارشناسی", cls: "bg-accent-100 text-accent-600" },
    transport: { label: "حمل", cls: "bg-sky-100 text-sky-700" },
    both: { label: "هر دو", cls: "bg-slate-100 text-slate-600" },
  }

/**
 * خط زمانی سرویس — مشتری باید در یک نگاه بفهمد کدام مرحله
 * مربوط به کارشناسی است و کدام مربوط به حمل.
 */
export function InspectionTimeline({
  steps = timelineSteps,
  showTrackLabels = true,
}: {
  steps?: TimelineStep[]
  showTrackLabels?: boolean
}) {
  return (
    <ol className="relative space-y-4 border-slate-200 pe-0 ps-0">
      {steps.map((step, index) => {
        const track = trackStyle[step.track]
        const isLast = index === steps.length - 1
        return (
          <li key={step.id} className="relative flex gap-4">
            {/* ستون شماره و خط اتصال */}
            <div className="flex shrink-0 flex-col items-center">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-900 text-sm font-bold text-white ltr-numbers">
                {index + 1}
              </span>
              {!isLast ? (
                <span
                  aria-hidden
                  className="mt-1 w-px flex-1 bg-slate-200"
                />
              ) : null}
            </div>

            <div className="flex-1 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold text-primary-950">
                  {step.title}
                </h3>
                {showTrackLabels ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-2xs font-semibold ${track.cls}`}
                  >
                    {track.label}
                  </span>
                ) : null}
                <span className="text-2xs text-slate-500">{step.duration}</span>
              </div>
              <p className="mt-1 text-sm leading-7 text-slate-600">
                {step.description}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** نسخه‌ی فشرده برای صفحه‌ی اصلی و لندینگ‌ها */
export function InspectionTimelineCompact() {
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {timelineSteps
        .filter((s) => ["request", "inspect", "report", "handover"].includes(s.id))
        .map((step, index) => (
          <li
            key={step.id}
            className="rounded-xl border border-slate-200 bg-surface p-4 shadow-ambient"
          >
            <span className="text-2xs font-bold text-accent-600 ltr-numbers">
              {index + 1}
            </span>
            <h3 className="mt-1 font-display text-sm font-bold text-primary-950">
              {step.title}
            </h3>
            <p className="mt-1 text-xs leading-6 text-slate-600">
              {step.description}
            </p>
          </li>
        ))}
    </ol>
  )
}
