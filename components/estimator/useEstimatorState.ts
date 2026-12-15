/**
 * components/estimator/useEstimatorState.ts — تمام وضعیت، مقادیر مشتق و کنترل‌گرهای فرم برآورد
 * ═══════════════════════════════════════════════════════════════════════════
 * Estimator.tsx فقط نمایش است؛ هیچ عددی اینجا هاردکد نمی‌شود و همه
 * محاسبات از موتور قیمت و پیکربندی زنده می‌آید.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { usePricingConfig } from "@/lib/use-pricing-config"
import { estimate as calculateEstimate, isNightTime } from "@/pricing/engine"
import { documentFeesApply } from "@/pricing/document-fees"
import { servicesInCategory, serviceSubgroupOf } from "@/pricing/service-tree"
import { findService, supportsInspection, visibleServices } from "@/pricing/services"
import { isYadakNight, usesYadakEngine } from "@/pricing/yadak"
import { classifyTrip, TRIP_SCOPE_LABELS, type TripScope } from "@/pricing/trip-scope"
import { findSpecialVehicle, visibleSpecialVehicles } from "@/pricing/special-vehicles"
import type {
  ConditionId,
  InspectionTypeId,
  SellerTypeId,
  ServiceDefinition,
  TimingId,
  VehicleTypeId,
} from "@/pricing/types"
import { describePoint, type LocationPoint } from "@/lib/locations"
import { reverseGeocodeName } from "@/lib/geocoding"
import { getDrivingRoute, type RouteResult } from "@/lib/routing"
import { routes as transportRoutes } from "@/content/routes"
import { waLink } from "@/config/site"
import { CONDITION_OPTIONS, SELLER_OPTIONS, VALUE_OPTIONS, VEHICLE_OPTIONS } from "./presets"

export type EstimatorMode = "transport" | "roadside" | "special"
export type PinKind = "origin" | "destination"

const DEFAULT_SERVICE_ID = "kafi"
const EXPERT_SERVICE_ID = "expert-flatbed"
/** ارزش پیش‌فرض خودرو وقتی بارنامه و بیمه‌نامه فعال می‌شود */
const DEFAULT_VEHICLE_VALUE = 800_000_000

const faNum = (n: number) => n.toLocaleString("fa-IR")

/** «کفی» اگر قابل نمایش است، وگرنه اولین سرویس قابل نمایش حمل */
function resolveDefaultServiceId(services: ServiceDefinition[]): string {
  if (visibleServices(services).some((s) => s.id === DEFAULT_SERVICE_ID)) return DEFAULT_SERVICE_ID
  return servicesInCategory(services, "transport")[0]?.id ?? DEFAULT_SERVICE_ID
}

