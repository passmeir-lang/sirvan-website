import Link from "next/link"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { CallButton } from "@/components/shared/CallButton"
import { ExpertBadge } from "./badges"
import { EXPERT_SERVICE_PATH } from "@/content/expert"

/**
 * بنر تبلیغی سرویس همراه با کارشناس.
 * در صفحه‌ی اصلی، صفحات مسیر و انتهای مقاله‌ها استفاده می‌شود.
 */
export function ExpertCtaBanner({
  title = "خودرو را قبل از تحویل کارشناسی کنید",
  subtitle = "کارشناس خودرو و کفی خودروبر را با هم اعزام می‌کنیم: اول گزارش عکس‌دار، بعد حمل — با تأیید شما.",
}: {
  title?: string
  subtitle?: string
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-primary-900/10 bg-primary-900 p-6 text-white shadow-raised md:p-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-content">
          <ExpertBadge />
          <h2 className="mt-4 text-2xl font-black md:text-3xl">{title}</h2>
          <p className="mt-3 text-sm leading-7 text-primary-300">{subtitle}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
          <Link
            href={EXPERT_SERVICE_PATH}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent-500 px-6 font-black text-primary-900 transition hover:bg-accent-600"
          >
            معرفی سرویس
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/estimate/"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 px-6 font-bold text-white transition hover:bg-white/10"
          >
            برآورد قیمت
          </Link>
        </div>
      </div>
    </div>
  )
}

/**
 * بلوک فروش مکمل — نسخه‌ی کم‌حجم برای داخل متن مقاله و کنار فرم برآورد.
 */
export function ExpertCrossSell({
  note = "اگر خودرو را هنوز تحویل نگرفته‌اید، می‌توانید کارشناس را همراه کفی بفرستید.",
}: {
  note?: string
}) {
  return (
    <aside className="my-8 flex flex-col gap-4 rounded-2xl border border-accent-500/30 bg-accent-100/40 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <ShieldCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-accent-700"
          aria-hidden="true"
        />
        <div>
          <p className="font-black">سرویس همراه با کارشناس</p>
          <p className="mt-1 text-sm text-primary-500">{note}</p>
        </div>
      </div>
      <Link
        href={EXPERT_SERVICE_PATH}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-900 px-5 text-sm font-black text-white transition hover:bg-primary-800"
      >
        بیشتر درباره حمل همراه با کارشناس
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      </Link>
    </aside>
  )
}

/**
 * کارت سرویس مرتبط — برای شبکه‌ی خدمات و بخش «خدمات مرتبط».
 */
export function ExpertServiceCard() {
  return (
    <Link
      href={EXPERT_SERVICE_PATH}
      className="group flex h-full flex-col rounded-2xl border border-accent-500/40 bg-white p-6 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-black">حمل خودرو همراه با کارشناس</h3>
      <p className="mt-2 grow text-sm leading-7 text-primary-500">
        کارشناس خودرو و کفی با هم به محل خرید می‌آیند؛ گزارش عکس‌دار می‌گیرید و بعد تصمیم
        می‌گیرید.
      </p>
      <span className="mt-4 inline-flex items-center gap-2 text-sm font-black text-accent-700">
        مطالعه‌ی سرویس
        <ArrowLeft
          className="h-4 w-4 transition group-hover:-translate-x-1 motion-reduce:transform-none"
          aria-hidden="true"
        />
      </span>
    </Link>
  )
}

/**
 * نوار ثابت پایین صفحه در موبایل.
 * فقط CSS — بدون جاوااسکریپت، تا با خروجی استاتیک سازگار باشد.
 */
export function ExpertStickyCta() {
  return (
    <div className="pointer-events-none sticky bottom-0 z-30 mt-10 px-4 pb-4 md:hidden print:hidden">
      <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-primary-900/10 bg-white/95 p-2.5 shadow-overlay backdrop-blur">
        <Link
          href="/estimate/"
          className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-primary-900 px-3 text-sm font-black text-white"
        >
          برآورد قیمت
        </Link>
        <CallButton size="md" className="flex-1" />
      </div>
    </div>
  )
}
