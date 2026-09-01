import Link from "next/link"
import { ArrowLeft, Camera, ClipboardCheck, ShieldCheck, Truck } from "lucide-react"
import { Section } from "@/components/shared/Section"
import { PremiumServiceBadge } from "@/components/expert/badges"
import {
  EXPERT_SERVICE_PATH,
  checklistItemCount,
  expertBenefits,
  expertLandings,
  landingHref,
} from "@/content/expert"
import { toFaDigits } from "@/pricing/format"

/**
 * بخش «همراه با کارشناس» در صفحه‌ی اصلی.
 *
 * ساختار عمداً پلکانی است تا کاربر گیج نشود:
 * نوار نشان‌ها ← سه قدم کار ← مزایا ← این سرویس مناسب کیست ← دعوت به اقدام.
 * همه‌ی کارت‌ها یک زبان بصری دارند (قاب یکسان، ارتفاع یکسان، فاصله‌ی یکسان).
 */

const HIGHLIGHTS = [
  { icon: ClipboardCheck, text: `تا ${toFaDigits(checklistItemCount)} نقطه بازرسی` },
  { icon: Camera, text: "گزارش مکتوب و عکس‌دار" },
  { icon: Truck, text: "حمل کامل روی کفی" },
]

const STEPS = [
  {
    title: "کارشناسی در محل",
    text: "کارشناس پیش از هر جابه‌جایی خودرو را بررسی و با عکس مستند می‌کند.",
  },
  {
    title: "گزارش و تأیید شما",
    text: "گزارش را همان لحظه می‌بینید؛ تا تأیید نکنید خودرو بارگیری نمی‌شود.",
  },
  {
    title: "حمل روی کفی",
    text: "خودرو با مهار استاندارد و بیمه‌ی حمل به مقصد می‌رسد.",
  },
]

function SubHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h3 className="text-lg font-black md:text-xl">{title}</h3>
      <span className="text-sm text-primary-400">{hint}</span>
    </div>
  )
}

export function ExpertHomeSection() {
  return (
    <Section
      title="همراه با کارشناس — خودرو را پیش از امضای تحویل بشناسید"
      lead="کفی و کارشناس خودرو با هم به محل تحویل می‌آیند: خودرو در محل بررسی و با عکس مستند می‌شود، گزارش را می‌بینید و پس از تأیید شما بارگیری انجام می‌شود."
    >
      {/* نوار نشان‌ها */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-primary-900/10 bg-white px-4 py-3">
        <PremiumServiceBadge />
        {HIGHLIGHTS.map(({ icon: Icon, text }) => (
          <span
            key={text}
            className="inline-flex items-center gap-1.5 text-sm text-primary-500"
          >
            <Icon className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
            {text}
          </span>
        ))}
      </div>

      {/* سه قدم کار */}
      <ol className="mt-6 grid gap-4 sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="flex h-full flex-col gap-2 rounded-2xl border border-primary-900/10 bg-white p-5"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-100 text-sm font-black text-accent-600">
              {toFaDigits(index + 1)}
            </span>
            <span className="font-black">{step.title}</span>
            <span className="text-sm leading-7 text-primary-500">{step.text}</span>
          </li>
        ))}
      </ol>

      {/* مزایا */}
      <div className="mt-12">
        <SubHeading title="چرا این سرویس؟" hint="شش دلیلی که مشتری‌ها بیشتر می‌گویند" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {expertBenefits.map((benefit) => (
            <li
              key={benefit.title}
              className="flex h-full flex-col gap-2 rounded-2xl border border-primary-900/10 bg-white p-5"
            >
              <span className="flex items-start gap-2 font-black leading-7">
                <ShieldCheck
                  className="mt-1 h-4 w-4 shrink-0 text-accent-600"
                  aria-hidden="true"
                />
                {benefit.title}
              </span>
              <span className="text-sm leading-7 text-primary-500">
                {benefit.description}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* مناسب کدام خرید */}
      <div className="mt-12">
        <SubHeading
          title="مناسب کدام خرید است؟"
          hint="حالتی را انتخاب کنید که به وضعیت شما نزدیک‌تر است"
        />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {expertLandings.slice(0, 4).map((landing) => (
            <li key={landing.slug}>
              <Link
                href={landingHref(landing.slug)}
                className="flex h-full flex-col gap-2 rounded-2xl border border-primary-900/10 bg-surface p-5 transition duration-300 hover:-translate-y-0.5 hover:border-accent-600/40 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="font-bold leading-7">{landing.title}</span>
                <span className="text-sm leading-7 text-primary-500">
                  {landing.audience}
                </span>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-bold text-accent-600">
                  جزئیات این حالت
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* دعوت به اقدام */}
      <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-primary-900/10 bg-white p-5 md:flex-row md:items-center md:justify-between">
        <p className="max-w-content text-sm leading-7 text-primary-500">
          می‌خواهید ببینید برای خودروی شما چقدر می‌شود؟ برآورد آنلاین، هزینه‌ی حمل و
          کارشناسی را جدا از هم نشان می‌دهد.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/estimate/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary-900 px-6 py-2.5 font-black text-white transition-colors hover:bg-primary-800"
          >
            برآورد حمل + کارشناسی
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href={EXPERT_SERVICE_PATH}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary-900/20 px-6 py-2.5 font-bold transition-colors hover:border-accent-600 hover:text-accent-600"
          >
            معرفی کامل سرویس
          </Link>
          <Link
            href="/compare/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary-900/20 px-6 py-2.5 font-bold transition-colors hover:border-accent-600 hover:text-accent-600"
          >
            مقایسه با سایر سرویس‌ها
          </Link>
        </div>
      </div>
    </Section>
  )
}
