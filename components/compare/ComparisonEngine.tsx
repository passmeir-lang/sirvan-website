"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  Check,
  HandCoins,
  Info,
  Minus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react"

import { usePricingConfig } from "@/lib/use-pricing-config"
import { waLink } from "@/config/site"
import {
  compareServices,
  LEVEL_LABEL,
  SPECIAL_VEHICLE_ADVISORY,
  SPECIAL_VEHICLE_LABELS,
  VERDICT_LABEL,
  type ComparisonProfile,
  type ComparisonTrip,
  type ComparisonVehicleClass,
  type Verdict,
} from "@/lib/comparison"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"

const faNum = (n: number) => n.toLocaleString("fa-IR")

/* ────────── گزینه‌های پرسش‌ها ────────── */

const VEHICLE_OPTIONS: Array<{
  id: ComparisonVehicleClass
  label: string
  hint: string
}> = [
  { id: "car", label: "سواری", hint: "پژو، سمند، دنا، سراتو، بنز و..." },
  { id: "suv", label: "شاسی‌بلند", hint: "تیگوان، سانتافه، ایکس تریل و..." },
  { id: "pickup", label: "وانت / پیکاپ", hint: "وانت پراید، کارا، ریچ و..." },
  { id: "van", label: "ون / مینی‌بوس", hint: "ون غزال، دلیکا، هایس و..." },
  { id: "motorcycle", label: "موتورسیکلت", hint: "انواع موتور سبک و سنگین" },
]

const RUNNING_OPTIONS: Array<{ id: "yes" | "no"; label: string; hint: string }> = [
  {
    id: "yes",
    label: "روشن می‌شود و حرکت می‌کند",
    hint: "موتور و سیستم انتقال قدرت سالم است",
  },
  {
    id: "no",
    label: "روشن نمی‌شود یا قادر به حرکت نیست",
    hint: "باتری خالی، عیب فنی، خوابیده",
  },
]

const TRANSMISSION_OPTIONS: Array<{
  id: "automatic" | "manual"
  label: string
  hint: string
}> = [
  {
    id: "automatic",
    label: "اتومات",
    hint: "گیربکس اتوماتیک، CVT یا دوکلاچه",
  },
  { id: "manual", label: "دنده‌ای", hint: "گیربکس دستی معمولی" },
]

type FlagId =
  | "luxury"
  | "electric"
  | "lowClearance"
  | "accident"
  | "lockedWheels"
  | "offroad"
  | "newPurchase"

const FLAG_OPTIONS: Array<{ id: FlagId; label: string; hint: string }> = [
  {
    id: "newPurchase",
    label: "تازه خریده‌ام / هنوز تحویل نگرفته‌ام",
    hint: "خرید از نمایندگی، نمایشگاه، مزایده یا شهر دیگر",
  },
  { id: "accident", label: "تصادف کرده", hint: "آسیب‌دیده در تصادف" },
  {
    id: "lockedWheels",
    label: "چرخ قفل شده",
    hint: "چرخ نمی‌غلتد؛ ترمز دستی، گیربکس یا قفل فرمان",
  },
  {
    id: "offroad",
    label: "از جاده خارج شده",
    hint: "گودال، برف، گل یا شیب تند",
  },
  {
    id: "electric",
    label: "برقی یا هیبریدی",
    hint: "تسلا، تیگو EV، تویوتا هیبرید و...",
  },
  {
    id: "lowClearance",
    label: "کف‌پایین / اسپرت",
    hint: "ارتفاع کم از سطح زمین",
  },
  {
    id: "luxury",
    label: "لوکس / گران‌قیمت",
    hint: "وارداتی، کلکسیونی یا بدنه حساس",
  },
]

