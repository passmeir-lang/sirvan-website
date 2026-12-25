"use client"

/**
 * components/estimator/Estimator.tsx — نمایش فرم برآورد
 * همه وضعیت، محاسبه و کنترل‌گرها در useEstimatorState است؛ این فایل فقط نمایش است.
 */

import { useMemo, useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { ArrowUpDown, ChevronDown, CircleHelp, Info, LoaderCircle, MapPin, RotateCcw, Ruler } from "lucide-react"

import { servicesInCategory } from "@/pricing/service-tree"
import { supportsInspection } from "@/pricing/services"
import { INSPECTION_FLAT_FEE } from "@/pricing/inspection"
import { TRIP_SCOPE_LABELS } from "@/pricing/trip-scope"
import type { ServiceDefinition } from "@/pricing/types"
import { routeSourceLabel } from "@/lib/routing"
import { faNum } from "@/lib/format-toman"
import { useEstimatorState, type EstimatorMode } from "./useEstimatorState"
import { EstimateReceipt } from "./EstimateReceipt"
import { Advisor } from "./Advisor"
import { QuoteRequest } from "./QuoteRequest"
import { LocationPicker } from "./LocationPicker"
import { VehiclePicker } from "./VehiclePicker"
import {
  CONDITION_OPTIONS,
  SELLER_OPTIONS,
  TIMING_OPTIONS,
  VALUE_OPTIONS,
  VEHICLE_OPTIONS,
  getDestinationQuickPicks,
  getOriginQuickPicks,
} from "./presets"

/* نقشه فقط سمت مرورگر و فقط هنگام نیاز بارگذاری می‌شود */
const RouteMap = dynamic(() => import("@/components/map/RouteMap"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="flex h-56 items-center justify-center rounded-2xl border border-primary-900/15 bg-surface text-xs font-bold text-primary-500 sm:h-64"
    >
      در حال بارگذاری نقشه…
    </div>
  ),
})

const CARD = "rounded-3xl border border-primary-900/10 bg-white p-4 shadow-ambient sm:p-5"
const GRID2 = "grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2"
const NOTE = "flex gap-2 rounded-2xl border border-primary-900/10 bg-surface p-3 text-xs leading-6 text-primary-700"

function Option({ selected, label, hint, onClick }: { selected: boolean; label: string; hint?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected ? "true" : "false"}
      className={`min-h-12 min-w-0 rounded-2xl border p-3 text-start transition active:scale-[0.99] ${
        selected ? "border-accent-500 bg-accent-100/50 shadow-ambient" : "border-primary-900/12 bg-surface hover:border-primary-900/25 hover:bg-white"
      }`}
    >
      <span className="block break-words text-sm font-black text-primary-900">{label}</span>
      {hint ? <span className="mt-0.5 block text-[11px] leading-5 text-primary-500">{hint}</span> : null}
    </button>
  )
}

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="min-w-0 space-y-2">
      <p className="text-xs font-bold text-primary-900">{title}</p>
      {children}
    </div>
  )
}

function ServiceCard({ svc, selected, currency, onPick }: { svc: ServiceDefinition; selected: boolean; currency: string; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected ? "true" : "false"}
      className={`flex h-full min-w-0 flex-col rounded-2xl border p-3.5 text-start transition active:scale-[0.99] ${
        selected ? "border-accent-500 bg-accent-100/50 shadow-ambient" : "border-primary-900/12 bg-surface hover:border-primary-900/25 hover:bg-white"
      }`}
    >
      <span className="flex flex-col gap-1">
        <span className="text-sm font-black leading-5 text-primary-900">{svc.title}</span>
        {svc.id === "kafi" ? (
          <span className="self-start rounded-full bg-accent-500/15 px-2 py-0.5 text-[10px] font-bold text-accent-700">پیشنهاد سیروان</span>
        ) : null}
      </span>
      <span className="mt-1 block text-[11px] font-bold text-primary-600">{`از ${faNum(svc.basePrice)} ${currency}`}</span>
      <span className="mt-1 line-clamp-2 block text-[11px] leading-5 text-primary-500">{svc.description}</span>
    </button>
  )
}

