"use client"

import { useEffect, useMemo, useState } from "react"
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

import { usePricingConfig } from "@/lib/use-pricing-config"
import { estimate as calculateEstimate, isNightTime } from "@/pricing/engine"
import { findService, supportsInspection, visibleServices } from "@/pricing/services"
import { isYadakNight, usesYadakEngine } from "@/pricing/yadak"
import type {
  ConditionId,
  InspectionTypeId,
  SellerTypeId,
  TimingId,
  VehicleTypeId,
} from "@/pricing/types"
import { formatDurationFa } from "@/lib/geo"
import { reverseGeocodeName } from "@/lib/geocoding"
import { describePoint, type LocationPoint } from "@/lib/locations"
import { getDrivingRoute, isSameUrbanArea, type RouteResult } from "@/lib/routing"
import { routes as transportRoutes } from "@/content/routes"
import { waLink } from "@/config/site"
import {
  findSpecialVehicle,
  visibleSpecialVehicles,
} from "@/pricing/special-vehicles"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { Advisor } from "./Advisor"
import { QuoteRequest } from "./QuoteRequest"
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

const VALUE_OPTIONS: Array<{
  id: string
  label: string
  hint: string
  value: number
}> = [
  {
    id: "v1",
    label: "تا ۱ میلیارد تومان",
    hint: "خودروهای داخلی و اقتصادی",
    value: 800_000_000,
  },
  {
    id: "v2",
    label: "۱ تا ۲٫۵ میلیارد",
    hint: "کراس‌اوور و مونتاژی",
    value: 1_800_000_000,
  },
  {
    id: "v3",
    label: "۲٫۵ تا ۴ میلیارد",
    hint: "وارداتی و شاسی‌بلند",
    value: 3_200_000_000,
  },
  {
    id: "v4",
    label: "بیش از ۴ میلیارد",
    hint: "لوکس، اسپرت و کلکسیونی",
    value: 5_500_000_000,
  },
]

const SELLER_OPTIONS: Array<{ id: SellerTypeId; label: string; hint: string }> = [
  {
    id: "dealer",
    label: "نمایندگی / نمایشگاه",
    hint: "تحویل از مجموعه‌ی رسمی یا نمایشگاه",
  },
  {
    id: "private",
    label: "فروشنده‌ی شخصی",
    hint: "خرید مستقیم از مالک خودرو",
  },
  {
    id: "auction",
    label: "مزایده / اوراق",
    hint: "هماهنگی و ترخیص زمان‌برتر است",
  },
]

type StepId =
  | "location"
  | "vehicle"
  | "condition"
  | "extra"
  | "value"
  | "inspection"
  | "inspection-detail"
  | "addons"
  | "timing"
  | "result"

