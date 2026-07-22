"use client"

import { useMemo, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CarFront,
  Clock4,
  MapPin,
  MessageCircle,
  PhoneCall,
  Route,
  ShieldCheck,
  Truck,
} from "lucide-react"
import {
  calculateEstimate,
  pricingConfig,
  type ConditionId,
  type TimingId,
  type VehicleTypeId,
} from "@/config/pricing"
import { formatDurationFa, geoCities, getGeoCity, roadDistanceKm } from "@/lib/geo"
import { site, telLink } from "@/config/site"
import IranMap from "@/components/map/IranMap"

const faNum = (n: number) => n.toLocaleString("fa-IR")

const VEHICLE_OPTIONS: Array<{
  id: VehicleTypeId
  label: string
  hint: string
}> = [
  { id: "sedan", label: "سواری", hint: "پژو، سمند، دنا، سراتو و..." },
  { id: "suv", label: "شاسی‌بلند", hint: "تیگوان، سانتافه، ایکس تریل و..." },
  { id: "pickup", label: "وانت / پیکاپ", hint: "وانت پراید، کارا، ریچ و..." },
  { id: "van", label: "ون / مینی‌بوس", hint: "ون غزال، دلیکا، هایس و..." },
  { id: "lux", label: "لوکس / وارداتی", hint: "بنز، بی‌ام‌و، لکسوس و..." },
  {
    id: "sport",
    label: "اسپرت / کف‌پایین",
    hint: "ماستانگ، کمارو، خودروهای تیونینگ‌شده",
  },
  { id: "classic", label: "کلاسیک / کلکسیونی", hint: "شورولت، جگوار کلاسیک و..." },
  { id: "electric", label: "برقی / هیبریدی", hint: "تسلا، پریوس، راو فور هیبرید و..." },
]

const CONDITION_OPTIONS: Array<{
  id: ConditionId
  label: string
  hint: string
}> = [
  { id: "running", label: "سالم و روشن", hint: "خودرو روشن می‌شود و حرکت می‌کند" },
  { id: "not-running", label: "روشن نمی‌شود", hint: "باتری خالی، موتور معیوب، خوابیده" },
  { id: "accident", label: "تصادفی", hint: "آسیب‌دیده در تصادف" },
  { id: "low-clearance", label: "کف‌پایین", hint: "ارتفاع کم از سطح زمین" },
]

const TIMING_OPTIONS: Array<{ id: TimingId; label: string; hint: string }> = [
  { id: "immediate", label: "فوری", hint: "اعزام در اولین فرصت" },
  {
    id: "scheduled",
    label: "زمان‌بندی‌شده",
    hint: "هماهنگی برای روز و ساعت مشخص (۵٪ تخفیف)",
  },
]

const STEP_TITLES = ["مبدأ حرکت", "مقصد", "نوع خودرو", "وضعیت و زمان", "نتیجه برآورد"]

type Recommendation = {
  service: string
  equipment: string
  reasons: string[]
}

function buildRecommendation(
  vehicle: VehicleTypeId,
  condition: ConditionId,
  intercity: boolean,
): Recommendation {
  const reasons: string[] = []
  let service = "کفی خودروبر"
  let equipment = "تسمه مهار چهارنقطه‌ای استاندارد"

  if (condition === "not-running") {
    service = "کفی خودروبر مجهز به وینچ هیدرولیک"
    equipment = "وینچ هیدرولیک + غلتک زیر چرخ"
    reasons.push(
      "خودروی شما روشن نمی‌شود؛ بارگیری با وینچ هیدرولیک بدون نیاز به حرکت خودرو انجام می‌شود و هیچ فشاری به گیربکس و جلوبندی وارد نمی‌کند.",
    )
  }
  if (condition === "accident") {
    service = "کفی خودروبر مجهز به وینچ هیدرولیک"
    equipment = "وینچ هیدرولیک + مستندسازی تصویری پیش از بارگیری"
    reasons.push(
      "خودروی تصادفی نباید کشیده شود؛ حمل روی کفی از خسارت ثانویه جلوگیری می‌کند و مستندات بارگیری برای پرونده بیمه شما قابل استناد است.",
    )
  }
  if (condition === "low-clearance" || vehicle === "sport") {
    equipment = "رمپ کم‌شیب + پد ارتفاع‌دهنده زیر چرخ"
    reasons.push(
      "ارتفاع کم خودرو از سطح زمین، لبه سپر را در بارگیری معمولی درگیر می‌کند؛ رمپ کم‌شیب کفی از آسیب به سپر و سیستم تعلیق جلوگیری می‌کند.",
    )
  }
  if (vehicle === "electric") {
    reasons.push(
      "در خودروهای برقی و هیبریدی، چرخش چرخ‌ها هنگام یدک‌کشی می‌تواند به موتور الکتریکی آسیب بزند؛ سازندگان، حمل با کفی را تنها روش استاندارد اعلام کرده‌اند.",
    )
  }
  if (vehicle === "lux" || vehicle === "classic") {
    equipment = "تسمه مهار پهن مخصوص رینگ + رمپ کم‌شیب"
    reasons.push(
      "برای خودروهای ارزشمند، مهار با تسمه پهن روی رینگ — بدون هیچ تماسی با بدنه — انجام می‌شود و بیمه حمل، ارزش کامل خودرو را پوشش می‌دهد.",
    )
  }
  if (intercity) {
    reasons.push(
      "در مسیر بین‌شهری، حمل روی کفی سایش لاستیک، سنگ‌پرانی و خستگی قطعات را حذف می‌کند؛ خودرو بدون افزایش کارکرد به مقصد می‌رسد.",
    )
  }
  if (reasons.length === 0) {
    reasons.push(
      "حمل روی کفی، خودرو را کاملاً از سطح جاده جدا می‌کند؛ امن‌ترین روش جابه‌جایی بدون فرسایش و بدون ریسک بدنه.",
    )
  }
  return { service, equipment, reasons }
}

