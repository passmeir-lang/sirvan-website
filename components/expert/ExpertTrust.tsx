import {
  expertProfiles,
  trustElements,
  type ExpertProfile,
} from "@/content/expert/journey"
import { sampleReportFindings } from "@/content/expert/seo"
import { FindingBadge } from "./badges"

/** کارت کارشناس — نقش‌محور است، نه اسم‌محور */
export function ExpertProfileCard({ profile }: { profile: ExpertProfile }) {
  return (
    <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-surface p-4 shadow-ambient">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-900 font-display text-lg font-bold text-white"
        >
          {profile.initials}
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-primary-950">
            {profile.name}
          </h3>
          <p className="text-xs text-slate-500">{profile.role}</p>
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-600">
        <span className="font-bold text-primary-950 ltr-numbers">
          {profile.years}
        </span>{" "}
        سال سابقه‌ی کاری
      </p>

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {profile.specialties.map((item) => (
          <li
            key={item}
            className="rounded-full bg-slate-100 px-2 py-0.5 text-2xs text-slate-600"
          >
            {item}
          </li>
        ))}
      </ul>

      <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3">
        {profile.credentials.map((item) => (
          <li key={item} className="flex gap-1.5 text-xs text-slate-600">
            <span aria-hidden className="text-success-600">
              ✓
            </span>
            {item}
          </li>
        ))}
      </ul>
    </article>
  )
}

/** شبکه‌ی کارشناسان */
export function ExpertTeamGrid() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {expertProfiles.map((profile) => (
        <ExpertProfileCard key={profile.id} profile={profile} />
      ))}
    </div>
  )
}

/** عناصر اعتمادسازی */
export function ExpertTrustGrid({ limit }: { limit?: number }) {
  const items = typeof limit === "number" ? trustElements.slice(0, limit) : trustElements
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.id}
          className="rounded-xl border border-slate-200 bg-surface p-4 shadow-ambient"
        >
          <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-primary-950">
            <span aria-hidden className="text-success-600">
              ✓
            </span>
            {item.title}
          </h3>
          <p className="mt-1.5 text-xs leading-6 text-slate-600">
            {item.description}
          </p>
        </div>
      ))}
    </div>
  )
}

/**
 * پیش‌نمایش گزارش کارشناسی.
 * عمداً یک نمونه‌ی واقعی با ایراد نشان می‌دهیم؛ گزارشی که همه‌چیز را
 * سالم اعلام کند، باورپذیر نیست.
 */
export function InspectionReportPreview() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-raised">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-100/60 px-4 py-3">
        <div>
          <p className="font-display text-sm font-bold text-primary-950">
            نمونه‌ی گزارش کارشناسی
          </p>
          <p className="text-2xs text-slate-500">
            هر گزارش شماره‌ی رهگیری، تاریخ و عکس دارد
          </p>
        </div>
        <span className="rounded-full bg-primary-900 px-2.5 py-1 text-2xs font-semibold text-white">
          نمونه
        </span>
      </div>

      <ul className="divide-y divide-slate-100">
        {sampleReportFindings.map((finding) => (
          <li
            key={finding.section}
            className="flex items-start justify-between gap-3 px-4 py-2.5"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-primary-950">
                {finding.section}
              </span>
              <span className="mt-0.5 block text-xs text-slate-600">
                {finding.note}
              </span>
            </span>
            <FindingBadge status={finding.status} />
          </li>
        ))}
      </ul>

      <p className="border-t border-slate-100 bg-slate-100/40 px-4 py-3 text-2xs leading-6 text-slate-500">
        این یک نمونه‌ی ساختاری است. گزارش واقعی شما همراه با عکس هر ایراد
        و امضای کارشناس صادر می‌شود.
      </p>
    </div>
  )
}
