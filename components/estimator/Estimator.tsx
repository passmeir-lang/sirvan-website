"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  CircleHelp,
  Clock,
  Info,
  LoaderCircle,
  MapPin,
  RotateCcw,
  Ruler,
  Timer,
} from "lucide-react"

import {
  calculateServiceEstimate,
  estimatorServices,
  isNightTime,
  pricingConfig,
  servicePricing,
  type ConditionId,
  type EstimatorServiceId,
  type TimingId,
  type VehicleTypeId,
} from "@/config/pricing"
import { formatDurationFa } from "@/lib/geo"
import { reverseGeocodeName } from "@/lib/geocoding"
import { describePoint, pickupZone, type LocationPoint } from "@/lib/locations"
import { getDrivingRoute, isSameUrbanArea, type RouteResult } from "@/lib/routing"
import { routes as transportRoutes } from "@/content/routes"
import { waLink } from "@/config/site"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { Advisor } from "./Advisor"
import { LocationPicker } from "./LocationPicker"
import RouteMap from "@/components/map/RouteMap"

const faNum = (n: number) => n.toLocaleString("fa-IR")

const VEHICLE_OPTIONS: Array<{ id: VehicleTypeId; label: string; hint: string }> = [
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
  { id: "classic", label: "کلاسیک / کم‌یاب", hint: "خودروهای قدیمی و کلکسیونی" },
  { id: "electric", label: "برقی / هیبریدی", hint: "تسلا، تیگو EV، تویوتا هیبرید و..." },
]