export function useEstimatorState() {
  const config = usePricingConfig()
  const specialCategories = visibleSpecialVehicles(config.specialVehicles)

  const [mode, setMode] = useState<EstimatorMode>("transport")
  const [serviceId, setServiceId] = useState<string>(() => resolveDefaultServiceId(config.services))
  const [quoteCategoryId, setQuoteCategoryId] = useState<string | null>(
    () => specialCategories[0]?.id ?? null,
  )
  const [showAdvisor, setShowAdvisor] = useState(false)
  const [advisorReason, setAdvisorReason] = useState<string | null>(null)

  const [origin, setOrigin] = useState<LocationPoint | null>(null)
  const [destination, setDestination] = useState<LocationPoint | null>(null)
  const [pinMode, setPinMode] = useState<PinKind | null>(null)
  const [showMap, setShowMap] = useState(false)

  const [vehicle, setVehicle] = useState<VehicleTypeId>("sedan")
  const [vehicleModelId, setVehicleModelId] = useState<string | null>(null)
  const [yadakConditions, setYadakConditions] = useState<string[]>([])
  const [conditionsTouched, setConditionsTouched] = useState(false)
  const [condition, setCondition] = useState<ConditionId>("running")
  const [timing, setTiming] = useState<TimingId>("immediate")

  const [vehicleValue, setVehicleValue] = useState<number | null>(null)
  const [needsInspection, setNeedsInspection] = useState(false)
  const [inspectionType, setInspectionType] = useState<InspectionTypeId>("used")
  const [sellerType, setSellerType] = useState<SellerTypeId>("dealer")
  const [writtenReport, setWrittenReport] = useState(true)
  const [priorityInspection, setPriorityInspection] = useState(false)
  /** null = کاربر دست نزده؛ پیش‌فرض پیکربندی حاکم است */
  const [selectedAddOns, setSelectedAddOns] = useState<string[] | null>(null)

  const [route, setRoute] = useState<RouteResult | null>(null)
  const [routeLoading, setRouteLoading] = useState(false)

  /* ────────── سرویس‌ها ────────── */
  const model: ServiceDefinition | null = findService(config.services, serviceId) ?? null
  const transportServices = useMemo(() => servicesInCategory(config.services, "transport"), [config.services])
  /* کفی و یدک‌کش (زیرمجموعه «حمل» امداد) در فهرست حمل نشان داده می‌شوند */
  const roadsideServices = useMemo(
    () => servicesInCategory(config.services, "roadside").filter((s) => serviceSubgroupOf(s)?.categoryId !== "roadside"),
    [config.services],
  )
  const quoteCategory = findSpecialVehicle(config.specialVehicles, quoteCategoryId) ?? null

  /* اگر سرویس انتخاب‌شده در پیکربندی تازه حذف/پنهان شد، به پیش‌فرض برمی‌گردیم */
  useEffect(() => {
    if (!model || !model.visible) setServiceId(resolveDefaultServiceId(config.services))
  }, [model, config.services])

  /* ────────── دامنه سفر (فقط از مختصات) ────────── */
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

  const usesYadak = usesYadakEngine(serviceId, config.yadakKesh, tripScope)
  const docsEligible = documentFeesApply(config.documentFees, model, intercity)
  const inspectionStep = supportsInspection(model) && config.inspection.enabled

  const yadakAddOns = useMemo(
    () =>
      usesYadak
        ? config.yadakKesh.addOns.filter((a) => a.enabled && !(inspectionStep && a.id === "expert-inspection"))
        : [],
    [usesYadak, config.yadakKesh, inspectionStep],
  )
  const activeAddOns = useMemo(
    () => selectedAddOns ?? yadakAddOns.filter((a) => a.defaultSelected).map((a) => a.id),
    [selectedAddOns, yadakAddOns],
  )
  const toggleAddOn = (id: string) =>
    setSelectedAddOns(activeAddOns.includes(id) ? activeAddOns.filter((x) => x !== id) : [...activeAddOns, id])

  const yadakConditionRows = useMemo(
    () => (usesYadak ? config.yadakKesh.specialConditions.filter((row) => row.enabled) : []),
    [usesYadak, config.yadakKesh],
  )

  /* ────────── زمان ────────── */
  const night = usesYadak ? isYadakNight(config.yadakKesh) : isNightTime(config)
  const nightWindow = usesYadak
    ? { from: config.yadakKesh.nightFromHour, to: config.yadakKesh.nightToHour }
    : { from: config.general.nightFromHour, to: config.general.nightToHour }
  // آخر هفته‌ی ایران: پنج‌شنبه و جمعه
  const weekend = [4, 5].includes(new Date().getDay())

  /* ────────── اثرهای جانبی ────────── */
  useEffect(() => {
    setVehicleValue((prev) => (docsEligible ? (prev ?? DEFAULT_VEHICLE_VALUE) : null))
  }, [docsEligible])

  useEffect(() => {
    setNeedsInspection(serviceId === EXPERT_SERVICE_ID)
  }, [serviceId])

  /* ساعت شبانه را از پیش تیک می‌زنیم، اختیار نهایی با مشتری است */
  useEffect(() => {
    if (!usesYadak || conditionsTouched) return
    setYadakConditions(night ? ["night"] : [])
  }, [usesYadak, night, conditionsTouched])

  const toggleYadakCondition = (id: string) => {
    setConditionsTouched(true)
    setYadakConditions((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }
  const cond = useCallback((id: string) => usesYadak && yadakConditions.includes(id), [usesYadak, yadakConditions])

  /* مسیر — پاسخ دیررسیده یک درخواست قبلی، مسیر تازه را بازنویسی نمی‌کند */
  const routeSeq = useRef(0)
  useEffect(() => {
    if (!model?.needsDestination || oLat == null || oLon == null || dLat == null || dLon == null) {
      routeSeq.current++
      setRoute(null)
      setRouteLoading(false)
      return
    }
    const seq = ++routeSeq.current
    setRouteLoading(true)
    getDrivingRoute({ lat: oLat, lon: oLon }, { lat: dLat, lon: dLon })
      .then((r) => { if (seq === routeSeq.current) setRoute(r) })
      .catch(() => { if (seq === routeSeq.current) setRoute(null) })
      .finally(() => { if (seq === routeSeq.current) setRouteLoading(false) })
  }, [model?.needsDestination, oLat, oLon, dLat, dLon])

  /* وقتی نقاط لازم کامل شد نقشه را یک‌بار باز می‌کنیم؛ اگر کاربر آن را بست، تا تغییر مبدأ/مقصد بسته می‌ماند */
  const endpointsReady = Boolean(origin && (!model?.needsDestination || destination))
  const endpointKey = endpointsReady
    ? `${oLat},${oLon}|${model?.needsDestination ? `${dLat},${dLon}` : ""}`
    : null
  const autoOpenedRef = useRef<string | null>(null)
  useEffect(() => {
    if (!endpointKey) {
      autoOpenedRef.current = null
      return
    }
    if (autoOpenedRef.current === endpointKey) return
    autoOpenedRef.current = endpointKey
    setShowMap(true)
  }, [endpointKey])

  /* ────────── برآورد ────────── */
  const estimate = useMemo(() => {
    if (!model) return null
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
      night: usesYadak ? cond("night") : night,
      badWeather: cond("weather"),
      heavyTraffic: cond("traffic"),
      mountainRoad: cond("mountain"),
      cargoLoad: cond("cargo"),
      distanceIsMeasured: route?.source === "online",
      weekend,
      vehicleValue: docsEligible ? vehicleValue : null,
      needsInspection,
      selectedAddOns: usesYadak ? activeAddOns : undefined,
      inspectionType,
      sellerType,
      writtenReport,
      priorityInspection,
    })
  }, [config, serviceId, model, route, intercity, tripScope, origin, destination, vehicle, vehicleModelId, condition, timing, usesYadak, cond, night, weekend, docsEligible, vehicleValue, needsInspection, activeAddOns, inspectionType, sellerType, writtenReport, priorityInspection])

  /* سرویس‌های امدادی با تعرفه ثابت (بدون مقصد) با همان یک انتخاب قیمت اعزام را نشان می‌دهند */
  const missingPrompt: string | null = !model
    ? "ابتدا سرویس را انتخاب کنید"
    : model.needsDestination && !origin
      ? "مبدأ را مشخص کنید"
      : model.needsDestination && !destination
        ? "مقصد را مشخص کنید"
        : routeLoading
          ? "در حال محاسبه مسیر…"
          : usesYadak && !vehicleModelId
            ? "مدل خودرو را انتخاب کنید"
            : null
  const isReady = missingPrompt === null

  const matchedRoute = useMemo(() => {
    if (!origin || !destination) return null
    return transportRoutes.find((r) => r.slug === `${origin.cityId}-${destination.cityId}`) ?? null
  }, [origin, destination])

  /* پیام واتساپ — همان داده‌ای که مشتری روی صفحه می‌بیند */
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
      lines.push(`مختصات مقصد: ${destination.lat.toFixed(5)},${destination.lon.toFixed(5)}`)
    }
    if (tripScope) lines.push(`نوع سفر: ${TRIP_SCOPE_LABELS[tripScope]}`)
    if (route && model?.needsDestination) {
      lines.push(`مسافت: حدود ${faNum(route.distanceKm)} کیلومتر (${route.approximate ? "تقریبی" : "مسیر واقعی"})`)
    }
    if (estimate?.vehicleModel) lines.push(`خودرو: ${estimate.vehicleModel.brand} ${estimate.vehicleModel.model}`)
    if (estimate?.quote) lines.push(`وضعیت قیمت: توافقی — ${estimate.quote.title}`)
    const v = VEHICLE_OPTIONS.find((o) => o.id === vehicle)
    if (v && !usesYadak) lines.push(`نوع خودرو: ${v.label}`)
    const c = CONDITION_OPTIONS.find((o) => o.id === condition)
    if (c && model?.needsCondition) lines.push(`وضعیت: ${c.label}`)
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
    if (estimate && !estimate.quote && isReady) {
      for (const addOn of estimate.appliedAddOns) lines.push(`${addOn.title}: ${faNum(addOn.amount)} ${cur}`)
      const docs = estimate.layers.find((l) => l.id === "document-fees")
      if (docs && docs.amount > 0) lines.push(`بارنامه و بیمه‌نامه: ${faNum(docs.amount)} ${cur}`)
      lines.push(
        `قیمت مورد انتظار: ${faNum(estimate.expectedPrice)} ${cur}`,
        `بازه احتمالی: ${faNum(estimate.minEstimatedPrice)} تا ${faNum(estimate.maxEstimatedPrice)} ${cur}`,
      )
      if (estimate.tehranCap?.applied) lines.push(`(سقف برآورد داخل تهران: ${faNum(estimate.tehranCap.cap)} ${cur})`)
      lines.push("این مبلغ برآورد آنلاین است؛ لطفاً قیمت نهایی را تأیید کنید.")
    }
    return waLink(lines.join("\n"))
  }, [config, model, origin, destination, tripScope, route, estimate, vehicle, usesYadak, condition, docsEligible, vehicleValue, needsInspection, inspectionType, sellerType, writtenReport, priorityInspection, isReady])

  const summaryNote: string | null = useMemo(() => {
    if (!model) return null
    const parts: string[] = [model.title]
    if (tripScope) parts.push(TRIP_SCOPE_LABELS[tripScope])
    if (route && model.needsDestination) {
      parts.push(`حدود ${faNum(route.distanceKm)} کیلومتر${route.approximate ? " (تقریبی)" : ""}`)
    }
    const vehicleLabel = estimate?.vehicleModel
      ? `${estimate.vehicleModel.brand} ${estimate.vehicleModel.model}`.trim()
      : !usesYadak
        ? (VEHICLE_OPTIONS.find((o) => o.id === vehicle)?.label ?? null)
        : null
    if (vehicleLabel) parts.push(`خودرو: ${vehicleLabel}`)
    if (model.needsCondition) {
      const c = CONDITION_OPTIONS.find((o) => o.id === condition)
      if (c) parts.push(`وضعیت: ${c.label}`)
    }
    if (usesYadak ? cond("night") : night) parts.push("ساعت شبانه")
    if (weekend) parts.push("آخر هفته")
    if (isReady && estimate && !estimate.quote) {
      parts.push(`برآورد: ${faNum(estimate.expectedPrice)} ${config.general.currency}`)
    }
    return parts.join(" • ")
  }, [model, tripScope, route, estimate, usesYadak, vehicle, condition, cond, night, weekend, isReady, config.general.currency])

  /* ────────── کنترل‌گرها ────────── */
  function selectService(id: string, reason: string | null = null) {
    setServiceId(id)
    setAdvisorReason(reason)
    setShowAdvisor(false)
    setVehicleModelId(null)
    setYadakConditions([])
    setConditionsTouched(false)
    setSelectedAddOns(null)
  }

  function applyAdvisor(r: { serviceId: string; reason: string }) {
    setMode(transportServices.some((s) => s.id === r.serviceId) ? "transport" : "roadside")
    selectService(r.serviceId, r.reason)
  }

  function swapLocations() {
    setOrigin(destination)
    setDestination(origin)
  }

  /** ثبت نقطه از روی نقشه + آدرس‌دهی معکوس زنده */
  function placeAt(kind: PinKind, lat: number, lon: number) {
    const setter = kind === "origin" ? setOrigin : setDestination
    setter((prev) => ({ ...describePoint(lat, lon), source: "pin", detail: prev?.detail }))
    void reverseGeocodeName(lat, lon).then((name) => {
      if (!name) return
      setter((prev) => (prev && prev.lat === lat && prev.lon === lon ? { ...prev, name } : prev))
    })
  }

  function reset() {
    setMode("transport")
    selectService(resolveDefaultServiceId(config.services))
    setQuoteCategoryId(specialCategories[0]?.id ?? null)
    setOrigin(null)
    setDestination(null)
    setPinMode(null)
    setShowMap(false)
    setVehicle("sedan")
    setCondition("running")
    setTiming("immediate")
    setRoute(null)
    setRouteLoading(false)
    setVehicleValue(null)
    setNeedsInspection(false)
    setInspectionType("used")
    setSellerType("dealer")
    setWrittenReport(true)
    setPriorityInspection(false)
  }

  return {
    config, model, transportServices, roadsideServices, specialCategories, quoteCategory,
    mode, setMode, serviceId, quoteCategoryId, setQuoteCategoryId,
    showAdvisor, setShowAdvisor, advisorReason, setAdvisorReason,
    origin, setOrigin, destination, setDestination, pinMode, setPinMode, showMap, setShowMap,
    vehicle, setVehicle, vehicleModelId, setVehicleModelId,
    yadakConditions, toggleYadakCondition, condition, setCondition, timing, setTiming,
    vehicleValue, setVehicleValue, needsInspection, setNeedsInspection,
    inspectionType, setInspectionType, sellerType, setSellerType,
    writtenReport, setWrittenReport, priorityInspection, setPriorityInspection,
    selectedAddOns, activeAddOns, toggleAddOn, route, routeLoading,
    tripScope, intercity, usesYadak, docsEligible, yadakConditionRows, yadakAddOns,
    night, nightWindow, weekend, estimate, isReady, missingPrompt,
    matchedRoute, whatsappHref, summaryNote,
    selectService, applyAdvisor, swapLocations, placeAt, reset,
  }
}

export type EstimatorState = ReturnType<typeof useEstimatorState>