export function Estimator() {
  const s = useEstimatorState()
  const [showConditions, setShowConditions] = useState(false)
  const currency = s.config.general.currency

  const originQuickPicks = useMemo(() => getOriginQuickPicks(), [])
  const destQuickPicks = useMemo(() => getDestinationQuickPicks(s.serviceId === "intercity"), [s.serviceId])

  const roadsideList = s.roadsideServices.length > 0 ? s.roadsideServices : servicesInCategory(s.config.services, "roadside")
  const activeServices = s.mode === "roadside" ? roadsideList : s.transportServices
  const hasSpecial = s.specialCategories.length > 0
  const selectedService = activeServices.find((x) => x.id === s.serviceId) ?? null

  function pickMode(m: EstimatorMode) {
    s.setMode(m)
    if (m === "roadside" && roadsideList.length > 0 && !roadsideList.some((x) => x.id === s.serviceId)) {
      s.selectService(roadsideList[0].id)
    }
    if (m === "transport" && !s.transportServices.some((x) => x.id === s.serviceId)) {
      s.selectService(s.transportServices[0]?.id ?? "kafi")
    }
  }

  const tabs: Array<{ id: EstimatorMode; label: string }> = [
    { id: "transport", label: "حمل خودرو" },
    { id: "roadside", label: "امداد در محل" },
    ...(hasSpecial ? [{ id: "special" as const, label: "حمل ویژه" }] : []),
  ]

  const model = s.mode !== "special" ? s.model : null
  const mapOpen = model ? s.showMap || s.pinMode !== null : false
  const inspectionOn = model ? supportsInspection(model) && s.config.inspection.enabled : false

  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
      <div className="min-w-0 space-y-4 lg:col-span-7">
        {/* ۱. انتخاب سرویس */}
        <section className={CARD}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-black text-primary-900">۱. انتخاب سرویس</h2>
            <button
              type="button"
              onClick={() => s.setShowAdvisor(!s.showAdvisor)}
              aria-expanded={s.showAdvisor}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-primary-600 hover:text-primary-900"
            >
              <CircleHelp className="h-4 w-4" aria-hidden="true" />
              راهنمای سریع انتخاب سرویس
            </button>
          </div>

          {s.showAdvisor ? <div className="mb-3"><Advisor onRecommend={(r) => s.applyAdvisor(r)} /></div> : null}

          <div role="tablist" className={`grid gap-1.5 rounded-2xl bg-surface p-1.5 ${hasSpecial ? "grid-cols-[repeat(3,minmax(0,1fr))]" : "grid-cols-[repeat(2,minmax(0,1fr))]"}`}>
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={s.mode === t.id}
                onClick={() => pickMode(t.id)}
                className={`min-h-11 min-w-0 rounded-xl px-2 text-xs font-black transition sm:text-sm ${
                  s.mode === t.id ? "bg-accent-500 text-[#0A0A0C] shadow-ambient" : "text-primary-600 hover:text-primary-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-3">
            {s.mode === "special" && s.quoteCategory ? (
              <QuoteRequest
                category={s.quoteCategory}
                rules={s.config.specialVehicles}
                categories={s.specialCategories}
                onSelectCategory={s.setQuoteCategoryId}
                onBack={() => s.setMode("transport")}
              />
            ) : (
              <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] items-stretch gap-2.5">
                {activeServices.map((svc) => (
                  <ServiceCard key={svc.id} svc={svc} selected={svc.id === s.serviceId} currency={currency} onPick={() => s.selectService(svc.id)} />
                ))}
              </div>
            )}
          </div>

          {s.advisorReason ? (
            <p className="mt-3 rounded-2xl border border-success-600/30 bg-success-100/60 p-3 text-xs leading-6 text-success-800" role="status">
              {s.advisorReason}
            </p>
          ) : null}
        </section>

        {model ? (
          <>
            {/* ۲. مبدأ و مقصد */}
            <section className={`${CARD} space-y-3`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-black text-primary-900">۲. مبدأ و مقصد</h2>
                {s.origin || s.destination ? (
                  <button type="button" onClick={s.reset} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-bold text-primary-500 hover:text-primary-900">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    شروع مجدد
                  </button>
                ) : null}
              </div>

              <LocationPicker
                label={model.needsDestination ? "مبدأ (محل خودرو)" : "محل خودرو"}
                value={s.origin}
                onChange={(p) => { s.setOrigin(p); if (p.lat !== s.origin?.lat || p.lon !== s.origin?.lon) s.setPinMode(null) }}
                onClear={() => s.setOrigin(null)}
                onPinRequest={() => s.setPinMode(s.pinMode === "origin" ? null : "origin")}
                pinActive={s.pinMode === "origin"}
                quickPicks={originQuickPicks}
              />

              {model.needsDestination ? (
                <>
                  {s.origin || s.destination ? (
                    <div className="flex justify-center">
                      <button type="button" onClick={s.swapLocations} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-primary-900/12 bg-surface px-4 text-xs font-bold text-primary-700 hover:text-primary-900">
                        <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
                        جابه‌جایی مبدأ و مقصد
                      </button>
                    </div>
                  ) : null}
                  <LocationPicker
                    label="مقصد"
                    value={s.destination}
                    onChange={(p) => { s.setDestination(p); if (p.lat !== s.destination?.lat || p.lon !== s.destination?.lon) s.setPinMode(null) }}
                    onClear={() => s.setDestination(null)}
                    near={s.origin ? { lat: s.origin.lat, lon: s.origin.lon } : null}
                    onPinRequest={() => s.setPinMode(s.pinMode === "destination" ? null : "destination")}
                    pinActive={s.pinMode === "destination"}
                    quickPicks={destQuickPicks}
                  />
                </>
              ) : null}

              <button
                type="button"
                onClick={() => { if (mapOpen) { s.setShowMap(false); s.setPinMode(null) } else s.setShowMap(true) }}
                aria-expanded={mapOpen}
                className="flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-accent-500/50 bg-accent-100/30 px-4 py-2.5 text-start transition hover:border-accent-500 hover:bg-accent-100/50 active:scale-[0.99]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-500 text-[#0A0A0C]">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-black text-primary-900 sm:text-sm">انتخاب یا مشاهده مسیر روی نقشه</span>
                  <span className="mt-0.5 block text-[11px] font-medium text-primary-600">مبدأ و مقصد را روی نقشه ببینید یا با انگشت جابهجا کنید</span>
                </span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-primary-700 transition ${mapOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>

              {mapOpen ? (
                <RouteMap
                  heightClass={s.pinMode ? "h-72 sm:h-80" : "h-56 sm:h-64"}
                  origin={s.origin}
                  destination={model.needsDestination ? s.destination : null}
                  geometry={s.route?.geometry ?? null}
                  pinMode={s.pinMode}
                  onDropPin={(lat, lon) => { if (s.pinMode) s.placeAt(s.pinMode, lat, lon); s.setPinMode(null) }}
                  onMoveMarker={s.placeAt}
                  onCancelPin={() => s.setPinMode(null)}
                />
              ) : null}

              {s.routeLoading || s.route || s.tripScope ? (
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-primary-700">
                  {s.routeLoading ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5">
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      در حال محاسبه مسیر…
                    </span>
                  ) : s.route && model.needsDestination ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5">
                      <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                      {`حدود ${faNum(s.route.distanceKm)} کیلومتر — ${routeSourceLabel(s.route)}`}
                    </span>
                  ) : null}
                  {s.tripScope ? <span className="rounded-full bg-accent-100/60 px-3 py-1.5 text-primary-900">{TRIP_SCOPE_LABELS[s.tripScope]}</span> : null}
                </div>
              ) : null}

              {s.serviceId === "intercity" && s.tripScope && s.tripScope !== "intercity" ? (
                <div className={NOTE} role="note">
                  <Info className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    مبدأ و مقصد در یک محدوده شهری‌اند؛ این سفر درون‌شهری حساب می‌شود و هزینه اسناد بین‌شهری به آن اضافه نمی‌شود.
                    {s.transportServices.some((x) => x.id === "kafi") ? (
                      <button type="button" onClick={() => s.selectService("kafi")} className="ms-1 font-bold text-accent-700 underline">
                        انتخاب کفی خودروبر
                      </button>
                    ) : null}
                  </span>
                </div>
              ) : null}
            </section>

            {/* ۳. مشخصات خودرو و زمان اعزام */}
            <section className={`${CARD} space-y-4`}>
              <h2 className="text-base font-black text-primary-900">۳. مشخصات خودرو و زمان اعزام</h2>

              {s.usesYadak ? (
                <VehiclePicker vehicles={s.config.yadakKesh.vehicles} groups={s.config.yadakKesh.groups} value={s.vehicleModelId} onChange={s.setVehicleModelId} currency={currency} />
              ) : model.supportedVehicles.length > 1 ? (
                <Field title="نوع خودرو">
                  <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:grid-cols-[repeat(4,minmax(0,1fr))]">
                    {VEHICLE_OPTIONS.filter((o) => model.supportedVehicles.includes(o.id)).map((o) => (
                      <Option key={o.id} selected={s.vehicle === o.id} label={o.label} hint={o.hint} onClick={() => s.setVehicle(o.id)} />
                    ))}
                  </div>
                  {selectedService?.useCityTariff ? (
                    <p className="text-[11px] leading-5 text-primary-500">
                      نوع خودرو فقط جنبه اطلاعاتی دارد و روی قیمت کفی خودروبر تأثیری ندارد؛ قیمت از جدول تعرفه شهرها تعیین میشود.
                    </p>
                  ) : null}
                </Field>
              ) : null}

              {model.needsCondition ? (
                <Field title="وضعیت خودرو">
                  <div className={GRID2}>
                    {CONDITION_OPTIONS.map((o) => (
                      <Option key={o.id} selected={s.condition === o.id} label={o.label} hint={o.hint} onClick={() => s.setCondition(o.id)} />
                    ))}
                  </div>
                </Field>
              ) : null}

              {s.usesYadak && s.yadakConditionRows.length > 0 ? (
                <div className="rounded-2xl border border-primary-900/12 bg-surface">
                  <button type="button" onClick={() => setShowConditions(!showConditions)} aria-expanded={showConditions} className="flex min-h-11 w-full items-center justify-between px-4 text-xs font-bold text-primary-900 sm:text-sm">
                    {`شرایط خاص مسیر (شب، ترافیک، آب‌وهوا…)${s.yadakConditions.length > 0 ? ` — ${faNum(s.yadakConditions.length)} مورد` : ""}`}
                    <ChevronDown className={`h-4 w-4 transition ${showConditions ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                  {showConditions ? (
                    <div className={`${GRID2} p-3 pt-0`}>
                      {s.yadakConditionRows.map((row) => (
                        <Option
                          key={row.id}
                          selected={s.yadakConditions.includes(row.id)}
                          label={row.label}
                          hint={row.mode === "percent" ? `+${faNum(row.percent)}٪` : "توافقی"}
                          onClick={() => s.toggleYadakCondition(row.id)}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {s.docsEligible ? (
                <Field title="ارزش تقریبی خودرو">
                  <div className={GRID2}>
                    {VALUE_OPTIONS.map((o) => (
                      <Option key={o.id} selected={s.vehicleValue === o.value} label={o.label} hint={o.hint} onClick={() => s.setVehicleValue(o.value)} />
                    ))}
                  </div>
                  <p className="text-[11px] leading-5 text-primary-500">برای حمل بین‌شهری، بارنامه رسمی و بیمه‌نامه حمل صادر می‌شود و مبلغ آن از ارزش تقریبی خودرو تعیین می‌شود.</p>
                </Field>
              ) : null}

              {inspectionOn ? (
                <Field title="کارشناسی خودرو در محل">
                  <div className={GRID2}>
                    <Option selected={s.needsInspection} label="بله، کارشناس بفرستید" onClick={() => s.setNeedsInspection(true)} />
                    <Option selected={!s.needsInspection} label="خیر، فقط حمل" onClick={() => s.setNeedsInspection(false)} />
                  </div>
                  <p className="text-[11px] leading-5 text-primary-500">{`کارمزد کارشناسی نرخ ثابت ${faNum(INSPECTION_FLAT_FEE)} ${currency} است؛ گزارش مکتوب و فوریت چیزی به آن اضافه نمی‌کند.`}</p>
                  {s.needsInspection ? (
                    <div className="space-y-3 pt-1">
                      <div className={GRID2}>
                        {s.config.inspection.types.filter((t) => t.enabled).map((t) => (
                          <Option key={t.id} selected={s.inspectionType === t.id} label={t.label} hint={t.description} onClick={() => s.setInspectionType(t.id)} />
                        ))}
                      </div>
                      <div className={GRID2}>
                        {SELLER_OPTIONS.map((o) => (
                          <Option key={o.id} selected={s.sellerType === o.id} label={o.label} hint={o.hint} onClick={() => s.setSellerType(o.id)} />
                        ))}
                      </div>
                      <div className={GRID2}>
                        <Option selected={s.writtenReport} label="گزارش مکتوب" hint="گزارش امضاشده کارشناس" onClick={() => s.setWrittenReport(!s.writtenReport)} />
                        <Option selected={s.priorityInspection} label="کارشناسی فوری" hint="اعزام کارشناس در اولین فرصت" onClick={() => s.setPriorityInspection(!s.priorityInspection)} />
                      </div>
                    </div>
                  ) : null}
                </Field>
              ) : null}

              {s.yadakAddOns.length > 0 ? (
                <Field title="خدمات افزودنی">
                  <div className={GRID2}>
                    {s.yadakAddOns.map((a) => (
                      <Option key={a.id} selected={s.activeAddOns.includes(a.id)} label={`${a.title} — ${faNum(a.amount)} ${currency}`} hint={a.description} onClick={() => s.toggleAddOn(a.id)} />
                    ))}
                  </div>
                </Field>
              ) : null}

              <Field title="زمان اعزام">
                <div className={GRID2}>
                  {TIMING_OPTIONS.map((o) => (
                    <Option key={o.id} selected={s.timing === o.id} label={o.label} hint={o.hint} onClick={() => s.setTiming(o.id)} />
                  ))}
                </div>
                {((!s.usesYadak && s.night && s.timing === "immediate") || (s.usesYadak && s.yadakConditions.includes("night"))) ? (
                  <p className={NOTE} role="note">
                    <Info className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                    {`اکنون ساعات شبانه است (از ${faNum(s.nightWindow.from)} تا ${faNum(s.nightWindow.to)})؛ هزینه اعزام شبانه در برآورد لحاظ شده است.`}
                  </p>
                ) : null}
              </Field>
            </section>

            {s.isReady && s.estimate && !s.estimate.quote ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-accent-500/40 bg-[#141417] p-3.5 text-white lg:hidden">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold opacity-70">برآورد فعلی</p>
                  <p className="truncate text-base font-black">{`${faNum(s.estimate.expectedPrice)} ${currency}`}</p>
                </div>
                <a href="#estimate-receipt" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-accent-500 px-4 text-xs font-black text-[#0A0A0C]">مشاهده ریز قیمت</a>
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {s.mode !== "special" ? (
        <div className="min-w-0 lg:col-span-5 lg:sticky lg:top-20">
          <EstimateReceipt
            config={s.config}
            model={s.model}
            estimate={s.estimate}
            isReady={s.isReady}
            missingPrompt={s.routeLoading ? null : s.missingPrompt}
            origin={s.origin}
            destination={s.destination}
            route={s.route}
            routeLoading={s.routeLoading}
            tripScope={s.tripScope}
            whatsappHref={s.whatsappHref}
            matchedRoute={s.matchedRoute}
            summaryNote={s.summaryNote ?? ""}
          />
        </div>
      ) : null}
    </div>
  )
}

export default Estimator