function CitySelect({
  label,
  value,
  exclude,
  onChange,
}: {
  label: string
  value: string | null
  exclude?: string | null
  onChange: (id: string) => void
}) {
  const [query, setQuery] = useState("")
  const filtered = geoCities.filter(
    (c) => c.id !== exclude && (query === "" || c.name.includes(query.trim())),
  )
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-white/70">{label}</label>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="جست‌وجوی نام شهر..."
        className="mb-3 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-accent-500 focus:outline-none"
      />
      <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pe-1 sm:grid-cols-3">
        {filtered.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onChange(c.id)}
            className={`rounded-xl border px-3 py-2 text-sm transition-colors ${
              value === c.id
                ? "border-accent-500 bg-accent-500/15 text-accent-100"
                : "border-white/10 bg-white/5 text-white/80 hover:border-white/25"
            }`}
          >
            {c.name}
            {c.island ? " 🛥️" : ""}
          </button>
        ))}
        {filtered.length === 0 ? (
          <p className="col-span-full text-sm text-white/50">
            شهری با این نام در فهرست نیست — برای سایر مقاصد تماس بگیرید.
          </p>
        ) : null}
      </div>
    </div>
  )
}

export function Estimator() {
  const [step, setStep] = useState(0)
  const [originId, setOriginId] = useState<string | null>(null)
  const [destId, setDestId] = useState<string | null>(null)
  const [vehicle, setVehicle] = useState<VehicleTypeId | null>(null)
  const [condition, setCondition] = useState<ConditionId | null>(null)
  const [timing, setTiming] = useState<TimingId>("immediate")
  const [note, setNote] = useState("")

  const canNext =
    (step === 0 && !!originId) ||
    (step === 1 && !!destId) ||
    (step === 2 && !!vehicle) ||
    (step === 3 && !!condition)

  const result = useMemo(() => {
    if (!originId || !destId || !vehicle || !condition) return null
    const origin = getGeoCity(originId)
    const dest = getGeoCity(destId)
    if (!origin || !dest) return null
    const distanceKm = roadDistanceKm(originId, destId)
    const intercity = originId !== destId
    const estimate = calculateEstimate({
      distanceKm,
      intercity,
      vehicle,
      condition,
      timing,
    })
    const pickupMinutes =
      pricingConfig.pickupMinutes[
        originId === "tehran" ? "tehran" : originId === "karaj" ? "karaj" : "other"
      ]
    const recommendation = buildRecommendation(vehicle, condition, intercity)
    return {
      origin,
      dest,
      distanceKm,
      intercity,
      pickupMinutes,
      recommendation,
      ...estimate,
    }
  }, [originId, destId, vehicle, condition, timing])

  const whatsappHref = useMemo(() => {
    const lines = ["سلام، از برآوردگر سایت پیام می‌دهم:"]
    if (result) {
      lines.push(`مسیر: ${result.origin.name} ← ${result.dest.name}`)
      const v = VEHICLE_OPTIONS.find((o) => o.id === vehicle)
      const c = CONDITION_OPTIONS.find((o) => o.id === condition)
      if (v) lines.push(`خودرو: ${v.label}`)
      if (c) lines.push(`وضعیت: ${c.label}`)
      lines.push(
        `برآورد سایت: ${faNum(result.priceLow)} تا ${faNum(result.priceHigh)} ${pricingConfig.currency}`,
      )
    }
    if (note.trim()) lines.push(`توضیحات: ${note.trim()}`)
    return `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`
  }, [result, vehicle, condition, note])

  const goNext = () => setStep((s) => Math.min(s + 1, 4))
  const goBack = () => setStep((s) => Math.max(s - 1, 0))

  return (
    <div className="rounded-2xl border border-white/10 bg-primary-900/80 p-4 shadow-2xl backdrop-blur-md sm:p-6">
      {/* نوار پیشرفت */}
      <ol className="mb-6 flex items-center gap-1">
        {STEP_TITLES.map((title, i) => (
          <li key={title} className="flex flex-1 flex-col gap-1.5">
            <span
              className={`h-1.5 rounded-full transition-colors duration-300 ${
                i <= step ? "bg-accent-500" : "bg-white/10"
              }`}
            />
            <span
              className={`hidden text-center text-[11px] sm:block ${
                i === step ? "font-bold text-accent-100" : "text-white/40"
              }`}
            >
              {title}
            </span>
          </li>
        ))}
      </ol>
      <p className="mb-4 text-sm font-bold text-white sm:hidden">
        گام {faNum(step + 1)} از {faNum(5)}: {STEP_TITLES[step]}
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* نقشه */}
        <div className="order-last rounded-2xl border border-white/10 bg-white/5 p-2 lg:order-first">
          <IranMap
            originId={originId}
            destId={destId}
            onSelectCity={
              step === 0
                ? (id) => {
                    setOriginId(id)
                    if (id === destId) setDestId(null)
                  }
                : step === 1
                  ? (id) => {
                      if (id !== originId) setDestId(id)
                    }
                  : undefined
            }
            className="h-auto w-full"
          />
          {result && step === 4 ? (
            <p className="px-3 pb-2 text-center text-xs text-white/50">
              مسیر پیشنهادی {result.origin.name} تا {result.dest.name} — حدود{" "}
              {faNum(result.distanceKm)} کیلومتر
            </p>
          ) : (
            <p className="px-3 pb-2 text-center text-xs text-white/50">
              می‌توانید شهر را مستقیماً روی نقشه انتخاب کنید
            </p>
          )}
        </div>

        {/* محتوای گام‌ها */}
        <div key={step} className="animate-step-in">
          {step === 0 ? (
            <CitySelect
              label="خودرو از کدام شهر بارگیری شود؟"
              value={originId}
              onChange={(id) => {
                setOriginId(id)
                if (id === destId) setDestId(null)
              }}
            />
          ) : null}

          {step === 1 ? (
            <CitySelect
              label="مقصد حمل کجاست؟ (برای جابه‌جایی داخل شهر، همان شهر را انتخاب کنید)"
              value={destId}
              exclude={null}
              onChange={(id) => setDestId(id)}
            />
          ) : null}

          {step === 2 ? (
            <div>
              <p className="mb-3 text-sm font-medium text-white/70">
                نوع خودروی شما کدام است؟
              </p>
              <div className="grid grid-cols-2 gap-2">
                {VEHICLE_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setVehicle(o.id)}
                    className={`rounded-xl border p-3 text-start transition-colors ${
                      vehicle === o.id
                        ? "border-accent-500 bg-accent-500/15"
                        : "border-white/10 bg-white/5 hover:border-white/25"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold text-white">
                      <CarFront className="h-4 w-4 text-accent-500" />
                      {o.label}
                    </span>
                    <span className="mt-1 block text-xs text-white/50">{o.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-5">
              <div>
                <p className="mb-3 text-sm font-medium text-white/70">وضعیت خودرو:</p>
                <div className="grid grid-cols-2 gap-2">
                  {CONDITION_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setCondition(o.id)}
                      className={`rounded-xl border p-3 text-start transition-colors ${
                        condition === o.id
                          ? "border-accent-500 bg-accent-500/15"
                          : "border-white/10 bg-white/5 hover:border-white/25"
                      }`}
                    >
                      <span className="block text-sm font-bold text-white">
                        {o.label}
                      </span>
                      <span className="mt-1 block text-xs text-white/50">{o.hint}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-3 text-sm font-medium text-white/70">زمان اعزام:</p>
                <div className="grid grid-cols-2 gap-2">
                  {TIMING_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setTiming(o.id)}
                      className={`rounded-xl border p-3 text-start transition-colors ${
                        timing === o.id
                          ? "border-accent-500 bg-accent-500/15"
                          : "border-white/10 bg-white/5 hover:border-white/25"
                      }`}
                    >
                      <span className="block text-sm font-bold text-white">
                        {o.label}
                      </span>
                      <span className="mt-1 block text-xs text-white/50">{o.hint}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-white/70">
                  درخواست خاص (اختیاری):
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  placeholder="مثلاً: خودرو در پارکینگ طبقه منفی است، پوشش ضدگردوغبار می‌خواهم، ..."
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-accent-500 focus:outline-none"
                />
              </div>
            </div>
          ) : null}

          {step === 4 && result ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-accent-500/40 bg-accent-500/10 p-4 text-center">
                <p className="text-sm text-white/70">برآورد هزینه حمل</p>
                <p className="mt-1 text-2xl font-black text-accent-100">
                  {faNum(result.priceLow)} تا {faNum(result.priceHigh)}{" "}
                  <span className="text-base font-bold">{pricingConfig.currency}</span>
                </p>
                <p className="mt-1 text-xs text-white/50">
                  قیمت نهایی پس از بررسی توسط اپراتور ما تأیید می‌شود.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <span className="flex items-center gap-1.5 text-xs text-white/50">
                    <Route className="h-3.5 w-3.5 text-accent-500" /> مسافت تقریبی
                  </span>
                  <span className="mt-1 block font-bold text-white">
                    {faNum(result.distanceKm)} کیلومتر
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <span className="flex items-center gap-1.5 text-xs text-white/50">
                    <Clock4 className="h-3.5 w-3.5 text-accent-500" /> زمان حمل
                  </span>
                  <span className="mt-1 block font-bold text-white">
                    حدود {formatDurationFa(result.travelMinutes)}
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <span className="flex items-center gap-1.5 text-xs text-white/50">
                    <MapPin className="h-3.5 w-3.5 text-accent-500" /> رسیدن به مبدأ
                  </span>
                  <span className="mt-1 block font-bold text-white">
                    حدود {formatDurationFa(result.pickupMinutes)} پس از تماس
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <span className="flex items-center gap-1.5 text-xs text-white/50">
                    <Truck className="h-3.5 w-3.5 text-accent-500" /> تجهیزات پیشنهادی
                  </span>
                  <span className="mt-1 block font-bold text-white">
                    {result.recommendation.equipment}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="flex items-center gap-2 text-sm font-bold text-white">
                  <BadgeCheck className="h-4 w-4 text-success-600" />
                  سرویس پیشنهادی: {result.recommendation.service}
                </p>
                <ul className="mt-2 space-y-1.5 text-xs leading-6 text-white/70">
                  {result.recommendation.reasons.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                  {result.dest.island || result.origin.island ? (
                    <li>
                      • برای مسیر کیش، حمل زمینی تا بندر چارک و سپس انتقال با لندینگ‌کرافت
                      دریایی انجام می‌شود؛ زمان و هزینه بلیط شناور جداگانه اعلام می‌شود.
                    </li>
                  ) : null}
                </ul>
                <p className="mt-3 flex items-center gap-2 rounded-xl bg-success-700/20 px-3 py-2 text-xs font-medium text-success-100">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-success-600" />
                  حمل ایمن با پوشش بیمه حمل — از بارگیری تا تحویل
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={telLink(site.phones[0].e164)}
                  data-analytics="call-click"
                  className="flex items-center justify-center gap-2 rounded-xl bg-accent-500 px-4 py-3 text-sm font-black text-primary-950 transition-colors hover:bg-accent-600"
                >
                  <PhoneCall className="h-4 w-4" />
                  تماس و هماهنگی فوری
                </a>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-analytics="whatsapp-click"
                  className="flex items-center justify-center gap-2 rounded-xl bg-success-600 px-4 py-3 text-sm font-black text-white transition-colors hover:bg-success-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  ارسال در واتساپ
                </a>
              </div>
            </div>
          ) : null}

          {/* دکمه‌های ناوبری */}
          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-white/70 transition-colors hover:border-white/25 disabled:pointer-events-none disabled:opacity-30"
            >
              <ArrowRight className="h-4 w-4" />
              مرحله قبل
            </button>
            {step < 4 ? (
              <button
                type="button"
                onClick={goNext}
                disabled={!canNext}
                className="flex items-center gap-1.5 rounded-xl bg-accent-500 px-5 py-2.5 text-sm font-black text-primary-950 transition-colors hover:bg-accent-600 disabled:pointer-events-none disabled:opacity-40"
              >
                {step === 3 ? "مشاهده برآورد" : "مرحله بعد"}
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStep(0)
                  setOriginId(null)
                  setDestId(null)
                  setVehicle(null)
                  setCondition(null)
                  setTiming("immediate")
                  setNote("")
                }}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-white/70 transition-colors hover:border-white/25"
              >
                برآورد جدید
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Estimator
