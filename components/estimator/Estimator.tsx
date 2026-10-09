"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import dynamic from "next/dynamic"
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
import { customerLayers } from "@/pricing/customer-view"
import { documentFeesApply } from "@/pricing/document-fees"
import {
  buildServiceTree,
  categoriesWithServices,
  findServiceCategory,
  findServiceSubgroup,
  servicesInSubgroup,
} from "@/pricing/service-tree"
import { findService, supportsInspection, visibleServices } from "@/pricing/services"
import { INSPECTION_FLAT_FEE } from "@/pricing/inspection"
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
import { getDrivingRoute, routeSourceLabel, type RouteResult } from "@/lib/routing"
import { classifyTrip, TRIP_SCOPE_LABELS, type TripScope } from "@/pricing/trip-scope"
import { TEHRAN_LOCAL_PRICE_CAP } from "@/pricing/local-rules"
import { routes as transportRoutes } from "@/content/routes"
import { waLink } from "@/config/site"
import { findSpecialVehicle, visibleSpecialVehicles } from "@/pricing/special-vehicles"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { Advisor } from "./Advisor"
import { QuoteRequest } from "./QuoteRequest"
import { LocationPicker } from "./LocationPicker"
import { VehiclePicker } from "./VehiclePicker"

/*
 * نقشه (MapLibre، حدود ۲۰۰ کیلوبایت) فقط سمت مرورگر و فقط وقتی لازم است بارگذاری
 * می‌شود؛ پیش از آن یک جای‌نگهدار هم‌اندازه نشان داده می‌شود تا صفحه جابه‌جا نشود.
 */
const RouteMap = dynamic(() => import("@/components/map/RouteMap"), {
  ssr: false,
  loading: () => (
    <div
      className="flex h-80 items-center justify-center rounded-3xl border border-primary-700 bg-primary-800 text-xs font-bold text-primary-300 sm:h-96"
      role="status"
    >
      در حال بارگذاری نقشه…
    </div>
  ),
})

const faNum = (n: number) => n.toLocaleString("fa-IR")

