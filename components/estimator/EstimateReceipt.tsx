"use client"

/**
 * components/estimator/EstimateReceipt.tsx — customer-facing estimate receipt.
 * ═══════════════════════════════════════════════════════════════════════════
 * Three clean states:
 *   1) pending  — no service or route yet: starting fare preview + guidance card
 *   2) quote    — negotiated rate: honest message, never a number
 *   3) priced   — hero fare, metric bar, notices and a transparent breakdown
 *
 * The conversion suite (call, WhatsApp, one-field callback) renders in every state.
 *
 * No price is computed here: every amount comes from EstimateResult / PricingConfig.
 * Breakdown rows always pass through customerLayers() so internal rows never leak
 * and the visible rows still add up to the engine's final amount.
 *
 * Callback (POST /api/lead): the lead event is recorded server-side only;
 * this component never calls track("lead").
 */

import { useEffect, useId, useState, type FormEvent } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  Info,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react"
import type { EstimateResult, PricingConfig, ServiceDefinition } from "@/pricing/types"
import { customerLayers, customerText } from "@/pricing/customer-view"
import { supportsInspection } from "@/pricing/services"
import { TEHRAN_LOCAL_PRICE_CAP } from "@/pricing/local-rules"
import { isInsideTehranCity, TRIP_SCOPE_LABELS, type TripScope } from "@/pricing/trip-scope"
import { TEHRAN_ETA } from "@/components/pricing/eta"
import { formatDurationFa } from "@/lib/geo"
import type { LocationPoint } from "@/lib/locations"
import type { RouteResult } from "@/lib/routing"
import { readSource } from "@/lib/track"
import { faNum } from "@/lib/format-toman"
import { site, telLink } from "@/config/site"

export type EstimateReceiptProps = {
  config: PricingConfig
  model: ServiceDefinition | null
  estimate: EstimateResult | null
  isReady: boolean
  missingPrompt: string | null
  origin: LocationPoint | null
  destination: LocationPoint | null
  route: RouteResult | null
  routeLoading: boolean
  tripScope: TripScope | null
  whatsappHref: string
  matchedRoute: { slug: string; title: string } | null
  summaryNote: string
}

type LeadStatus = "idle" | "sending" | "ok" | "error" | "invalid"

/** Minimum digits before a callback request is sent (same rule as QuoteRequest) */
const MIN_PHONE_DIGITS = 8

const DEFAULT_PROMPT = "مبدأ و مقصد را مشخص کنید تا برآورد دقیق نمایش داده شود."

/** Non-breaking space before the last word so a number never wraps away from its unit («۴۵ دقیقه») */
function keepLastWordTogether(text: string): string {
  return text.replace(/ (?=\S+$)/, " ")
}

/** Persian / Arabic digits → Latin, then keep only digits and a leading plus */
function normalizePhone(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\d+]/g, "")
}

const rowClass = "flex items-center justify-between gap-3 text-xs sm:text-sm"
const rowLabel = "min-w-0 text-white/70"
const rowAmount = "ltr-numbers shrink-0 font-bold text-white"

/** Flat-rate roadside services whose fare covers dispatch only (repair/parts agreed on site) */
const DISPATCH_ONLY_IDS: readonly string[] = ["emdad", "battery", "repair"]
const DISPATCH_ONLY_NOTE =
  "این مبلغ بابت اعزام و ایاب‌وذهاب امدادگر است؛ اجرت تعمیر یا قطعه در محل پس از بررسی توافقی اعلام می‌شود."