const TRIP_OPTIONS: Array<{ id: ComparisonTrip; label: string; hint: string }> = [
  {
    id: "none",
    label: "جابه‌جایی لازم ندارم",
    hint: "ترجیح می‌دهم مشکل در محل حل شود",
  },
  { id: "city", label: "درون‌شهری", hint: "داخل همین شهر" },
  {
    id: "near",
    label: "بین‌شهری نزدیک",
    hint: "تا حدود ۲۰۰ کیلومتر",
  },
  {
    id: "far",
    label: "بین‌شهری دور",
    hint: "مسیر طولانی؛ مثلاً تهران به مشهد یا شیراز",
  },
]

type StepId = "vehicle" | "running" | "transmission" | "flags" | "trip"

const STEP_LABELS: Record<StepId, string> = {
  vehicle: "خودرو",
  running: "وضعیت",
  transmission: "گیربکس",
  flags: "شرایط",
  trip: "جابه‌جایی",
}

const VERDICT_STYLE: Record<Verdict, string> = {
  recommended: "border-success-600/40 bg-success-600/15 text-success-100",
  possible: "border-accent-500/40 bg-accent-500/10 text-accent-100",
  "not-recommended": "border-danger-600/40 bg-danger-600/10 text-danger-100",
}

function OptionCard({
  selected,
  label,
  hint,
  onClick,
}: {
  selected: boolean
  label: string
  hint?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected ? "true" : "false"}
      className={`min-h-16 rounded-2xl border p-3.5 text-start transition active:scale-[0.98] ${
        selected
          ? "border-accent-500 bg-accent-500/10 shadow-raised"
          : "border-primary-600 bg-primary-800 hover:border-primary-500"
      }`}
    >
      <span
        className={`block text-sm font-black ${selected ? "text-accent-100" : "text-surface"}`}
      >
        {label}
      </span>
      {hint ? (
        <span className="mt-1 block text-xs leading-5 text-primary-500">{hint}</span>
      ) : null}
    </button>
  )
}

/**
 * موتور مقایسه تعاملی خدمات — اول چند سوال کوتاه، بعد مقایسه زنده همه
 * سرویس‌ها مخصوص شرایط همین خودرو، با دلیل فنی و بدون اغراق تبلیغاتی.
 * کاملاً سمت کلاینت — سازگار با خروجی استاتیک.
 */