const STEP_LABELS: Record<StepId, string> = {
  location: "مسیر",
  vehicle: "خودرو",
  condition: "وضعیت",
  extra: "جزئیات",
  value: "ارزش",
  inspection: "کارشناسی",
  "inspection-detail": "نوع کارشناسی",
  addons: "خدمات افزودنی",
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
  const [serviceId, setServiceId] = useState<string | null>(null)
  /*
   * دستهٔ حمل ویژهٔ انتخاب‌شده (ون، لیفتراک، بابکت و ...).
   * عمداً از serviceId جداست: این دسته‌ها هرگز وارد موتور
   * محاسبه نمی‌شوند تا هیچ مسیری نتواند برایشان عدد تولید کند.
   */
  const [quoteCategoryId, setQuoteCategoryId] = useState<string | null>(null)
  const [showAdvisor, setShowAdvisor] = useState(false)
  const [advisorReason, setAdvisorReason] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(0)

  const [origin, setOrigin] = useState<LocationPoint | null>(null)
  const [destination, setDestination] = useState<LocationPoint | null>(null)
  const [pinMode, setPinMode] = useState<"origin" | "destination" | null>(null)
  const [vehicle, setVehicle] = useState<VehicleTypeId | null>(null)
  const [condition, setCondition] = useState<ConditionId | null>(null)
  const [timing, setTiming] = useState<TimingId>("immediate")

  // ── کارشناسی خودرو ──
  const [vehicleValue, setVehicleValue] = useState<number | null>(null)
  const [needsInspection, setNeedsInspection] = useState<boolean | null>(null)
  const [inspectionType, setInspectionType] = useState<InspectionTypeId>("used")
  const [sellerType, setSellerType] = useState<SellerTypeId>("dealer")
  const [writtenReport, setWrittenReport] = useState(true)
  const [priorityInspection, setPriorityInspection] = useState(false)

  // ── خدمات افزودنی یدک‌کش (کارشناسی خودرو و …) ──
  // null = کاربر دست نزده است پس پیش‌فرض پیکربندی حاکم است
  const [selectedAddOns, setSelectedAddOns] = useState<string[] | null>(null)

  const [route, setRoute] = useState<RouteResult | null>(null)
  const [routeLoading, setRouteLoading] = useState(false)

  const config = usePricingConfig()
  const model = findService(config.services, serviceId) ?? null

  /*
   * خدمات افزودنی یدک‌کش از پیکربندی خوانده می‌شود، نه از کد.
   * هر افزودنی را که مالک در پنل روشن کند همان‌جا در فرم ظاهر می‌شود و
   * هیچ مبلغی در این کامپوننت هاردکد نشده است.
   */
  const usesYadak = serviceId ? usesYadakEngine(serviceId, config.yadakKesh) : false

  const yadakAddOns = useMemo(
    () => (usesYadak ? config.yadakKesh.addOns.filter((addOn) => addOn.enabled) : []),
    [usesYadak, config.yadakKesh],
  )

  /** انتخاب مؤثر: تا وقتی کاربر دست نزده، پیش‌فرض‌های پیکربندی حاکم است */
  const activeAddOns = useMemo(
    () =>
      selectedAddOns ??
      yadakAddOns.filter((addOn) => addOn.defaultSelected).map((addOn) => addOn.id),
    [selectedAddOns, yadakAddOns],
  )

  const toggleAddOn = (id: string) => {
    setSelectedAddOns(
      activeAddOns.includes(id)
        ? activeAddOns.filter((addOnId) => addOnId !== id)
        : [...activeAddOns, id],
    )
  }

  const steps = useMemo<StepId[]>(() => {
    if (!model) return []
    const s: StepId[] = ["location"]
    if (model.supportedVehicles.length > 1) s.push("vehicle")
    if (model.needsCondition) s.push("condition")
    if (supportsInspection(model) && config.inspection.enabled) {
      s.push("value", "inspection")
      if (needsInspection) s.push("inspection-detail")
    }
    if (yadakAddOns.length > 0) s.push("addons")
    s.push("timing", "result")
    return s
  }, [model, config.inspection.enabled, needsInspection, yadakAddOns])

  const step: StepId | null = steps[stepIndex] ?? null

  // اگر کاربر کارشناسی را بردارد، تعداد قدم‌ها کم می‌شود — شاخص را محدود می‌کنیم
  useEffect(() => {
    if (steps.length > 0 && stepIndex > steps.length - 1) {
      setStepIndex(steps.length - 1)
    }
  }, [steps, stepIndex])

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

  /*
   * بازه شبانه یدک‌کش با بازه عمومی سایت یکی نیست: برگه تعرفه انجمن شب را
   * «۱۲ شب تا ۶ صبح» تعریف کرده، در حالی‌که بازه عمومی از ساعت ۲۲ شروع می‌شود.
   * اگر همان پرچم عمومی را می‌فرستادیم، ساعت ۲۲:۳۰ یک اضافه‌بهای ۲۰٪ روی
   * فاکتور مشتری یدک‌کش می‌نشست که در تعرفه هیچ ردیفی ندارد.
   */
  const night = usesYadak ? isYadakNight(config.yadakKesh) : isNightTime(config)
  const nightWindow = usesYadak
    ? { from: config.yadakKesh.nightFromHour, to: config.yadakKesh.nightToHour }
    : { from: config.general.nightFromHour, to: config.general.nightToHour }
  // آخر هفته‌ی ایران: پنجشنبه و جمعه
  const weekend = [4, 5].includes(new Date().getDay())

  const estimate = useMemo(() => {
    if (!serviceId || !model) return null
    return calculateEstimate(config, {
      serviceId,
      distanceKm: model.needsDestination ? (route?.distanceKm ?? 0) : 0,
      intercity,
      originCity: origin?.name ?? null,
      destinationCity: destination?.name ?? null,
      vehicle,
      condition,
      timing,
      night,
      weekend,
      vehicleValue,
      needsInspection: needsInspection === true,
      selectedAddOns: usesYadak ? activeAddOns : undefined,
      inspectionType,
      sellerType,
      writtenReport,
      priorityInspection,
    })
  }, [
    config,
    serviceId,
    model,
    route,
    intercity,
    vehicle,
    condition,
    timing,
    night,
    weekend,
    origin,
    destination,
    vehicleValue,
    usesYadak,
    activeAddOns,
    needsInspection,
    inspectionType,
    sellerType,
    writtenReport,
    priorityInspection,
  ])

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
    setTiming("immediate")
    setRoute(null)
    setVehicleValue(null)
    setNeedsInspection(null)
    setInspectionType("used")
    setSellerType("dealer")
    setWrittenReport(true)
    setPriorityInspection(false)
  }

  function startService(id: string, reason: string | null = null) {
    setServiceId(id)
    setAdvisorReason(reason)
    setShowAdvisor(false)
    setStepIndex(0)
    setVehicle(null)
    setCondition(null)
    setVehicleValue(null)
    setNeedsInspection(null)
    setSelectedAddOns(null)
  }

  const canContinue =
    step === "location"
      ? Boolean(origin && (!model?.needsDestination || destination) && !routeLoading)
      : step === "vehicle"
        ? Boolean(vehicle)
        : step === "condition"
          ? Boolean(condition)
          : step === "value"
            ? Boolean(vehicleValue)
            : step === "inspection"
              ? needsInspection !== null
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
    if (needsInspection) {
      const it = config.inspection.types.find((t) => t.id === inspectionType)
      lines.push(`کارشناسی در محل: ${it?.label ?? "دارد"}`)
      const seller = SELLER_OPTIONS.find((o) => o.id === sellerType)
      if (seller) lines.push(`محل تحویل: ${seller.label}`)
      if (writtenReport) lines.push("گزارش مکتوب: دارد")
      if (priorityInspection) lines.push("کارشناسی فوری: بله")
    }
    if (estimate && step === "result") {
      for (const addOn of estimate.appliedAddOns) {
        lines.push(`${addOn.title}: ${faNum(addOn.amount)} ${config.general.currency}`)
      }
      lines.push(
        `قیمت مورد انتظار: ${faNum(estimate.expectedPrice)} ${config.general.currency}`,
        `بازه احتمالی: ${faNum(estimate.minEstimatedPrice)} تا ${faNum(estimate.maxEstimatedPrice)} ${config.general.currency}`,
      )
    }
    return waLink(lines.join("\n"))
  }, [
    model,
    origin,
    destination,
    vehicle,
    condition,
    estimate,
    step,
    config,
    needsInspection,
    inspectionType,
    sellerType,
    writtenReport,
    priorityInspection,
  ])

  /* ────────── نمای انتخاب سرویس ────────── */
  const specialCategories = visibleSpecialVehicles(config.specialVehicles)
  const quoteCategory = findSpecialVehicle(config.specialVehicles, quoteCategoryId)

  if (quoteCategory) {
    return (
      <QuoteRequest
        category={quoteCategory}
        rules={config.specialVehicles}
        onBack={() => setQuoteCategoryId(null)}
      />
    )
  }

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
          {visibleServices(config.services).map((s) => (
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
                {s.description}
              </span>
            </button>
          ))}
        </div>

        {specialCategories.length > 0 ? (
          <div className="rounded-3xl border border-primary-700 bg-primary-800/50 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-surface">
                {config.specialVehicles.headline}
              </span>
              <span className="rounded-full bg-accent-500/15 px-2.5 py-0.5 text-2xs font-bold text-accent-100">
                {"قیمت توافقی"}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-6 text-primary-500">
              {
                "این دسته‌ها نرخ ثابت ندارند؛ پس از دیدن شرایط، قیمت را دقیق اعلام می‌کنیم."
              }
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {specialCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setQuoteCategoryId(c.id)}
                  className="min-h-11 rounded-2xl border border-primary-700 bg-primary-900 px-3 py-2.5 text-start text-xs font-bold text-surface transition hover:border-accent-500/50"
                >
                  {c.title}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    )
  }

  /* ────────── جریان چندمرحله‌ای سرویس انتخاب‌شده ────────── */
  return (
    <div className="space-y-4">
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
              در حال محاسبه مسیر واقعی رانندگی…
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

      {step === "value" ? (
        <div className="animate-step-in space-y-3">
          <p className="flex items-start gap-2 text-xs leading-6 text-primary-500">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
              aria-hidden="true"
            />
            ارزش تقریبی خودرو روی کارمزد کارشناسی و سقف پوشش بیمه‌ی حمل اثر می‌گذارد.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {VALUE_OPTIONS.map((o) => (
              <OptionCard
                key={o.id}
                selected={vehicleValue === o.value}
                label={o.label}
                hint={o.hint}
                onClick={() => setVehicleValue(o.value)}
              />
            ))}
          </div>
        </div>
      ) : null}

      {step === "inspection" ? (
        <div className="animate-step-in space-y-3">
          <p className="text-sm font-black text-surface">
            می‌خواهید کارشناس هم همراه کفی اعزام شود؟
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <OptionCard
              selected={needsInspection === true}
              label="بله، کارشناس بفرستید"
              hint="کارشناسی در محل و گزارش عکس‌دار پیش از بارگیری"
              onClick={() => setNeedsInspection(true)}
            />
            <OptionCard
              selected={needsInspection === false}
              label="خیر، فقط حمل"
              hint="خودرو را قبلاً دیده و تأیید کرده‌ام"
              onClick={() => setNeedsInspection(false)}
            />
          </div>
          {needsInspection === true && config.inspection.bundleDiscountPercent > 0 ? (
            <p className="flex items-start gap-2 rounded-2xl border border-success-600/30 bg-success-600/10 p-3 text-xs leading-6 text-success-100/90">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              چون حمل و کارشناسی را با هم می‌گیرید، تخفیف بسته روی کارمزد کارشناسی اعمال می‌شود.
            </p>
          ) : null}
        </div>
      ) : null}

      {step === "inspection-detail" ? (
        <div className="animate-step-in space-y-4">
          <div>
            <p className="mb-2 text-xs font-black text-surface">نوع کارشناسی</p>
            <div className="grid grid-cols-2 gap-2.5">
              {config.inspection.types
                .filter((t) => t.enabled)
                .map((t) => (
                  <OptionCard
                    key={t.id}
                    selected={inspectionType === t.id}
                    label={t.label}
                    hint={`${faNum(t.checkpoints)} نقطه بازرسی — حدود ${faNum(t.durationMinutes)} دقیقه`}
                    onClick={() => setInspectionType(t.id)}
                  />
                ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-black text-surface">
              خودرو را از کجا تحویل می‌گیرید؟
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {SELLER_OPTIONS.map((o) => (
                <OptionCard
                  key={o.id}
                  selected={sellerType === o.id}
                  label={o.label}
                  hint={o.hint}
                  onClick={() => setSellerType(o.id)}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-black text-surface">گزینه‌های گزارش</p>
            <div className="grid grid-cols-2 gap-2.5">
              <OptionCard
                selected={writtenReport}
                label="گزارش مکتوب و شماره‌دار"
                hint="نسخه‌ی رسمی قابل ارائه به فروشنده"
                onClick={() => setWrittenReport(!writtenReport)}
              />
              <OptionCard
                selected={priorityInspection}
                label="کارشناسی فوری"
                hint="اعزام در اولین نوبت آزاد"
                onClick={() => setPriorityInspection(!priorityInspection)}
              />
            </div>
          </div>
        </div>
      ) : null}

      {step === "addons" ? (
        <div className="animate-step-in space-y-3">
          <p className="text-sm font-black text-surface">
            خدمات اختیاری کنار یدک‌کش
          </p>
          <p className="flex items-start gap-2 text-xs leading-6 text-primary-500">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
              aria-hidden="true"
            />
            هر خدمت اختیاری مبلغ ثابت خودش را دارد: هیچ درصد و ضریبی روی آن نمی‌رود و
            حداقل هزینه حمل هم آن را تغییر نمی‌دهد. با یک لمس روشن یا خاموشش کنید.
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {yadakAddOns.map((addOn) => (
              <OptionCard
                key={addOn.id}
                selected={activeAddOns.includes(addOn.id)}
                label={`${addOn.title} — ${faNum(addOn.amount)} ${config.general.currency}`}
                hint={addOn.description}
                onClick={() => toggleAddOn(addOn.id)}
              />
            ))}
          </div>
          {activeAddOns.length === 0 ? (
            <p className="text-xs leading-6 text-primary-500">
              هیچ خدمت اختیاری انتخاب نشده است؛ فقط هزینه یدک‌کش حساب می‌شود.
            </p>
          ) : null}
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
              در ساعات شبانه (از {faNum(nightWindow.from)} تا {faNum(nightWindow.to)})
              اضافه‌بهای اعزام شبانه در برآورد لحاظ می‌شود.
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
                  حدود {formatDurationFa(estimate.etaMinutes)}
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
              {estimate.layers.map((layer) => (
                <div
                  key={layer.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="font-medium text-primary-500">{layer.label}</span>
                  <span className="ltr-numbers font-bold text-surface">
                    {faNum(layer.amount)} {config.general.currency}
                  </span>
                </div>
              ))}
              {estimate.inspectionTotal > 0 ||
              (estimate.usedYadakEngine && estimate.addOnTotal > 0) ? (
                <div className="mt-1 space-y-2 rounded-2xl border border-accent-500/25 bg-accent-500/5 p-3">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-bold text-primary-500">سهم حمل</span>
                    <span className="ltr-numbers font-black text-surface">
                      {faNum(estimate.transportTotal)} {config.general.currency}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-bold text-primary-500">
                      {estimate.usedYadakEngine
                        ? "سهم خدمات افزودنی"
                        : "سهم کارشناسی"}
                    </span>
                    <span className="ltr-numbers font-black text-surface">
                      {faNum(
                        estimate.usedYadakEngine
                          ? estimate.addOnTotal
                          : estimate.inspectionTotal,
                      )}{" "}
                      {config.general.currency}
                    </span>
                  </div>
                  {estimate.bundleDiscount > 0 ? (
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-bold text-success-100">تخفیف بسته</span>
                      <span className="ltr-numbers font-black text-success-100">
                        −{faNum(estimate.bundleDiscount)} {config.general.currency}
                      </span>
                    </div>
                  ) : null}
                  {estimate.inspectionSummary.length > 0 ? (
                    <ul className="space-y-1 border-t border-primary-700/60 pt-2">
                      {estimate.inspectionSummary.map((line) => (
                        <li key={line} className="text-2xs leading-5 text-primary-500">
                          {line}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
              {estimate.minChargeApplied && !estimate.usedYadakEngine ? (
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-primary-500">حداقل تعرفه سرویس</span>
                  <span className="ltr-numbers font-bold text-surface">
                    {faNum(model.minPrice)} {config.general.currency}
                  </span>
                </div>
              ) : null}
            </div>
            <div className="border-t border-primary-700 bg-primary-900/60 p-4">
              <p className="text-xs font-bold text-primary-500">قیمت مورد انتظار</p>
              <p className="mt-1 text-2xl font-black text-accent-100">
                {faNum(estimate.expectedPrice)}{" "}
                <span className="text-sm font-bold">{config.general.currency}</span>
              </p>
              <p className="mt-2 text-xs font-bold text-primary-500">
                بازه احتمالی: {faNum(estimate.minEstimatedPrice)} تا{" "}
                {faNum(estimate.maxEstimatedPrice)} {config.general.currency}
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
            {model.notes ? ` ${model.notes}` : ""}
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
            {supportsInspection(model) ? (
              <Link
                href="/services/expert-flatbed/"
                className="rounded-full border border-accent-500/40 px-4 py-2 text-xs font-bold text-accent-100 transition hover:border-accent-500 hover:text-surface"
              >
                حمل همراه با کارشناس
              </Link>
            ) : null}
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