export function EstimateReceipt({
  config,
  model,
  estimate,
  isReady,
  missingPrompt,
  origin,
  destination,
  route,
  routeLoading,
  tripScope,
  whatsappHref,
  matchedRoute,
  summaryNote,
}: EstimateReceiptProps) {
  const currency = config.general.currency
  const phoneId = useId()
  const honeypotId = useId()
  const [phone, setPhone] = useState("")
  const [company, setCompany] = useState("")
  const [leadStatus, setLeadStatus] = useState<LeadStatus>("idle")

  // A new service means a new request — clear the previous callback status
  useEffect(() => {
    setLeadStatus("idle")
  }, [model?.id])

  const isPending = !model || !isReady || !estimate
  const isQuote = !isPending && Boolean(estimate?.quote)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (leadStatus === "sending") return
    const cleanPhone = normalizePhone(phone)
    if (cleanPhone.replace(/\D/g, "").length < MIN_PHONE_DIGITS) {
      setLeadStatus("invalid")
      return
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setLeadStatus("error")
      return
    }
    setLeadStatus("sending")
    const src = readSource()
    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          phone: cleanPhone,
          name: "",
          service: model?.title ?? "برآورد آنلاین",
          city: [origin?.name, model?.needsDestination ? destination?.name : null].filter(Boolean).join(" ← "),
          note: summaryNote,
          company,
          source: src?.source,
          campaign: src?.campaign,
          path: window.location.pathname,
        }),
      })
      const data = (await response.json().catch(() => null)) as { ok?: boolean } | null
      setLeadStatus(response.ok && data?.ok === true ? "ok" : "error")
    } catch {
      setLeadStatus("error")
    }
  }

  return (
    <aside
      id="estimate-receipt"
      aria-label="برآورد آنلاین قیمت"
      className="scroll-mt-20 rounded-3xl border border-white/10 bg-[#141417] p-5 text-white shadow-[0_18px_40px_rgba(0,0,0,.22)] sm:p-6"
    >
      {isPending ? (
        <PendingState
          model={model}
          currency={currency}
          missingPrompt={missingPrompt}
          routeLoading={routeLoading}
        />
      ) : isQuote && estimate?.quote ? (
        <QuoteState model={model} estimate={estimate} />
      ) : estimate ? (
        <PricedState
          model={model}
          estimate={estimate}
          currency={currency}
          origin={origin}
          route={route}
          tripScope={tripScope}
        />
      ) : null}

      {/* ── Conversion suite — every state ── */}
      <div className="mt-5 space-y-2.5">
        <a
          href={telLink()}
          data-analytics="call-click-estimate"
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-accent-500 px-4 text-[13px] font-black text-[#0A0A0C] shadow-[0_10px_28px_rgba(245,166,35,.22)] transition hover:bg-accent-600 sm:px-5 sm:text-sm"
        >
          <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">تماس و تأیید قیمت</span>
          <span className="ltr-numbers shrink-0 whitespace-nowrap font-black">{site.primaryPhone.display}</span>
        </a>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          data-analytics="whatsapp-click-estimate"
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#15803D] px-5 text-sm font-bold text-white transition hover:bg-[#166534]"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>ارسال همین برآورد در واتساپ</span>
        </a>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
          <p className="text-balance text-sm font-black leading-6">شماره بگذارید تا با همین جزئیات تماس بگیریم</p>

          {leadStatus === "ok" ? (
            <p
              role="status"
              className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#15803D]/40 bg-[#15803D]/15 p-3 text-xs leading-6 text-[#DCFCE7] sm:text-sm"
            >
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>درخواست شما ثبت شد — کارشناس با همین مشخصات تماس می‌گیرد.</span>
            </p>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-2.5">
              <div aria-hidden="true" className="sr-only">
                <label htmlFor={honeypotId}>Company</label>
                <input
                  id={honeypotId}
                  type="text"
                  name="company"
                  tabIndex={-1}
                  autoComplete="off"
                  className="sr-only"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>

              <label htmlFor={phoneId} className="sr-only">
                شماره تماس
              </label>
              <div className="flex gap-2">
                <input
                  id={phoneId}
                  type="tel"
                  name="phone"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="0912xxxxxxx"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value)
                    if (leadStatus === "invalid" || leadStatus === "error") setLeadStatus("idle")
                  }}
                  aria-invalid={leadStatus === "invalid"}
                  className="text-base sm:text-sm min-h-12 w-full min-w-0 rounded-xl border border-white/15 bg-[#0A0A0C] px-3.5 text-white placeholder:text-white/40 ltr-numbers outline-none transition focus:border-accent-500"
                />
                <button
                  type="submit"
                  data-analytics="lead-submit"
                  disabled={leadStatus === "sending"}
                  className="min-h-12 shrink-0 rounded-xl bg-white/15 px-4 text-xs sm:text-sm font-black transition hover:bg-accent-500 hover:text-[#0A0A0C] disabled:cursor-wait disabled:opacity-70"
                >
                  {leadStatus === "sending" ? (
                    <LoaderCircle className="mx-auto h-4 w-4 animate-spin" aria-label="در حال ارسال" />
                  ) : (
                    "ثبت شماره"
                  )}
                </button>
              </div>

              <div role="status" aria-live="polite">
                {leadStatus === "invalid" ? (
                  <p className="mt-2 text-xs leading-6 text-accent-500">شماره تماس را کامل وارد کنید.</p>
                ) : null}
                {leadStatus === "error" ? (
                  <p className="mt-2 text-xs leading-6 text-white/80">
                    ثبت شماره انجام نشد؛ اتصال را بررسی کنید یا{" "}
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-accent-500 underline underline-offset-4"
                    >
                      از واتساپ پیام بدهید
                    </a>
                    .
                  </p>
                ) : null}
              </div>
            </form>
          )}
        </div>

        {/* ── Contextual links ── */}
        <ContextLinks model={model} matchedRoute={matchedRoute} />
      </div>
    </aside>
  )
}