/** کارت انتخاب سرویس */
function ServiceCard({
  service,
  onPick,
}: {
  service: { id: string; title: string; description: string }
  onPick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      className="rounded-3xl border border-primary-700 bg-primary-800 p-4 text-start transition hover:border-accent-500/50 hover:shadow-raised active:scale-[0.99]"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-black text-surface">{service.title}</span>
        {service.id === "kafi" ? (
          <span className="rounded-full bg-accent-500/15 px-2.5 py-0.5 text-2xs font-bold text-accent-100">
            پیشنهاد سیروان
          </span>
        ) : null}
      </span>
      <span className="mt-1.5 block text-xs leading-6 text-primary-300">
        {service.description}
      </span>
    </button>
  )
}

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
  | "vehicle-model"
  | "condition"
  | "conditions"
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
  "vehicle-model": "مدل خودرو",
  condition: "وضعیت",
  conditions: "شرایط خاص",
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
        <span className="mt-1 block text-xs leading-5 text-primary-300">{hint}</span>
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
  /* دسته و زیرمجموعه انتخاب‌شده — فقط ناوبری */
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [subgroupId, setSubgroupId] = useState<string | null>(null)
  const [advisorReason, setAdvisorReason] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(0)

  const [origin, setOrigin] = useState<LocationPoint | null>(null)
  const [destination, setDestination] = useState<LocationPoint | null>(null)
  const [pinMode, setPinMode] = useState<"origin" | "destination" | null>(null)
  const [vehicle, setVehicle] = useState<VehicleTypeId | null>(null)
  /*
   * مدل دقیق خودرو — تنها ورودی‌ای که گروه تعرفه یدک‌کش را تعیین
   * می‌کند. عمداً از «نوع خودرو» جدا است: نوع خودرو دیگر روی قیمت
   * یدک‌کش اثری ندارد و نگه داشتن هر دو، دروازه دوباره‌شماری است.
   */
  const [vehicleModelId, setVehicleModelId] = useState<string | null>(null)
  /** شرایط ویژه نرخ‌نامه که مشتری تیک زده است */
  const [yadakConditions, setYadakConditions] = useState<string[]>([])
  const [conditionsTouched, setConditionsTouched] = useState(false)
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
   * دامنه سفر فقط از مختصات واقعی مبدأ و مقصد — نه از نام سرویس.
   * (قبلاً انتخاب سرویس «بین‌شهری» حتی برای دو نقطه داخل تهران، سفر را
   * بین‌شهری فرض می‌کرد و بارنامه و بیمه‌نامه به فاکتور اضافه می‌شد.)
   */
  /* فقط مختصات — تایپ «جزئیات نشانی» نباید مسیر یا دامنه سفر را دوباره محاسبه کند */
  const oLat = origin?.lat
  const oLon = origin?.lon
  const dLat = destination?.lat
  const dLon = destination?.lon

  const tripScope: TripScope | null = useMemo(() => {
    if (!model || oLat == null || oLon == null) return null
    if (model.needsDestination && (dLat == null || dLon == null)) return null
    return classifyTrip(
      { lat: oLat, lon: oLon },
      dLat != null && dLon != null ? { lat: dLat, lon: dLon } : null,
      model.needsDestination,
    )
  }, [model, oLat, oLon, dLat, dLon])
  const intercity = tripScope === "intercity"

  /*
   * خدمات افزودنی یدک‌کش از پیکربندی خوانده می‌شود، نه از کد.
   * هر افزودنی را که مالک در پنل روشن کند همان‌جا در فرم ظاهر می‌شود و
   * هیچ مبلغی در این کامپوننت هاردکد نشده است.
   */
  /*
   * کفی و «همراه با کارشناس» فقط برای سفر داخل تهران و البرز از نرخ‌نامه
   * گروه‌بندی‌شده (ستون کفی) قیمت می‌گیرند؛ پس دامنه سفر هم پاس داده می‌شود.
   */
  const usesYadak = serviceId
    ? usesYadakEngine(serviceId, config.yadakKesh, tripScope)
    : false

  /*
   * سرویسی که قدم «کارشناسی» دارد (همراه با کارشناس)، کارشناسی را همان‌جا
   * می‌پرسد؛ پس افزودنی کارشناسی دوباره در قدم افزودنی‌ها نشان داده نمی‌شود.
   */
  const inspectionStep = supportsInspection(model) && config.inspection.enabled
  const yadakAddOns = useMemo(
    () =>
      usesYadak
        ? config.yadakKesh.addOns.filter(
            (addOn) =>
              addOn.enabled && !(inspectionStep && addOn.id === "expert-inspection"),
          )
        : [],
    [usesYadak, config.yadakKesh, inspectionStep],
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

  /** تنها منبع تصمیم «بارنامه و بیمه‌نامه» در فرم */
  const docsEligible = documentFeesApply(config.documentFees, model, intercity)

  /* ارزش خودرو را وقتی سفر دیگر بین‌شهری نیست پاک می‌کنیم تا عدد کهنه‌ای نماند */
  useEffect(() => {
    if (!docsEligible) setVehicleValue(null)
  }, [docsEligible])

  const steps = useMemo<StepId[]>(() => {
    if (!model) return []
    const s: StepId[] = ["location"]
    /*
     * یدک‌کش: گروه تعرفه فقط از مدل دقیق خودرو می‌آید، پس قدم عمومی
     * «نوع خودرو» نمایش داده نمی‌شود — دو بار پرسیدن یک چیز است، و
     * دقیقاً همان جایی است که دوباره‌شماری ضریب خودرو از آن شروع می‌شد.
     */
    if (usesYadak) s.push("vehicle-model")
    else if (model.supportedVehicles.length > 1) s.push("vehicle")
    if (model.needsCondition) s.push("condition")
    if (usesYadak) s.push("conditions")
    /*
     * ارزش خودرو فقط مبنای بارنامه و بیمه‌نامه است و این دو فقط برای سفر
     * واقعاً بین‌شهری صادر می‌شوند. پس سفر داخل تهران یا درون‌شهری اصلاً
     * این سؤال را نمی‌بیند. (ارزش خودرو روی کارمزد کارشناسی اثری ندارد.)
     */
    if (docsEligible) s.push("value")
    if (supportsInspection(model) && config.inspection.enabled) {
      s.push("inspection")
      if (needsInspection) s.push("inspection-detail")
    }
    if (yadakAddOns.length > 0) s.push("addons")
    s.push("timing", "result")
    return s
  }, [
    model,
    config.inspection.enabled,
    docsEligible,
    needsInspection,
    yadakAddOns,
    usesYadak,
  ])

  const step: StepId | null = steps[stepIndex] ?? null

  // اگر کاربر کارشناسی را بردارد، تعداد قدم‌ها کم می‌شود — شاخص را محدود می‌کنیم
  useEffect(() => {
    if (steps.length > 0 && stepIndex > steps.length - 1) {
      setStepIndex(steps.length - 1)
    }
  }, [steps, stepIndex])

  /*
   * محاسبه مسیر — بلافاصله پس از انتخاب/جابه‌جایی مبدأ و مقصد.
   * شمارنده درخواست تضمین می‌کند پاسخ دیر رسیدهٔ یک جابه‌جایی قبلی، مسیر
   * تازه را بازنویسی نکند؛ catch تضمین می‌کند «در حال محاسبه» هرگز گیر نکند
   * (getDrivingRoute خودش همیشه به برآورد آفلاین برمی‌گردد، این لایه دوم است).
   */
  const routeSeq = useRef(0)
  useEffect(() => {
    if (
      !model?.needsDestination ||
      oLat == null ||
      oLon == null ||
      dLat == null ||
      dLon == null
    ) {
      setRoute(null)
      setRouteLoading(false)
      return
    }
    const seq = ++routeSeq.current
    setRouteLoading(true)
    getDrivingRoute({ lat: oLat, lon: oLon }, { lat: dLat, lon: dLon })
      .then((r) => {
        if (seq === routeSeq.current) setRoute(r)
      })
      .catch(() => {
        if (seq === routeSeq.current) setRoute(null)
      })
      .finally(() => {
        if (seq === routeSeq.current) setRouteLoading(false)
      })
  }, [model?.needsDestination, oLat, oLon, dLat, dLon])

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

  /*
   * پنج ردیف «شرایط ویژه» صفحه ۲ نرخ‌نامه، مستقیم از پیکربندی.
   * هیچ ردیف تازه‌ای اضافه نشده و ردیفی که مالک خاموش کند به مشتری هم
   * نشان داده نمی‌شود.
   */
  const yadakConditionRows = useMemo(
    () =>
      usesYadak ? config.yadakKesh.specialConditions.filter((row) => row.enabled) : [],
    [usesYadak, config.yadakKesh],
  )

  /* ساعت شبانه را از پیش تیک می‌زنیم، اما اختیار نهایی دست مشتری است */
  useEffect(() => {
    if (!usesYadak || conditionsTouched) return
    setYadakConditions(night ? ["night"] : [])
  }, [usesYadak, night, conditionsTouched])

  const toggleYadakCondition = (id: string) => {
    setConditionsTouched(true)
    setYadakConditions((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  /** آیا این ردیف نرخ‌نامه الان فعال است؟ */
  const cond = useCallback(
    (id: string) => usesYadak && yadakConditions.includes(id),
    [usesYadak, yadakConditions],
  )

  const estimate = useMemo(() => {
    if (!serviceId || !model) return null
    return calculateEstimate(config, {
      serviceId,
      distanceKm: model.needsDestination ? (route?.distanceKm ?? 0) : 0,
      intercity,
      tripScope: tripScope ?? undefined,
      originCity: origin?.name ?? null,
      destinationCity: destination?.name ?? null,
      vehicle,
      vehicleModelId,
      condition,
      timing,
      /*
       * در یدک‌کش شرط شب را مشتری تیک می‌زند نه ساعت سرور؛ چون ردیف
       * نرخ‌نامه می‌گوید «حرکت» در آن بازه باشد، نه «ثبت سفارش».
       */
      night: usesYadak ? cond("night") : night,
      badWeather: cond("weather"),
      heavyTraffic: cond("traffic"),
      mountainRoad: cond("mountain"),
      cargoLoad: cond("cargo"),
      distanceIsMeasured: route?.source === "online",
      weekend,
      vehicleValue: docsEligible ? vehicleValue : null,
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
    tripScope,
    docsEligible,
    vehicle,
    vehicleModelId,
    condition,
    timing,
    night,
    weekend,
    origin,
    destination,
    vehicleValue,
    cond,
    usesYadak,
    activeAddOns,
    needsInspection,
    inspectionType,
    sellerType,
    writtenReport,
    priorityInspection,
  ])

  /** ثبت نقطه از روی نقشه (پین یا جابه‌جایی مارکر) + آدرس‌دهی معکوس زنده */
  /*
   * مبلغ یک لایه مشخص از خروجی موتور قیمت. فاکتور روی صفحه هیچ
   * عددی را خودش دوباره حساب نمی‌کند — دقیقاً همان لایه‌ای را نشان
   * می‌دهد که موتور ساخته؛ پس فرمول نمایشی و محاسبه واقعی همیشه یکی است.
   */
  const layerAmount = (id: string) =>
    estimate?.layers.find((layer) => layer.id === id)?.amount ?? 0

  function placeAt(kind: "origin" | "destination", lat: number, lon: number) {
    const setter = kind === "origin" ? setOrigin : setDestination
    // جزئیات دستی نشانی با جابه‌جایی جزئی پین حفظ می‌شود
    setter((prev) => ({
      ...describePoint(lat, lon),
      source: "pin",
      detail: prev?.detail,
    }))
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
    setCategoryId(null)
    setSubgroupId(null)
    setShowAdvisor(false)
    setAdvisorReason(null)
    setStepIndex(0)
    setOrigin(null)
    setDestination(null)
    setPinMode(null)
    setVehicle(null)
    setVehicleModelId(null)
    setYadakConditions([])
    setConditionsTouched(false)
    setCondition(null)
    setTiming("immediate")
    setRoute(null)
    setRouteLoading(false)
    setVehicleValue(null)
    setNeedsInspection(null)
    setSelectedAddOns(null)
    setQuoteCategoryId(null)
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
    setVehicleModelId(null)
    setYadakConditions([])
    setConditionsTouched(false)
    setCondition(null)
    setVehicleValue(null)
    setNeedsInspection(null)
    setSelectedAddOns(null)
  }

  const canContinue = (() => {
    if (step === "location") {
      return Boolean(origin && (!model?.needsDestination || destination) && !routeLoading)
    }
    if (step === "vehicle") return Boolean(vehicle)
    /*
     * بدون مدل دقیق، گروه تعرفه قابل تعیین نیست و ما عمداً حدس نمی‌زنیم؛
     * پس این قدم بدون انتخاب رد نمی‌شود.
     */
    if (step === "vehicle-model") return Boolean(vehicleModelId)
    if (step === "condition") return Boolean(condition)
    if (step === "value") return Boolean(vehicleValue)
    if (step === "inspection") return needsInspection !== null
    return true
  })()

  // لینک‌های سئو — اتصال برآوردگر به صفحات مسیر، سرویس و محتوا
  const matchedRoute = useMemo(() => {
    if (!origin || !destination) return null
    return (
      transportRoutes.find((r) => r.slug === `${origin.cityId}-${destination.cityId}`) ??
      null
    )
  }, [origin, destination])

  /*
   * پیام واتساپ — همان داده‌ای که مشتری روی صفحه می‌بیند، نه عدد دیگری.
   * بارنامه و بیمه‌نامه فقط وقتی ذکر می‌شود که سفر واقعاً بین‌شهری باشد.
   */
  const whatsappHref = useMemo(() => {
    const cur = config.general.currency
    const lines = ["سلام، برای درخواست سرویس پیام می‌دهم:"]
    if (model) lines.push(`سرویس: ${model.title}`)
    if (origin) {
      lines.push(`${model?.needsDestination ? "مبدأ" : "محل خودرو"}: ${origin.name}`)
      if (origin.detail) lines.push(`نشانی دقیق مبدأ: ${origin.detail}`)
      lines.push(`مختصات مبدأ: ${origin.lat.toFixed(5)},${origin.lon.toFixed(5)}`)
    }
    if (destination && model?.needsDestination) {
      lines.push(`مقصد: ${destination.name}`)
      if (destination.detail) lines.push(`نشانی دقیق مقصد: ${destination.detail}`)
      lines.push(
        `مختصات مقصد: ${destination.lat.toFixed(5)},${destination.lon.toFixed(5)}`,
      )
    }
    if (tripScope) lines.push(`نوع سفر: ${TRIP_SCOPE_LABELS[tripScope]}`)
    if (route && model?.needsDestination) {
      lines.push(
        `مسافت: حدود ${faNum(route.distanceKm)} کیلومتر (${route.approximate ? "تقریبی" : "مسیر واقعی"})`,
      )
    }
    if (estimate?.vehicleModel) {
      lines.push(`خودرو: ${estimate.vehicleModel.brand} ${estimate.vehicleModel.model}`)
    }
    if (estimate?.quote) {
      lines.push(`وضعیت قیمت: توافقی — ${estimate.quote.title}`)
    }
    const v = VEHICLE_OPTIONS.find((o) => o.id === vehicle)
    if (v) lines.push(`نوع خودرو: ${v.label}`)
    const c = CONDITION_OPTIONS.find((o) => o.id === condition)
    if (c) lines.push(`وضعیت: ${c.label}`)
    if (docsEligible && vehicleValue) {
      const val = VALUE_OPTIONS.find((o) => o.value === vehicleValue)
      if (val) lines.push(`ارزش تقریبی خودرو (برای بارنامه و بیمه‌نامه): ${val.label}`)
    }
    if (needsInspection) {
      const it = config.inspection.types.find((t) => t.id === inspectionType)
      lines.push(`کارشناسی در محل: ${it?.label ?? "دارد"}`)
      const seller = SELLER_OPTIONS.find((o) => o.id === sellerType)
      if (seller) lines.push(`محل تحویل: ${seller.label}`)
      if (writtenReport) lines.push("گزارش مکتوب: دارد")
      if (priorityInspection) lines.push("کارشناسی فوری: بله")
    }
    if (estimate && !estimate.quote && step === "result") {
      for (const addOn of estimate.appliedAddOns) {
        lines.push(`${addOn.title}: ${faNum(addOn.amount)} ${cur}`)
      }
      const docs = estimate.layers.find((l) => l.id === "document-fees")
      if (docs && docs.amount > 0) {
        lines.push(`بارنامه و بیمه‌نامه: ${faNum(docs.amount)} ${cur}`)
      }
      lines.push(
        `قیمت مورد انتظار: ${faNum(estimate.expectedPrice)} ${cur}`,
        `بازه احتمالی: ${faNum(estimate.minEstimatedPrice)} تا ${faNum(estimate.maxEstimatedPrice)} ${cur}`,
      )
      if (estimate.tehranCap?.applied) {
        lines.push(`(سقف برآورد داخل تهران: ${faNum(estimate.tehranCap.cap)} ${cur})`)
      }
      lines.push("این مبلغ برآورد آنلاین است؛ لطفاً قیمت نهایی را تأیید کنید.")
    }
    return waLink(lines.join("\n"))
  }, [
    model,
    origin,
    destination,
    tripScope,
    route,
    vehicle,
    condition,
    docsEligible,
    vehicleValue,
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
    /* انتخاب سرویس: دسته اصلی و زیرمجموعه */
    const serviceCategories = categoriesWithServices(visibleServices(config.services))
    const activeCategory = findServiceCategory(categoryId)
    const activeSubgroup = findServiceSubgroup(subgroupId)
    const serviceTree = activeCategory
      ? buildServiceTree(config.services, activeCategory.id)
      : []
    const subgroupServices = activeSubgroup
      ? servicesInSubgroup(config.services, activeSubgroup.id)
      : []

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

        {/* انتخاب سرویس: دسته اصلی و زیرمجموعه */}
        {!activeCategory ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {serviceCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategoryId(c.id)
                  setSubgroupId(null)
                }}
                className="rounded-3xl border border-primary-700 bg-primary-800 p-4 text-start transition hover:border-accent-500/50 hover:shadow-raised active:scale-[0.99]"
              >
                <span className="text-sm font-black text-surface">{c.title}</span>
                <span className="mt-1.5 block text-xs leading-6 text-primary-300">
                  {c.description}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  activeSubgroup ? setSubgroupId(null) : setCategoryId(null)
                }
                className="flex min-h-11 items-center gap-1.5 rounded-2xl border border-primary-700 bg-primary-900 px-3 py-2 text-xs font-bold text-primary-300 transition hover:text-surface"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                بازگشت
              </button>
              <span className="text-xs font-bold text-primary-300">
                {activeSubgroup ? activeSubgroup.title : activeCategory.title}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {activeSubgroup
                ? subgroupServices.map((s) => (
                    <ServiceCard
                      key={s.id}
                      service={s}
                      onPick={() => startService(s.id)}
                    />
                  ))
                : serviceTree.map((node) =>
                    node.kind === "service" ? (
                      <ServiceCard
                        key={node.service.id}
                        service={node.service}
                        onPick={() => startService(node.service.id)}
                      />
                    ) : (
                      <button
                        key={node.subgroup.id}
                        type="button"
                        onClick={() => setSubgroupId(node.subgroup.id)}
                        className="rounded-3xl border border-primary-700 bg-primary-800 p-4 text-start transition hover:border-accent-500/50 hover:shadow-raised active:scale-[0.99]"
                      >
                        <span className="text-sm font-black text-surface">
                          {node.subgroup.title}
                        </span>
                        <span className="mt-1.5 block text-xs leading-6 text-primary-300">
                          {node.services.map((s) => s.title).join(" • ")}
                        </span>
                      </button>
                    ),
                  )}
            </div>
          </div>
        )}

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
            <p className="mt-1.5 text-xs leading-6 text-primary-300">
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
          <p className="text-xs font-bold text-primary-300">برآورد قیمت</p>
          <h3 className="text-base font-black text-surface">{model?.title}</h3>
        </div>
        <button
          type="button"
          onClick={reset}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-primary-600 px-4 text-xs font-bold text-primary-300 transition hover:text-surface"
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
                i === stepIndex ? "text-accent-100" : "text-primary-300"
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
              if (p.lat !== origin?.lat || p.lon !== origin?.lon) setPinMode(null)
            }}
            onClear={() => setOrigin(null)}
            onPinRequest={() => setPinMode(pinMode === "origin" ? null : "origin")}
            pinActive={pinMode === "origin"}
          />
          {model.needsDestination ? (
            <LocationPicker
              label="مقصد"
              value={destination}
              onChange={(p) => {
                setDestination(p)
                if (p.lat !== destination?.lat || p.lon !== destination?.lon) {
                  setPinMode(null)
                }
              }}
              onClear={() => setDestination(null)}
              near={origin ? { lat: origin.lat, lon: origin.lon } : null}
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
            <p className="flex items-center gap-2 text-xs font-bold text-primary-300">
              <LoaderCircle
                className="h-4 w-4 animate-spin text-accent-500"
                aria-hidden="true"
              />
              در حال محاسبه مسیر واقعی رانندگی…
            </p>
          ) : route && model.needsDestination ? (
            <div className="space-y-1.5" aria-live="polite">
              <p className="flex flex-wrap items-center gap-2 text-xs font-bold text-primary-300">
                <Ruler className="h-4 w-4 text-accent-500" aria-hidden="true" />
                {route.approximate ? "مسافت تقریبی" : "مسافت جاده‌ای"}: حدود{" "}
                {faNum(route.distanceKm)} کیلومتر
                <span
                  className={`rounded-full px-2 py-0.5 text-2xs ${
                    route.approximate
                      ? "bg-accent-500/15 text-accent-100"
                      : "bg-success-600/15 text-success-100"
                  }`}
                >
                  {routeSourceLabel(route)}
                </span>
              </p>
              {tripScope ? (
                <p className="text-xs font-bold text-primary-300">
                  نوع سفر:{" "}
                  <span className="text-surface">{TRIP_SCOPE_LABELS[tripScope]}</span>
                </p>
              ) : null}
            </div>
          ) : null}
          {serviceId === "intercity" && tripScope && tripScope !== "intercity" ? (
            <p className="flex items-start gap-2 rounded-2xl border border-accent-500/30 bg-accent-500/10 p-3 text-xs leading-6 text-accent-100">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              مبدأ و مقصد انتخابی در یک شهر هستند؛ برآورد به‌صورت سفر{" "}
              {TRIP_SCOPE_LABELS[tripScope]} محاسبه می‌شود و بارنامه و بیمه‌نامه بین‌شهری
              ندارد.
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

      {step === "vehicle-model" ? (
        <VehiclePicker
          vehicles={config.yadakKesh.vehicles}
          groups={config.yadakKesh.groups}
          value={vehicleModelId}
          onChange={setVehicleModelId}
          currency={config.general.currency}
        />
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

      {step === "conditions" ? (
        <div className="animate-step-in space-y-2.5">
          <p className="flex items-start gap-2 text-xs leading-6 text-primary-300">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
              aria-hidden="true"
            />
            فقط شرایطی را تیک بزنید که واقعاً وجود دارد. هر تیک، درصدی از «ورودی گروه +
            هزینه مسیر» است — نه از کل فاکتور.
          </p>
          {yadakConditionRows.map((row) => {
            const on = yadakConditions.includes(row.id)
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => toggleYadakCondition(row.id)}
                aria-pressed={on ? "true" : "false"}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-start transition active:scale-[0.99] ${
                  on
                    ? "border-accent-500 bg-accent-500/10"
                    : "border-primary-600 bg-primary-800 hover:border-primary-500"
                }`}
              >
                <span>
                  <span
                    className={`block text-sm font-black ${on ? "text-accent-100" : "text-surface"}`}
                  >
                    {row.mode === "quote" ? `${row.label} — نیازمند استعلام` : row.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-5 text-primary-300">
                    {row.printedText}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-2xs font-black ${
                    on
                      ? "bg-accent-500 text-primary-950"
                      : "bg-primary-700 text-primary-300"
                  }`}
                >
                  {row.mode === "quote" ? "توافقی" : `${faNum(row.percent)}٪`}
                </span>
              </button>
            )
          })}
        </div>
      ) : null}

      {step === "value" ? (
        <div className="animate-step-in space-y-3">
          <p className="flex items-start gap-2 text-xs leading-6 text-primary-300">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
              aria-hidden="true"
            />
            <span>
              این سفر بین‌شهری است. برای حمل جاده‌ای بین‌شهری، <b>بارنامه</b> (سند رسمی
              حمل که مسیر و محموله را ثبت می‌کند) و <b>بیمه‌نامه حمل</b> (پوشش خسارت
              احتمالی در طول مسیر، طبق شرایط بیمه‌نامه صادرشده) برای هر سفر صادر می‌شود؛
              این ردیف الزامی است و گزینه انتخابی نیست. مبلغ آن از ارزش تقریبی خودرو حساب
              می‌شود. سفرهای داخل شهر این هزینه را ندارند.
            </span>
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
          {needsInspection === true ? (
            <p className="flex items-start gap-2 rounded-2xl border border-success-600/30 bg-success-600/10 p-3 text-xs leading-6 text-success-100/90">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              کارمزد کارشناسی خودرو {faNum(INSPECTION_FLAT_FEE)} {config.general.currency}{" "}
              است — نرخ ثابت در هر مسافت و هر شرایطی. اعزام کارشناس، گزارش تصویری و گزارش
              کتبی داخل همین مبلغ است.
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
                hint="نسخه‌ی رسمی قابل ارائه به فروشنده — بدون هزینه اضافه"
                onClick={() => setWrittenReport(!writtenReport)}
              />
              <OptionCard
                selected={priorityInspection}
                label="کارشناسی فوری"
                hint="اعزام در اولین نوبت آزاد — بدون هزینه اضافه"
                onClick={() => setPriorityInspection(!priorityInspection)}
              />
            </div>
          </div>
        </div>
      ) : null}

      {step === "addons" ? (
        <div className="animate-step-in space-y-3">
          <p className="text-sm font-black text-surface">
            خدمات اختیاری کنار {model?.title ?? "یدک‌کش"}
          </p>
          <p className="flex items-start gap-2 text-xs leading-6 text-primary-300">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
              aria-hidden="true"
            />
            هر خدمت اختیاری مبلغ ��ابت خودش را دارد. با یک لمس روشن یا خاموشش کنید.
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
            <p className="text-xs leading-6 text-primary-300">
              هیچ خدمت اختیاری انتخاب نشده است؛ فقط هزینه {model?.title ?? "حمل"} حساب
              می‌شود.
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
            <p className="flex items-start gap-2 text-xs leading-6 text-primary-300">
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
                <p className="mt-1.5 text-2xs font-bold text-primary-300">
                  {route.approximate ? "مسافت تقریبی" : "مسافت جاده‌ای"}
                </p>
                <p className="text-sm font-black text-surface">
                  {faNum(route.distanceKm)} کیلومتر
                </p>
                <p className="mt-0.5 text-2xs leading-4 text-primary-300">
                  {route.approximate ? "مسیریاب در دسترس نبود" : "مسیر واقعی"}
                </p>
              </div>
            ) : null}
            {model.needsDestination ? (
              <div className="rounded-2xl border border-primary-700 bg-primary-800 p-3.5">
                <Clock className="h-4 w-4 text-accent-500" aria-hidden="true" />
                <p className="mt-1.5 text-2xs font-bold text-primary-300">مدت حمل</p>
                <p className="text-sm font-black text-surface">
                  {formatDurationFa(route?.drivingMinutes ?? estimate.travelMinutes)}
                </p>
              </div>
            ) : null}
            {origin ? (
              <div className="rounded-2xl border border-primary-700 bg-primary-800 p-3.5">
                <Timer className="h-4 w-4 text-accent-500" aria-hidden="true" />
                <p className="mt-1.5 text-2xs font-bold text-primary-300">
                  رسیدن امدادگر
                </p>
                <p className="text-sm font-black text-surface">
                  حدود {formatDurationFa(estimate.etaMinutes)}
                </p>
              </div>
            ) : null}
            <div className="rounded-2xl border border-primary-700 bg-primary-800 p-3.5">
              <MapPin className="h-4 w-4 text-accent-500" aria-hidden="true" />
              <p className="mt-1.5 text-2xs font-bold text-primary-300">سرویس</p>
              <p className="text-sm font-black text-surface">{model.title}</p>
              {tripScope ? (
                <p className="mt-0.5 text-2xs leading-4 text-primary-300">
                  {TRIP_SCOPE_LABELS[tripScope]}
                </p>
              ) : null}
            </div>
          </div>

          {/* قیمت توافقی — هرگز عدد ساختگی، هرگز سقوط به گروه چهارم */}
          {estimate.quote ? (
            <div className="space-y-3 rounded-3xl border border-accent-500/40 bg-accent-500/10 p-4">
              <p className="text-xs font-bold text-accent-100/80">
                خودرو:{" "}
                {estimate.vehicleModel
                  ? `${estimate.vehicleModel.brand} ${estimate.vehicleModel.model}`
                  : "انتخاب‌نشده"}
              </p>
              <p className="text-lg font-black text-accent-100">وضعیت قیمت: توافقی</p>
              <p className="text-sm font-black text-surface">{estimate.quote.title}</p>
              <p className="text-xs leading-6 text-accent-100/90">
                {estimate.quote.message}
              </p>
              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                <CallButton size="lg" showNumber className="w-full sm:w-auto" />
                <WhatsAppButton
                  size="lg"
                  variant="soft"
                  className="w-full sm:w-auto"
                  href={whatsappHref}
                />
              </div>
            </div>
          ) : null}

          {/*
            مبنای تعرفه — هر عدد این کارت به یک ردیف نرخ‌نامه وصل است و
            مستقیم از لایه‌های موتور قیمت خوانده می‌شود، نه دوباره حساب
            می‌شود؛ پس فرمول نمایشی همیشه برابر محاسبه واقعی است.
          */}
          {estimate.tariffGroup && !estimate.quote ? (
            <div className="overflow-hidden rounded-3xl border border-accent-500/25 bg-accent-500/5">
              <div className="space-y-2 p-4 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-primary-300">نوع خودرو</span>
                  <span className="font-black text-surface">
                    {estimate.vehicleModel
                      ? `${estimate.vehicleModel.brand} ${estimate.vehicleModel.model}`
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-primary-300">مسافت واقعی</span>
                  <span className="ltr-numbers font-black text-surface">
                    {faNum(estimate.billedDistanceKm ?? 0)} کیلومتر
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-primary-300">هزینه اعزام</span>
                  <span className="ltr-numbers font-black text-surface">
                    {faNum(estimate.tariffGroup.entryFee)} {config.general.currency}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-primary-300">
                    هزینه مسافت ({faNum(estimate.billedDistanceKm ?? 0)} ×{" "}
                    {faNum(estimate.tariffGroup.perKm)})
                  </span>
                  <span className="ltr-numbers font-black text-surface">
                    {faNum(layerAmount("yadak-distance"))} {config.general.currency}
                  </span>
                </div>
                {layerAmount("yadak-conditions") > 0 ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-primary-300">
                      اضافه‌بهای شرایط خاص
                    </span>
                    <span className="ltr-numbers font-black text-surface">
                      {faNum(layerAmount("yadak-conditions"))} {config.general.currency}
                    </span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-3 border-t border-primary-700/60 pt-2">
                  <span className="font-bold text-primary-300">هزینه حمل</span>
                  <span className="ltr-numbers font-black text-surface">
                    {faNum(estimate.transportTotal)} {config.general.currency}
                  </span>
                </div>
                {estimate.addOnTotal > 0 ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-primary-300">کارشناسی خودرو</span>
                    <span className="ltr-numbers font-black text-surface">
                      {faNum(estimate.addOnTotal)} {config.general.currency}
                    </span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-3 border-t border-primary-700/60 pt-2">
                  <span className="font-bold text-accent-100">مبلغ برآورد</span>
                  <span className="ltr-numbers font-black text-accent-100">
                    {faNum(estimate.expectedPrice)} {config.general.currency}
                  </span>
                </div>
              </div>
              <p className="border-t border-primary-700/60 bg-primary-900/40 px-4 py-2.5 text-[11px] leading-5 text-primary-300">
                این مبلغ برآورد اولیه است؛ مبلغ نهایی پس از تأیید مسیر و شرایط خودرو اعلام
                می‌شود.
              </p>
            </div>
          ) : null}

          {/* ریز صورت‌حساب — آموزش به مشتری، نه فقط یک عدد */}
          {estimate.quote ? null : (
            <div className="overflow-hidden rounded-3xl border border-primary-700 bg-primary-800">
              <div className="space-y-2.5 p-4">
                {customerLayers(estimate.layers).map((layer) => (
                  <div
                    key={layer.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-medium text-primary-300">{layer.label}</span>
                    <span className="ltr-numbers font-bold text-surface">
                      {faNum(layer.amount)} {config.general.currency}
                    </span>
                  </div>
                ))}
                {estimate.inspectionTotal > 0 ||
                (estimate.usedYadakEngine && estimate.addOnTotal > 0) ? (
                  <div className="mt-1 space-y-2 rounded-2xl border border-accent-500/25 bg-accent-500/5 p-3">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-bold text-primary-300">سهم حمل</span>
                      <span className="ltr-numbers font-black text-surface">
                        {faNum(estimate.transportTotal)} {config.general.currency}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-bold text-primary-300">
                        {estimate.usedYadakEngine ? "سهم خدمات افزودنی" : "سهم کارشناسی"}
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
                    {estimate.inspectionSummary.length > 0 ? (
                      <ul className="space-y-1 border-t border-primary-700/60 pt-2">
                        {estimate.inspectionSummary.map((line) => (
                          <li key={line} className="text-2xs leading-5 text-primary-300">
                            {line}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
                {estimate.minChargeApplied && !estimate.usedYadakEngine ? (
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-primary-300">
                      حداقل تعرفه سرویس
                    </span>
                    <span className="ltr-numbers font-bold text-surface">
                      {faNum(model.minPrice)} {config.general.currency}
                    </span>
                  </div>
                ) : null}
              </div>
              <div className="border-t border-primary-700 bg-primary-900/60 p-4">
                <p className="text-xs font-bold text-primary-300">قیمت مورد انتظار</p>
                <p className="mt-1 text-2xl font-black text-accent-100">
                  {faNum(estimate.expectedPrice)}{" "}
                  <span className="text-sm font-bold">{config.general.currency}</span>
                </p>
                <p className="mt-2 text-xs font-bold text-primary-300">
                  بازه احتمالی: {faNum(estimate.minEstimatedPrice)} تا{" "}
                  {faNum(estimate.maxEstimatedPrice)} {config.general.currency}
                </p>
                {estimate.tehranCap?.applied ? (
                  <p className="mt-2 rounded-xl bg-success-600/10 px-3 py-2 text-xs leading-6 text-success-100">
                    هزینه حمل داخل شهر تهران حداکثر {faNum(TEHRAN_LOCAL_PRICE_CAP)}{" "}
                    {config.general.currency} اعلام می‌شود
                    {estimate.inspectionTotal > 0 ||
                    (estimate.usedYadakEngine && estimate.addOnTotal > 0)
                      ? "؛ خدمات جداگانه (مثل کارشناسی) جدا از این سقف است."
                      : "."}
                  </p>
                ) : null}
                {route?.approximate && model.needsDestination ? (
                  <p className="mt-2 text-xs leading-6 text-accent-100">
                    مسافت این برآورد تقریبی است (مسیریاب در دسترس نبود)؛ مبلغ پس از بررسی
                    مسیر واقعی تأیید می‌شود.
                  </p>
                ) : null}
              </div>
            </div>
          )}

          <p className="flex items-start gap-2 rounded-2xl border border-primary-700 bg-primary-900/50 p-3.5 text-xs leading-6 text-primary-300">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
              aria-hidden="true"
            />
            این مبلغ، برآوردی بر اساس مسیر و مشخصات انتخابی شماست. قیمت نهایی پیش از اعزام
            توسط کارشناس سیروان تأیید می‌شود.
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
                className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-300 transition hover:border-accent-500/50 hover:text-surface"
              >
                صفحه مسیر {matchedRoute.title}
              </Link>
            ) : null}
            <Link
              href={model.href}
              className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-300 transition hover:border-accent-500/50 hover:text-surface"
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
              className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-300 transition hover:border-accent-500/50 hover:text-surface"
            >
              تعرفه‌های کامل
            </Link>
            <Link
              href="/coverage/"
              className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-300 transition hover:border-accent-500/50 hover:text-surface"
            >
              مناطق تحت پوشش
            </Link>
            <Link
              href="/blog/hazine-kafi-khodrobar/"
              className="rounded-full border border-primary-600 px-4 py-2 text-xs font-bold text-primary-300 transition hover:border-accent-500/50 hover:text-surface"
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
            className="flex min-h-12 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-primary-300 transition hover:text-surface"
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
            className="flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-primary-300 transition hover:text-surface"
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