const CONDITION_OPTIONS: Array<{ id: ConditionId; label: string; hint: string }> = [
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

type StepId = "location" | "vehicle" | "condition" | "extra" | "timing" | "result"

const STEP_LABELS: Record<StepId, string> = {
  location: "مسیر",
  vehicle: "خودرو",
  condition: "وضعیت",
  extra: "جزئیات",
  timing: "زمان",
  result: "برآورد",
}

/** کارت گزینه قابل انتخاب — استفاده مشترک در همه قدم‌ها */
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

export function Estimator() {
  const [serviceId, setServiceId] = useState<EstimatorServiceId | null>(null)
  const [showAdvisor, setShowAdvisor] = useState(false)
  const [advisorReason, setAdvisorReason] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(0)

  const [origin, setOrigin] = useState<LocationPoint | null>(null)
  const [destination, setDestination] = useState<LocationPoint | null>(null)
  const [pinMode, setPinMode] = useState<"origin" | "destination" | null>(null)
  const [vehicle, setVehicle] = useState<VehicleTypeId | null>(null)
  const [condition, setCondition] = useState<ConditionId | null>(null)
  const [extraId, setExtraId] = useState<string | null>(null)
  const [timing, setTiming] = useState<TimingId>("immediate")

  const [route, setRoute] = useState<RouteResult | null>(null)
  const [routeLoading, setRouteLoading] = useState(false)

  const wizardRef = useRef<HTMLDivElement | null>(null)

  // UX موبایل: با رفتن به قدم بعد، اگر ابتدای برآوردگر از دید خارج شده باشد
  // به‌نرمی به ابتدای قدم جدید اسکرول می‌کنیم (مثل اپ‌های بومی)
  useEffect(() => {
    const el = wizardRef.current
    if (!el || stepIndex === 0) return
    if (el.getBoundingClientRect().top < 0) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" })
    }
  }, [stepIndex])

  const model = serviceId ? servicePricing[serviceId] : null

  const steps = useMemo<StepId[]>(() => {
    if (!model) return []
    const s: StepId[] = ["location"]
    if (model.needsVehicle) s.push("vehicle")
    if (model.needsCondition) s.push("condition")
    if (model.extra) s.push("extra")
    s.push("timing", "result")
    return s
  }, [model])

  const step: StepId | null = steps[stepIndex] ?? null

  // محاسبه مسیر واقعی — بلافاصله پس از انتخاب/جابه‌جایی مبدأ و مقصد
  useEffect(() => {
    if (!model?.needsDestination || !origin || !destination) {
      setRoute(null)
      return
    }
    let cancelled = false
    setRouteLoading(true)
    getDrivingRoute(
      { lat: origin.lat, lon: origin.lon },
      { lat: destination.lat, lon: destination.lon },
    ).then((r) => {
      if (!cancelled) {
        setRoute(r)
        setRouteLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [model?.needsDestination, origin, destination])

  const intercity = useMemo(() => {
    if (!model?.needsDestination || !origin || !destination) return false
    if (serviceId === "intercity") return true
    return !isSameUrbanArea(
      { lat: origin.lat, lon: origin.lon },
      { lat: destination.lat, lon: destination.lon },
    )
  }, [model?.needsDestination, serviceId, origin, destination])

  const night = isNightTime()

  const estimate = useMemo(() => {
    if (!serviceId || !model) return null
    return calculateServiceEstimate({
      serviceId,
      distanceKm: model.needsDestination ? (route?.distanceKm ?? 0) : 0,
      intercity,
      vehicle,
      condition,
      extraId,
      timing,
      night,
    })
  }, [serviceId, model, route, intercity, vehicle, condition, extraId, timing, night])

  /** ثبت نقطه از روی نقشه (پین یا جابه‌جایی مارکر) + آدرس‌دهی معکوس زنده */
  function placeAt(kind: "origin" | "destination", lat: number, lon: number) {
    const setter = kind === "origin" ? setOrigin : setDestination
    setter(describePoint(lat, lon))
    // نام دقیق‌تر نقطه از سرویس آدرس‌دهی معکوس — در صورت موفقیت جایگزین می‌شود
    void reverseGeocodeName(lat, lon).then((name) => {
      if (!name) return
      setter((prev) =>
        prev && prev.lat === lat && prev.lon === lon ? { ...prev, name } : prev,
      )
    })
  }

  function reset() {
    setServiceId(null)
    setShowAdvisor(false)
    setAdvisorReason(null)
    setStepIndex(0)
    setOrigin(null)
    setDestination(null)
    setPinMode(null)
    setVehicle(null)
    setCondition(null)
    setExtraId(null)
    setTiming("immediate")
    setRoute(null)
  }

  function startService(id: EstimatorServiceId, reason: string | null = null) {
    setServiceId(id)
    setAdvisorReason(reason)
    setShowAdvisor(false)
    setStepIndex(0)
    setVehicle(null)
    setCondition(null)
    setExtraId(null)
  }

  const canContinue =
    step === "location"
      ? Boolean(origin && (!model?.needsDestination || destination) && !routeLoading)
      : step === "vehicle"
        ? Boolean(vehicle)
        : step === "condition"
          ? Boolean(condition)
          : step === "extra"
            ? Boolean(extraId)
            : true

  // لینک‌های سئو — اتصال برآوردگر به صفحات مسیر، سرویس و محتوا
  const matchedRoute = useMemo(() => {
    if (!origin || !destination) return null
    return (
      transportRoutes.find((r) => r.slug === `${origin.cityId}-${destination.cityId}`) ??
      null
    )
  }, [origin, destination])

  const whatsappHref = useMemo(() => {
    const lines = ["سلام، برای درخواست سرویس پیام می‌دهم:"]
    if (model) lines.push(`سرویس: ${model.title}`)
    if (origin) lines.push(`مبدأ: ${origin.name}`)
    if (destination) lines.push(`مقصد: ${destination.name}`)
    const v = VEHICLE_OPTIONS.find((o) => o.id === vehicle)
    if (v) lines.push(`خودرو: ${v.label}`)
    const c = CONDITION_OPTIONS.find((o) => o.id === condition)
    if (c) lines.push(`وضعیت: ${c.label}`)
    if (estimate && step === "result") {
      lines.push(
        `برآورد سایت: ${faNum(estimate.priceLow)} تا ${faNum(estimate.priceHigh)} ${pricingConfig.currency}`,
      )
    }
    return waLink(lines.join("\n"))
  }, [model, origin, destination, vehicle, condition, estimate, step])

  /* ────────── نمای انتخاب سرویس ────────── */
  if (!serviceId) {
    return (
      <div className="space-y-4">
        {showAdvisor ? (
          <Advisor onRecommend={(r) => startService(r.serviceId, r.reason)} />
        ) : (
          <button
            type="button"
            onClick={() => setShowAdvisor(true)}
            className="flex w-full items-center gap-3 rounded-3xl border border-success-600/40 bg-success-600/10 p-4 text-start transition hover:bg-success-600/15 active:scale-[0.99]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-success-600/20">
              <CircleHelp className="h-6 w-6 text-success-100" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-black text-success-100">
                نمی‌دانم کدام سرویس مناسب است
              </span>
              <span className="mt-0.5 block text-xs text-success-100/70">
                چند سوال کوتاه — امن‌ترین سرویس را با دلیل فنی پیشنهاد می‌دهیم
              </span>
            </span>
          </button>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {estimatorServices.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => startService(s.id)}
              className="rounded-3xl border border-primary-700 bg-primary-800 p-4 text-start transition hover:border-accent-500/50 hover:shadow-raised active:scale-[0.99]"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-black text-surface">{s.title}</span>
                {s.id === "kafi" ? (
                  <span className="rounded-full bg-accent-500/15 px-2.5 py-0.5 text-2xs font-bold text-accent-100">
                    پیشنهاد سیروان
                  </span>
                ) : null}
              </span>
              <span className="mt-1.5 block text-xs leading-6 text-primary-500">
                {s.short}
              </span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  /* ────────── جریان چندمرحله‌ای سرویس انتخاب‌شده ────────── */
  return (
    <div ref={wizardRef} className="scroll-mt-24 space-y-4">
      {/* سربرگ: سرویس + مراحل */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-primary-500">برآورد قیمت</p>
          <h3 className="text-base font-black text-surface">{model?.title}</h3>
        </div>
        <button
          type="button"
          onClick={reset}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-primary-600 px-4 text-xs font-bold text-primary-500 transition hover:text-surface"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          تغییر سرویس
        </button>
      </div>

      {/* نشانگر مراحل */}
      <ol className="flex items-center gap-1.5" aria-label="مراحل برآورد">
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

      {advisorReason && stepIndex === 0 ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-success-600/30 bg-success-600/10 p-3.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-success-100" aria-hidden="true" />
          <p className="text-xs leading-6 text-success-100/90">{advisorReason}</p>
        </div>
      ) : null}

      {/* محتوای قدم جاری */}
      {step === "location" && model ? (
        <div className="animate-step-in space-y-4">
          <LocationPicker
            label={model.needsDestination ? "مبدأ (محل خودرو)" : "محل خودرو"}
            value={origin}
            onChange={(p) => {
              setOrigin(p)
              setPinMode(null)
            }}
            onPinRequest={() => setPinMode(pinMode === "origin" ? null : "origin")}
            pinActive={pinMode === "origin"}
          />
          {model.needsDestination ? (
            <LocationPicker
              label="مقصد"
              value={destination}
              onChange={(p) => {
                setDestination(p)
                setPinMode(null)
              }}
              onPinRequest={() =>
                setPinMode(pinMode === "destination" ? null : "destination")
              }
              pinActive={pinMode === "destination"}
            />
          ) : null}

          <RouteMap
            origin={origin}
            destination={model.needsDestination ? destination : null}
            geometry={route?.geometry ?? null}
            pinMode={pinMode}
            onDropPin={(lat, lon) => {
              if (pinMode) placeAt(pinMode, lat, lon)
              setPinMode(null)
            }}
            onMoveMarker={placeAt}
          />

          {routeLoading ? (
            <p className="flex items-center gap-2 text-xs font-bold text-primary-500">
              <LoaderCircle
                className="h-4 w-4 animate-spin text-accent-500"
                aria-hidden="true"
              />
              د�� حال محاسبه مسیر واقعی رانندگی…
            </p>
          ) : route && model.needsDestination ? (
            <p className="flex items-center gap-2 text-xs font-bold text-primary-500">
              <Ruler className="h-4 w-4 text-accent-500" aria-hidden="true" />
              مسافت جاده‌ای: {faNum(route.distanceKm)} کیلومتر
              {route.source === "online" ? " (مسیر واقعی)" : " (برآورد مسیر)"}
            </p>
          ) : null}
        </div>
      ) : null}

      {step === "vehicle" ? (
        <div className="animate-step-in grid grid-cols-2 gap-2.5">
          {VEHICLE_OPTIONS.map((o) => (
            <OptionCard
              key={o.id}
              selected={vehicle === o.id}
              label={o.label}
              hint={o.hint}
              onClick={() => setVehicle(o.id)}
            />
          ))}
        </div>
      ) : null}

      {step === "condition" ? (
        <div className="animate-step-in grid grid-cols-2 gap-2.5">
          {CONDITION_OPTIONS.map((o) => (
            <OptionCard
              key={o.id}
              selected={condition === o.id}
              label={o.label}
              hint={o.hint}
              onClick={() => setCondition(o.id)}
            />
          ))}
        </div>
      ) : null}

      {step === "extra" && model?.extra ? (
        <div className="animate-step-in space-y-3">
          <p className="text-sm font-bold text-surface">{model.extra.label}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {model.extra.options.map((o) => (
              <OptionCard
                key={o.id}
                selected={extraId === o.id}
                label={o.label}
                hint={o.hint}
                onClick={() => setExtraId(o.id)}
              />
            ))}
          </div>
        </div>
      ) : null}

      {step === "timing" ? (
        <div className="animate-step-in space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            {TIMING_OPTIONS.map((o) => (
              <OptionCard
                key={o.id}
                selected={timing === o.id}
                label={o.label}
                hint={o.hint}
                onClick={() => setTiming(o.id)}
              />
            ))}
          </div>
          {night && timing === "immediate" ? (
            <p className="flex items-start gap-2 text-xs leading-6 text-primary-500">
              <Info
                className="mt-1 h-4 w-4 shrink-0 text-accent-500"
                aria-hidden="true"
              />
              در ساعات شبانه (۲۲ تا ۶) ضریب اعزام شبانه در برآورد لحاظ می‌شود.
            </p>
          ) : null}
        </div>
      ) : null}

      {step === "result" && model && estimate ? (
        <div className="animate-step-in space-y-4">
          {/* نقشه مسیر */}
          {model.needsDestination && origin && destination ? (
            <RouteMap
              origin={origin}
              destination={destination}
              geometry={route?.geometry ?? null}
              onMoveMarker={placeAt}
            />
          ) : null}

          {/* کارت‌های آمار */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {model.needsDestination && route ? (
              <div className="rounded-2xl border border-primary-700 bg-primary-800 p-3.5">
                <Ruler className="h-4 w-4 text-accent-500" aria-hidden="true" />
                <p className="mt-1.5 text-2xs font-bold text-primary-500">
                  مسافت جاده‌ای
                </p>
                <p className="text-sm font-black text-surface">
                  {faNum(route.distanceKm)} کیلومتر
                </p>
              </div>
            ) : null}
            {model.needsDestination ? (
              <div className="rounded-2xl border border-primary-700 bg-primary-800 p-3.5">
                <Clock className="h-4 w-4 text-accent-500" aria-hidden="true" />
                <p className="mt-1.5 text-2xs font-bold text-primary-500">مدت حمل</p>
                <p className="text-sm font-black text-surface">
                  {formatDurationFa(route?.drivingMinutes ?? estimate.travelMinutes)}
                </p>
              </div>
            ) : null}
            {origin ? (
              <div className="rounded-2xl border border-primary-700 bg-primary-800 p-3.5">
                <Timer className="h-4 w-4 text-accent-500" aria-hidden="true" />
                <p className="mt-1.5 text-2xs font-bold text-primary-500">
                  رسیدن امدادگر
                </p>
                <p className="text-sm font-black text-surface">
                  حدود{" "}
                  {formatDurationFa(
                    pricingConfig.pickupMinutes[pickupZone(origin.cityId)],
                  )}
                </p>
              </div>
            ) : null}
            <div className="rounded-2xl border border-primary-700 bg-primary-800 p-3.5">
              <MapPin className="h-4 w-4 text-accent-500" aria-hidden="true" />
              <p className="mt-1.5 text-2xs font-bold text-primary-500">سرویس</p>
              <p className="text-sm font-black text-surface">{model.title}</p>
            </div>
          </div>

          {/* ریز صورت‌حساب — آموزش به مشتری، نه فقط یک عدد */}
          <div className="overflow-hidden rounded-3xl border border-primary-700 bg-primary-800">
            <div className="space-y-2.5 p-4">
              {estimate.lines.map((line) => (
                <div
                  key={line.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="font-medium text-primary-500">{line.label}</span>
                  <span className="ltr-numbers font-bold text-surface">
                    {line.amount !== undefined
                      ? `${faNum(line.amount)} ${pricingConfig.currency}`
                      : line.factorLabel}
                  </span>
                </div>
              ))}
              {estimate.minChargeApplied ? (
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-primary-500">حداقل تعرفه سرویس</span>
                  <span className="ltr-numbers font-bold text-surface">
                    {faNum(model.minCharge)} {pricingConfig.currency}
                  </span>
                </div>
              ) : null}
            </div>
            <div className="border-t border-primary-700 bg-primary-900/60 p-4">
              <p className="text-xs font-bold text-primary-500">بازه برآورد نهایی</p>
              <p className="mt-1 text-xl font-black text-accent-100">
                {faNum(estimate.priceLow)} تا {faNum(estimate.priceHigh)}{" "}
                <span className="text-sm font-bold">{pricingConfig.currency}</span>
              </p>
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-2xl border border-primary-700 bg-primary-900/50 p-3.5 text-xs leading-6 text-primary-500">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
              aria-hidden="true"
            />
            این مبلغ، برآوردی بر اساس مسیر و مشخصات انتخابی شماست. قیمت نهایی پیش از اعزام
            توسط اپراتور سیروان تأیید می‌شود.
            {model.note ? ` ${model.note}` : ""}
          </p>

          {/* تماس — هدف نهایی */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <CallButton size="lg" showNumber className="w-full sm:w-auto" />
            <WhatsAppButton
              size="lg"
              variant="soft"
              className="w-full sm:w-auto"
              href={whatsappHref}
            />
          </div>

          {/* لینک‌های مرتبط — سئوی داخلی */}
          <div className="flex flex-wrap gap-2 pt-1">
            {matchedRoute ? (
              <Link
                href={`/routes/${matchedRoute.slug}/`}
                className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-500 transition hover:border-accent-500/50 hover:text-surface"
              >
                صفحه مسیر {matchedRoute.title}
              </Link>
            ) : null}
            <Link
              href={model.href}
              className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-500 transition hover:border-accent-500/50 hover:text-surface"
            >
              درباره {model.title}
            </Link>
            <Link
              href="/pricing/"
              className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-500 transition hover:border-accent-500/50 hover:text-surface"
            >
              تعرفه‌های کامل
            </Link>
            <Link
              href="/coverage/"
              className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-500 transition hover:border-accent-500/50 hover:text-surface"
            >
              مناطق تحت پوشش
            </Link>
            <Link
              href="/blog/hazine-kafi-khodrobar/"
              className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-500 transition hover:border-accent-500/50 hover:text-surface"
            >
              راهنمای هزینه کفی خودروبر
            </Link>
          </div>
        </div>
      ) : null}

      {/* ناوبری قدم‌ها */}
      {step !== "result" ? (
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => (stepIndex === 0 ? reset() : setStepIndex(stepIndex - 1))}
            className="flex min-h-12 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-primary-500 transition hover:text-surface"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            بازگشت
          </button>
          <button
            type="button"
            onClick={() => setStepIndex(stepIndex + 1)}
            disabled={!canContinue}
            className="flex min-h-12 items-center gap-2 rounded-full bg-accent-500 px-7 text-sm font-black text-primary-900 shadow-raised transition hover:bg-accent-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {steps[stepIndex + 1] === "result" ? "مشاهده برآورد" : "ادامه"}
            <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={reset}
            className="flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-primary-500 transition hover:text-surface"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            برآورد جدید
          </button>
        </div>
      )}
    </div>
  )
}

export default Estimator