export function ComparisonEngine() {
  const [stepIndex, setStepIndex] = useState(0)
  const [vehicleClass, setVehicleClass] = useState<ComparisonVehicleClass | null>(null)
  const [running, setRunning] = useState<boolean | null>(null)
  const [transmission, setTransmission] = useState<"automatic" | "manual" | null>(null)
  const [flags, setFlags] = useState<Record<FlagId, boolean>>({
    luxury: false,
    electric: false,
    lowClearance: false,
    accident: false,
    lockedWheels: false,
    offroad: false,
    newPurchase: false,
  })
  const [trip, setTrip] = useState<ComparisonTrip | null>(null)

  const moto = vehicleClass === "motorcycle"

  const steps = useMemo<StepId[]>(() => {
    const s: StepId[] = ["vehicle", "running"]
    if (!moto) s.push("transmission")
    s.push("flags", "trip")
    return s
  }, [moto])

  const step: StepId | null = steps[stepIndex] ?? null
  const showResult = stepIndex >= steps.length

  const profile = useMemo<ComparisonProfile | null>(() => {
    if (!showResult || !vehicleClass || running === null || trip === null) return null
    return {
      vehicleClass,
      running,
      transmission: moto ? "manual" : (transmission ?? "manual"),
      luxury: flags.luxury,
      electric: flags.electric,
      lowClearance: flags.lowClearance,
      accident: flags.accident,
      lockedWheels: flags.lockedWheels,
      offroad: flags.offroad,
      newPurchase: flags.newPurchase,
      trip,
    }
  }, [showResult, vehicleClass, running, transmission, moto, flags, trip])

  const config = usePricingConfig()
  const result = useMemo(
    () => (profile ? compareServices(profile, config) : null),
    [profile, config],
  )

  const whatsappHref = useMemo(() => {
    if (!result) return waLink()
    return waLink(
      `سلام، طبق مقایسه هوشمند سایت، سرویس «${result.best.title}» برای خودروی من مناسب است. لطفاً راهنمایی کنید.`,
    )
  }, [result])

  function reset() {
    setStepIndex(0)
    setVehicleClass(null)
    setRunning(null)
    setTransmission(null)
    setFlags({
      luxury: false,
      electric: false,
      lowClearance: false,
      accident: false,
      lockedWheels: false,
      offroad: false,
      newPurchase: false,
    })
    setTrip(null)
  }

  function next() {
    setStepIndex((i) => i + 1)
  }

  /* ────────── نتیجه مقایسه ────────── */
  if (showResult && result) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-black text-surface">
            نتیجه مقایسه برای شرایط شما
          </h3>
          <button
            type="button"
            onClick={reset}
            className="flex min-h-11 items-center gap-1.5 rounded-full border border-primary-600 px-4 text-xs font-bold text-primary-500 transition hover:text-surface"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            شروع دوباره
          </button>
        </div>

        {/* چرایی فنی — مهم‌ترین بخش اعتمادسازی */}
        <div className="flex items-start gap-3 rounded-3xl border border-success-600/30 bg-success-600/10 p-4">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-success-100"
            aria-hidden="true"
          />
          <p className="text-sm leading-7 text-success-100/90">{result.explanation}</p>
        </div>

        {/* حمل ویژه — جلوگیری از پیشنهاد اشتباهِ کفی معمولی */}
        <div className="rounded-3xl border border-accent-500/30 bg-accent-500/5 p-4">
          <p className="text-xs font-black text-accent-100">
            خودروی شما {SPECIAL_VEHICLE_LABELS.join("، ")} است؟
          </p>
          <ul className="mt-2 space-y-1.5 text-2xs leading-6 text-accent-100/80">
            <li>• {SPECIAL_VEHICLE_ADVISORY.needsSpecialEquipment}</li>
            <li>• {SPECIAL_VEHICLE_ADVISORY.automaticPricingUnavailable}</li>
            <li>• {SPECIAL_VEHICLE_ADVISORY.specialistConfirmationRequired}</li>
          </ul>
          <Link
            href="/estimate/"
            className="mt-3 inline-flex min-h-11 items-center rounded-2xl border border-accent-500/50 px-4 text-xs font-black text-accent-100 transition hover:bg-accent-500/15"
          >
            {SPECIAL_VEHICLE_ADVISORY.cta}
          </Link>
        </div>

        <div className="space-y-3">
          {result.services.map((s, idx) => (
            <article
              key={s.serviceId}
              className={`rounded-3xl border bg-primary-800 p-4 ${
                idx === 0 ? "border-success-600/50 shadow-raised" : "border-primary-700"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-black text-surface">{s.title}</h4>
                  {idx === 0 ? (
                    <span className="flex items-center gap-1 rounded-full bg-success-600/20 px-2.5 py-0.5 text-2xs font-bold text-success-100">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      امن‌ترین انتخاب
                    </span>
                  ) : null}
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-2xs font-bold ${VERDICT_STYLE[s.verdict]}`}
                >
                  {VERDICT_LABEL[s.verdict]}
                </span>
              </div>

              {/* امتیاز تناسب */}
              <div className="mt-3 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary-700">
                  <span
                    className={`block h-full rounded-full ${
                      s.verdict === "recommended"
                        ? "bg-success-600"
                        : s.verdict === "possible"
                          ? "bg-accent-500"
                          : "bg-danger-600"
                    }`}
                    style={{ width: `${s.score}%` }}
                    aria-hidden="true"
                  />
                </div>
                <span className="ltr-numbers text-xs font-black text-surface">
                  {faNum(s.score)}٪
                </span>
              </div>

              {/* شاخص‌ها */}
              <div className="mt-3 flex flex-wrap gap-2 text-2xs font-bold">
                <span className="rounded-full bg-primary-900/70 px-2.5 py-1 text-primary-500">
                  ایمنی برای خودروی شما:{" "}
                  <b className="text-surface">{LEVEL_LABEL[s.safety]}</b>
                </span>
                <span className="rounded-full bg-primary-900/70 px-2.5 py-1 text-primary-500">
                  ریسک آسیب: <b className="text-surface">{LEVEL_LABEL[s.damageRisk]}</b>
                </span>
                <span className="flex items-center gap-1 rounded-full bg-primary-900/70 px-2.5 py-1 text-primary-500">
                  <Timer className="h-3.5 w-3.5 text-accent-500" aria-hidden="true" />
                  {s.arrival}
                </span>
                <span className="flex items-center gap-1 rounded-full bg-primary-900/70 px-2.5 py-1 text-primary-500">
                  <HandCoins className="h-3.5 w-3.5 text-accent-500" aria-hidden="true" />
                  {s.priceLow !== null && s.priceHigh !== null ? (
                    <span className="text-surface">
                      {/*
                        صفحه مقایسه مدل دقیق خودرو را نمی‌پرسد، پس برای یدک‌کش
                        عدد ارزان‌ترین گروه نرخ‌نامه نشان داده می‌شود و با «از»
                        علامت‌گذاری می‌شود — نه قیمت قطعی.
                      */}
                      {s.priceIsStartingPoint ? "از " : ""}
                      <span className="ltr-numbers">
                        {faNum(s.priceLow)} تا {faNum(s.priceHigh)}{" "}
                        {config.general.currency}
                      </span>
                    </span>
                  ) : (
                    <span className="text-surface">استعلام تلفنی</span>
                  )}
                </span>
              </div>

              {/* دلایل فنی مخصوص شرایط کاربر */}
              {s.reasons.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  {s.reasons.map((reason, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs leading-6 text-primary-500"
                    >
                      <Info
                        className="mt-1 h-3.5 w-3.5 shrink-0 text-accent-500"
                        aria-hidden="true"
                      />
                      {reason}
                    </li>
                  ))}
                </ul>
              ) : null}

              {/* مزایا و محدودیت‌ها */}
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <ul className="space-y-1.5">
                  {s.pros.map((pro, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs leading-6 text-primary-500"
                    >
                      <Check
                        className="mt-1 h-3.5 w-3.5 shrink-0 text-success-600"
                        aria-hidden="true"
                      />
                      {pro}
                    </li>
                  ))}
                </ul>
                <ul className="space-y-1.5">
                  {s.cons.map((con, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs leading-6 text-primary-500"
                    >
                      <Minus
                        className="mt-1 h-3.5 w-3.5 shrink-0 text-danger-600"
                        aria-hidden="true"
                      />
                      {con}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-primary-700 pt-3">
                <p className="text-2xs font-medium text-primary-500">
                  مناسب برای: {s.suitableFor}
                </p>
                <Link
                  href={s.href}
                  className="text-2xs font-bold text-accent-100 underline underline-offset-4"
                >
                  درباره {s.title}
                </Link>
              </div>
            </article>
          ))}
        </div>

        <p className="flex items-start gap-2 rounded-2xl border border-primary-700 bg-primary-900/50 p-3.5 text-xs leading-6 text-primary-500">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
          این مقایسه بر اساس پاسخ‌های شما و تعرفه‌های جاری ماست. قیمت‌ها بازه برآوردی
          هستند و انتخاب نهایی سرویس و مبلغ دقیق، پیش از اعزام توسط کارشناس سیروان تأیید
          می‌شود.
        </p>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <CallButton size="lg" showNumber className="w-full sm:w-auto" />
          <WhatsAppButton
            size="lg"
            variant="soft"
            className="w-full sm:w-auto"
            href={whatsappHref}
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href="/estimate/"
            className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-500 transition hover:border-accent-500/50 hover:text-surface"
          >
            برآورد دقیق قیمت با مسیر واقعی روی نقشه
          </Link>
          <Link
            href="/services/"
            className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-500 transition hover:border-accent-500/50 hover:text-surface"
          >
            همه خدمات سیروان
          </Link>
        </div>
      </div>
    )
  }

  /* ────────── پرسش‌ها ────────── */
  return (
    <div className="space-y-4">
      {/* نشانگر مراحل */}
      <ol className="flex items-center gap-1.5" aria-label="مراحل مقایسه">
        {steps.map((s, i) => (
          <li key={s} className="flex-1">
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                i < stepIndex
                  ? "bg-success-600"
                  : i === stepIndex
                    ? "bg-accent-500"
                    : "bg-primary-700"
              }`}
              aria-hidden="true"
            />
            <span
              className={`mt-1.5 block text-center text-2xs font-bold ${
                i === stepIndex ? "text-accent-100" : "text-primary-500"
              }`}
            >
              {STEP_LABELS[s]}
            </span>
          </li>
        ))}
      </ol>

      {step === "vehicle" ? (
        <div className="animate-step-in space-y-3">
          <p className="text-sm font-bold text-surface">چه وسیله‌ای دارید؟</p>
          <div className="grid grid-cols-2 gap-2.5">
            {VEHICLE_OPTIONS.map((o) => (
              <OptionCard
                key={o.id}
                selected={vehicleClass === o.id}
                label={o.label}
                hint={o.hint}
                onClick={() => {
                  setVehicleClass(o.id)
                  next()
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {step === "running" ? (
        <div className="animate-step-in space-y-3">
          <p className="text-sm font-bold text-surface">
            {moto ? "موتور روشن می‌شود و حرکت می‌کند؟" : "خودرو روشن می‌شود؟"}
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {RUNNING_OPTIONS.map((o) => (
              <OptionCard
                key={o.id}
                selected={running === (o.id === "yes")}
                label={o.label}
                hint={o.hint}
                onClick={() => {
                  setRunning(o.id === "yes")
                  next()
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {step === "transmission" ? (
        <div className="animate-step-in space-y-3">
          <p className="text-sm font-bold text-surface">گیربکس خودرو چیست؟</p>
          <div className="grid grid-cols-2 gap-2.5">
            {TRANSMISSION_OPTIONS.map((o) => (
              <OptionCard
                key={o.id}
                selected={transmission === o.id}
                label={o.label}
                hint={o.hint}
                onClick={() => {
                  setTransmission(o.id)
                  next()
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {step === "flags" ? (
        <div className="animate-step-in space-y-3">
          <p className="text-sm font-bold text-surface">
            کدام مورد درباره خودروی شما صدق می‌کند؟{" "}
            <span className="font-medium text-primary-500">
              (چند مورد قابل انتخاب است — اگر هیچ‌کدام، فقط ادامه دهید)
            </span>
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {FLAG_OPTIONS.filter((o) =>
              moto ? o.id !== "lowClearance" && o.id !== "luxury" : true,
            ).map((o) => (
              <OptionCard
                key={o.id}
                selected={flags[o.id]}
                label={o.label}
                hint={o.hint}
                onClick={() => setFlags((f) => ({ ...f, [o.id]: !f[o.id] }))}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={next}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent-500 px-6 text-sm font-black text-primary-950 transition hover:bg-accent-600 active:scale-[0.99]"
          >
            ادامه
          </button>
        </div>
      ) : null}

      {step === "trip" ? (
        <div className="animate-step-in space-y-3">
          <p className="text-sm font-bold text-surface">
            {moto ? "موتور باید کجا برود؟" : "خودرو باید کجا برود؟"}
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {TRIP_OPTIONS.map((o) => (
              <OptionCard
                key={o.id}
                selected={trip === o.id}
                label={o.label}
                hint={o.hint}
                onClick={() => {
                  setTrip(o.id)
                  next()
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* بازگشت */}
      {stepIndex > 0 ? (
        <button
          type="button"
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          className="flex min-h-12 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-primary-500 transition hover:text-surface"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          بازگشت
        </button>
      ) : null}
    </div>
  )
}

export default ComparisonEngine
