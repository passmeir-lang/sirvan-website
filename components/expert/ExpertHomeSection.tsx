import Link from "next/link"
import {
  ArrowLeft,
  Bell,
  Camera,
  ClipboardCheck,
  Coins,
  Gauge,
  MapPin,
  Repeat,
  ShieldCheck,
  Truck,
  type LucideIcon,
} from "lucide-react"
import { Section } from "@/components/shared/Section"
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
 * چهار لایه‌ی رنگی متفاوت تا چشم کاربر مسیر را دنبال کند و همه‌ی پنجره‌ها یکسان نباشند:
 * ۱) بلوک تیره: نشان‌ها + سه قدم کار
 * ۲) کارت‌های سفید: مزایا (هر کدام آیکون مخصوص خود)
 * ۳) کارت‌های خاکستری: حالت‌های کاربرد
 * ۴) نوار کهربایی: دعوت به اقدام (تنها نقطه‌ی پررنگ بخش)
 */

const HIGHLIGHTS: Array<{ icon: LucideIcon; text: string }> = [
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
    text: "خودرو با مهار استاندارد به مقصد می‌رسد؛ در مسیر بین‌شهری با بارنامه و بیمه‌نامه حمل.",
  },
]

/** آیکون هر مزیت — به ترتیب expertBenefits */
const BENEFIT_ICONS: LucideIcon[] = [Bell, Repeat, MapPin, Coins, Gauge, ShieldCheck]

function SubHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h3 className="text-lg font-black md:text-xl">{title}</h3>
      <span className="text-sm text-primary-500">{hint}</span>
    </div>
  )
}

export function ExpertHomeSection() {
  return (
    <Section
      title="همراه با کارشناس — خودرو را پیش از امضای تحویل بشناسید"
      lead="کفی و کارشناس خودرو با هم به محل تحویل می‌آیند: خودرو در محل بررسی و با عکس مستند می‌شود، گزارش را می‌بینید و پس از تأیید شما بارگیری انجام می‌شود."
    >
      {/* ۱) بلوک تیره — نشان‌ها و سه قدم کار */}
      <div className="overflow-hidden rounded-3xl bg-primary-900 p-6 text-white shadow-raised md:p-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-accent-500 px-3 py-1 text-xs font-black text-primary-900">
            <span aria-hidden>★</span>
            سرویس ویژه
          </span>
          {HIGHLIGHTS.map(({ icon: Icon, text }) => (
            <span
              key={text}
              className="inline-flex items-center gap-1.5 text-sm text-white/70"
            >
              <Icon className="h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
              {text}
            </span>
          ))}
        </div>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="flex h-full flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-5"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent-500 text-sm font-black text-primary-900">
                {toFaDigits(index + 1)}
              </span>
              <span className="font-black">{step.title}</span>
              <span className="text-sm leading-7 text-white/70">{step.text}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* ۲) کارت‌های سفید — مزایا */}
      <div className="mt-12">
        <SubHeading title="چرا این سرویس؟" hint="شش دلیلی که مشتری‌ها بیشتر می‌گویند" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {expertBenefits.map((benefit, index) => {
            const Icon = BENEFIT_ICONS[index % BENEFIT_ICONS.length]
            return (
              <li
                key={benefit.title}
                className="flex h-full flex-col gap-3 rounded-2xl bg-white p-5 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-black leading-7">{benefit.title}</span>
                <span className="text-sm leading-7 text-primary-500">
                  {benefit.description}
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      {/* ۳) کارت‌های خاکستری — حالت‌های کاربرد */}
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
                className="group flex h-full flex-col gap-2 rounded-2xl border border-primary-900/10 bg-surface p-5 transition duration-300 hover:-translate-y-0.5 hover:border-accent-500/50 hover:bg-white hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="font-bold leading-7">{landing.title}</span>
                <span className="text-sm leading-7 text-primary-500">
                  {landing.audience}
                </span>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-black text-accent-700">
                  جزئیات این حالت
                  <ArrowLeft
                    className="h-4 w-4 transition-transform group-hover:-translate-x-1 motion-reduce:transform-none"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* ۴) نوار کهربایی — دعوت به اقدام */}
      <div className="mt-12 grid gap-6 rounded-3xl bg-accent-500 p-6 text-primary-900 shadow-raised md:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
        <div>
          <p className="text-lg font-black md:text-xl">
            حمل + کارشناسی خودروی شما چقدر می‌شود؟
          </p>
          <p className="mt-2 text-sm leading-7 text-primary-900/75">
            در برآورد آنلاین، هزینه‌ی حمل و هزینه‌ی کارشناسی جدا از هم نشان داده می‌شود.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3 lg:flex lg:shrink-0 lg:items-center">
          <Link
            href="/estimate/"
            className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary-900 px-6 text-sm font-black text-white transition hover:bg-primary-800"
          >
            برآورد آنلاین قیمت
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href={EXPERT_SERVICE_PATH}
            className="inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-xl border border-primary-900/25 bg-white/60 px-6 text-sm font-bold transition hover:bg-white"
          >
            معرفی کامل سرویس
          </Link>
          <Link
            href="/compare/"
            className="inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-xl border border-primary-900/25 bg-white/60 px-6 text-sm font-bold transition hover:bg-white"
          >
            مقایسه سرویس‌ها
          </Link>
        </div>
      </div>
    </Section>
  )
}