/* ═══════════════════════════════════════════════════════════════
   State 1 — pending (no service, or route not ready yet)
   ═══════════════════════════════════════════════════════════════ */

function PendingState({
  model,
  currency,
  missingPrompt,
  routeLoading,
}: {
  model: ServiceDefinition | null
  currency: string
  missingPrompt: string | null
  routeLoading: boolean
}) {
  return (
    <div>
      <p className="text-xs font-bold text-white/60">برآورد آنلاین قیمت</p>
      <h2 className="mt-1 text-lg font-black leading-7">{model?.title ?? "انتخاب سرویس"}</h2>

      <dl className="mt-4 space-y-2.5 rounded-2xl border border-white/10 p-3.5">
        {model ? (
          <div className={rowClass}>
            <dt className={rowLabel}>تعرفه شروع</dt>
            <dd className="min-w-0 text-end font-bold">
              <span>
                ورودی از <span className="ltr-numbers">{faNum(model.basePrice)}</span> {currency}
              </span>
              {model.perKm ? (
                <span className="mt-0.5 block text-xs font-medium text-white/70">
                  <span className="text-accent-500">+</span> هر کیلومتر{" "}
                  <span className="ltr-numbers">{faNum(model.perKm)}</span> {currency}
                </span>
              ) : null}
            </dd>
          </div>
        ) : null}
        <div className={rowClass}>
          <dt className={`${rowLabel} flex items-center gap-1.5`}>
            <Clock className="h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
            زمان تقریبی رسیدن
          </dt>
          <dd className="font-bold">{TEHRAN_ETA}</dd>
        </div>
      </dl>

      <div
        role="status"
        aria-live="polite"
        className="mt-4 flex items-start gap-2.5 rounded-2xl border border-accent-500/40 bg-accent-500/10 p-4 text-sm font-bold leading-7 text-accent-500"
      >
        {routeLoading ? (
          <>
            <LoaderCircle className="mt-1 h-5 w-5 shrink-0 animate-spin" aria-hidden="true" />
            <span>در حال محاسبه مسیر رانندگی…</span>
          </>
        ) : (
          <>
            <MapPin className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{missingPrompt ?? DEFAULT_PROMPT}</span>
          </>
        )}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   State 2 — negotiated rate (no number is ever shown)
   ═══════════════════════════════════════════════════════════════ */

function QuoteState({
  model,
  estimate,
}: {
  model: ServiceDefinition | null
  estimate: EstimateResult
}) {
  const quote = estimate.quote
  if (!quote) return null
  const vehicle = estimate.vehicleModel
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-500/40 bg-accent-500/10 px-3 py-1 text-xs font-black text-accent-500">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          وضعیت قیمت: توافقی
        </span>
        {model ? <span className="text-xs text-white/60">{model.title}</span> : null}
      </div>
      <h2 className="mt-3 text-lg font-black leading-7">{quote.title}</h2>
      <p className="mt-2 text-sm leading-7 text-white/80">{quote.message}</p>
      {vehicle ? (
        <p className="mt-3 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/70 sm:text-sm">
          خودرو: <span className="font-bold text-white">{`${vehicle.brand} ${vehicle.model}`.trim()}</span>
        </p>
      ) : null}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   State 3 — priced estimate
   ═══════════════════════════════════════════════════════════════ */

function PricedState({
  model,
  estimate,
  currency,
  origin,
  route,
  tripScope,
}: {
  model: ServiceDefinition | null
  estimate: EstimateResult
  currency: string
  origin: LocationPoint | null
  route: RouteResult | null
  tripScope: TripScope | null
}) {
  const rows = customerLayers(estimate.layers)
  const layerAmount = (id: string): number =>
    estimate.layers.find((layer) => layer.id === id)?.amount ?? 0

  const separateShare =
    estimate.inspectionTotal + (estimate.usedYadakEngine ? estimate.addOnTotal : 0)
  const showShares =
    estimate.inspectionTotal > 0 || (estimate.usedYadakEngine && estimate.addOnTotal > 0)
  const transportShare = Math.max(0, estimate.expectedPrice - separateShare)
  const summaryBullets = estimate.inspectionSummary.map(customerText).filter(Boolean)

  const distanceValue =
    model?.needsDestination && route ? `${faNum(route.distanceKm)} کیلومتر` : "در محل شما"
  // Rescuer arrival depends on the pickup point only: any Tehran origin uses the site-wide window,
  // even when the destination (e.g. Karaj) makes the trip suburban or intercity.
  const etaValue =
    tripScope === "tehran-local" || !tripScope || isInsideTehranCity(origin)
      ? TEHRAN_ETA
      : `حدود ${formatDurationFa(estimate.etaMinutes)}`
  const routeValue =
    model?.needsDestination && route
      ? formatDurationFa(route.drivingMinutes ?? estimate.travelMinutes)
      : tripScope
        ? TRIP_SCOPE_LABELS[tripScope]
        : "اعزام مستقیم"

  const vehicle = estimate.vehicleModel
  const tariff = estimate.tariffGroup

  const honestNote =
    !model?.needsDestination && model?.notes
      ? DISPATCH_ONLY_IDS.includes(model.id)
        ? DISPATCH_ONLY_NOTE
        : customerText(model.notes)
      : ""

  return (
    <div className="space-y-4">
      {/* Hero fare block */}
      <div className="rounded-2xl border border-white/10 bg-[#0F0F12] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#A1A1AA]">برآورد مورد انتظار</span>
          <span className="max-w-full truncate rounded-full bg-accent-500 px-3 py-1 text-xs font-black text-[#0A0A0C]">
            {model?.title ?? estimate.serviceTitle}
          </span>
        </div>
        <p className="mt-1 flex items-baseline gap-1.5 font-display text-[clamp(1.75rem,7vw,2.35rem)] font-black leading-none text-accent-500">
          {faNum(estimate.expectedPrice)} <span className="text-sm font-bold text-white">{currency}</span>
        </p>
        <p className="mt-3 text-xs leading-6 text-white/70">
          بازه احتمالی: <span className="ltr-numbers font-bold text-white">{faNum(estimate.minEstimatedPrice)}</span>{" "}
          تا <span className="ltr-numbers font-bold text-white">{faNum(estimate.maxEstimatedPrice)}</span> {currency}
        </p>
      </div>

      {/* Equal 3-column metric bar */}
      <dl className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
        <div className="min-w-0">
          <dt className="text-[11px] text-white/60">مسافت</dt>
          <dd className="mt-0.5 text-xs sm:text-sm font-bold leading-5 text-white">{distanceValue}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] text-white/60">رسیدن امدادگر</dt>
          <dd className="mt-0.5 text-balance text-xs sm:text-sm font-bold leading-5 text-white">{keepLastWordTogether(etaValue)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] text-white/60">مدت / مسیر</dt>
          <dd className="mt-0.5 text-xs sm:text-sm font-bold leading-5 text-white">{routeValue}</dd>
        </div>
      </dl>

      {/* Conditional notices */}
      {estimate.tehranCap?.applied ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#15803D]/40 bg-[#15803D]/15 p-3.5 text-xs leading-6 text-[#DCFCE7] sm:text-sm">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-bold">
              هزینه حمل داخل شهر تهران حداکثر{" "}
              <span className="ltr-numbers">{faNum(TEHRAN_LOCAL_PRICE_CAP)}</span> {currency} محاسبه شد.
            </p>
            {separateShare > 0 ? (
              <p className="mt-1 text-[#DCFCE7]/80">
                هزینه کارشناسی و خدمات جانبی (<span className="ltr-numbers">{faNum(separateShare)}</span>{" "}
                {currency}) جداگانه و بیرون از این سقف حساب شده است.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {route?.approximate && model?.needsDestination ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-accent-500/40 bg-accent-500/10 p-3.5 text-xs leading-6 text-accent-500 sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>مسافت فعلاً تقریبی است و پس از تأیید مسیر دقیق می‌شود.</p>
        </div>
      ) : null}

      {/* Transparent itemized breakdown */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
        <h3 className="text-sm font-black">ریز محاسبه شفاف</h3>

        <ul className="mt-3 space-y-2">
          {rows.map((layer) => (
            <li key={layer.id} className={rowClass}>
              <span className={rowLabel}>{layer.label}</span>
              <span className={rowAmount}>
                {faNum(layer.amount)} {currency}
              </span>
            </li>
          ))}
        </ul>

        <div className={`${rowClass} mt-3 border-t border-white/10 pt-3`}>
          <span className="font-bold">جمع برآورد</span>
          <span className="ltr-numbers shrink-0 font-black text-accent-500">
            {faNum(estimate.expectedPrice)} {currency}
          </span>
        </div>

        {tariff ? (
          <ul className="mt-3 space-y-2 border-t border-white/10 pt-3">
            {vehicle ? (
              <li className={rowClass}>
                <span className={rowLabel}>خودرو</span>
                <span className="min-w-0 truncate font-bold">{`${vehicle.brand} ${vehicle.model}`.trim()}</span>
              </li>
            ) : null}
            <li className={rowClass}>
              <span className={rowLabel}>مسافت:</span>
              <span className={rowAmount}>{faNum(estimate.billedDistanceKm ?? 0)} کیلومتر</span>
            </li>
            <li className={rowClass}>
              <span className={rowLabel}>ورودی اعزام:</span>
              <span className={rowAmount}>
                {faNum(tariff.entryFee)} {currency}
              </span>
            </li>
            <li className={rowClass}>
              <span className={rowLabel}>هزینه مسافت:</span>
              <span className={rowAmount}>
                {faNum(layerAmount("yadak-distance"))} {currency}
              </span>
            </li>
          </ul>
        ) : null}

        {showShares ? (
          <div className="mt-3 border-t border-white/10 pt-3">
            <ul className="space-y-2">
              <li className={rowClass}>
                <span className={rowLabel}>سهم حمل و اعزام</span>
                <span className={rowAmount}>
                  {faNum(transportShare)} {currency}
                </span>
              </li>
              <li className={rowClass}>
                <span className={rowLabel}>سهم کارشناسی و خدمات جانبی</span>
                <span className={rowAmount}>
                  {faNum(separateShare)} {currency}
                </span>
              </li>
            </ul>
            {summaryBullets.length > 0 ? (
              <ul className="mt-2.5 list-disc space-y-1 ps-5 text-xs leading-6 text-white/70">
                {summaryBullets.map((line, index) => (
                  <li key={`${index}-${line}`}>{line}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {honestNote ? (
          <p className="mt-3 border-t border-white/10 pt-3 text-xs leading-6 text-white/70">{honestNote}</p>
        ) : null}

        <p className="mt-3 flex items-start gap-2 border-t border-white/10 pt-3 text-xs leading-6 text-white/70">
          <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
          <span>قیمت قطعی پیش از اعزام توسط کارشناس تأیید می‌شود — بدون هزینه پنهان.</span>
        </p>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   Contextual links
   ═══════════════════════════════════════════════════════════════ */

const EXPERT_FLATBED_HREF = "/services/expert-flatbed/"

function ContextLinks({
  model,
  matchedRoute,
}: {
  model: ServiceDefinition | null
  matchedRoute: { slug: string; title: string } | null
}) {
  const links: Array<{ href: string; label: string }> = []
  if (model?.needsDestination && matchedRoute) {
    links.push({ href: `/routes/${matchedRoute.slug}/`, label: `راهنمای مسیر ${matchedRoute.title}` })
  }
  if (model?.href) {
    links.push({ href: model.href, label: `درباره ${model.title}` })
  }
  if (supportsInspection(model) && model?.href !== EXPERT_FLATBED_HREF) {
    links.push({ href: EXPERT_FLATBED_HREF, label: "کفی همراه با کارشناس" })
  }
  if (links.length === 0) return null

  return (
    <nav aria-label="لینک‌های مرتبط" className="flex flex-wrap gap-2 pt-1">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/10 px-3.5 text-xs font-bold text-white/80 transition hover:border-accent-500/50 hover:text-accent-500"
        >
          <span>{link.label}</span>
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </Link>
      ))}
    </nav>
  )
}

export default EstimateReceipt
