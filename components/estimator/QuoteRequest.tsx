"use client"

/**
 * فرم استعلام حمل ویژه — دسته های «قیمت توافقی»
 * ═══════════════════════════════════════════════════
 * ون، مینی بوس، کامیونت، آمبولانس، بابکت، مینی بیل و لیفتراک.
 *
 * قانون طراحی: این صفحه نباید مثل خطا به نظر برسد.
 * مشتری باید بفهمد این دسته ذاتاً توافقی است و اعلام عدد بدون دیدن شرایط، غیرحرفه ای است.
 *
 * هیچ عددی در این کامپوننت محاسبه یا نمایش داده نمی شود.
 *
 * درخواست تماس (POST /api/lead): رویداد lead فقط سمت سرور ثبت می شود؛
 * این کامپوننت هرگز track("lead") را صدا نمی زند.
 */

import { useEffect, useMemo, useState, type ReactNode } from "react"
import {
  ArrowRight,
  BadgeCheck,
  Loader2,
  Phone,
  PhoneCall,
  Send,
  ShieldCheck,
} from "lucide-react"
import type {
  SpecialVehicleCategory,
  SpecialVehicleQuoteInput,
  SpecialVehicleRules,
} from "@/pricing/special-vehicles"
import { buildQuoteMessage } from "@/pricing/special-vehicles"
import { site, telLink, waLink } from "@/config/site"
import { readSource } from "@/lib/track"

type ConditionValue = "running" | "not-running" | "unknown"
type LeadStatus = "idle" | "sending" | "ok" | "error"

const CONDITIONS: Array<{ id: ConditionValue; label: string }> = [
  { id: "running", label: "روشن می‌شود" },
  { id: "not-running", label: "خاموش / بدون حرکت" },
  { id: "unknown", label: "مطمئن نیستم" },
]

/** دسته هایی که وزن و ابعاد برایشان تعیین کننده است */
const HEAVY_IDS = new Set(["bobcat", "mini-excavator", "forklift", "kamyonet"])

/** حداقل طول شماره برای فعال شدن درخواست تماس */
const MIN_PHONE_LENGTH = 8

const inputClass =
  "block min-h-12 w-full min-w-0 rounded-2xl border border-primary-900/15 bg-surface px-3.5 py-2.5 text-base sm:text-sm text-primary-900 outline-none transition placeholder:text-primary-400 focus:border-accent-500 focus:bg-white focus:ring-2 focus:ring-accent-500/25"

const gridClass = "grid gap-3.5 sm:grid-cols-[repeat(2,minmax(0,1fr))]"

const pillBase =
  "inline-flex min-h-11 items-center justify-center rounded-full border px-4 py-2 text-xs leading-5 transition sm:text-sm"
const pillOff = "border-primary-900/15 bg-surface font-medium text-primary-700 hover:border-primary-900/30"
const pillOn = "border-accent-500 bg-accent-100/70 text-primary-900 font-bold"

function pillClass(active: boolean): string {
  return `${pillBase} ${active ? pillOn : pillOff}`
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="block min-w-0">
      <span className="block text-xs font-bold text-primary-900">{label}</span>
      {hint ? (
        <span className="mt-0.5 block text-2xs leading-5 text-primary-600">{hint}</span>
      ) : null}
      <span className="mt-1.5 block">{children}</span>
    </label>
  )
}

/** گروه دکمه ای — عمداً label نیست تا کلیک روی عنوان، اولین دکمه را فعال نکند */
function FieldGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="min-w-0">
      <span className="block text-xs font-bold text-primary-900">{label}</span>
      <div className="mt-1.5 flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

export type QuoteRequestProps = {
  category: SpecialVehicleCategory
  rules: SpecialVehicleRules
  onBack: () => void
  /** فهرست دسته ها برای سوییچ سریع (مثلاً در تب «حمل ویژه» برآوردگر) */
  categories?: SpecialVehicleCategory[]
  /** انتخاب دستهٔ دیگر با یک ضربه */
  onSelectCategory?: (id: string) => void
}

export function QuoteRequest({
  category,
  rules,
  onBack,
  categories,
  onSelectCategory,
}: QuoteRequestProps) {
  const [origin, setOrigin] = useState("")
  const [destination, setDestination] = useState("")
  const [distanceKm, setDistanceKm] = useState("")
  const [condition, setCondition] = useState<ConditionValue | null>(null)
  const [weightTon, setWeightTon] = useState("")
  const [dimensions, setDimensions] = useState("")
  const [needsLoadingHelp, setNeedsLoadingHelp] = useState(false)
  const [needsSpecialEquipment, setNeedsSpecialEquipment] = useState(false)
  const [preferredTime, setPreferredTime] = useState("")
  const [phone, setPhone] = useState("")
  const [company, setCompany] = useState("")
  const [leadStatus, setLeadStatus] = useState<LeadStatus>("idle")

  const showHeavyFields = HEAVY_IDS.has(category.id)
  const switcher =
    categories && onSelectCategory && categories.length > 0 ? categories : null

  // با عوض شدن دسته، وضعیت درخواست تماس قبلی پاک می شود
  useEffect(() => {
    setLeadStatus("idle")
  }, [category.id])

  const input: SpecialVehicleQuoteInput = useMemo(
    () => ({
      categoryId: category.id,
      origin: origin.trim() || null,
      destination: destination.trim() || null,
      distanceKm: distanceKm ? Number(distanceKm) : null,
      condition,
      // اگر فیلدهای سنگین برای این دسته پنهان است، مقدار قبلی وارد پیام نشود
      weightTon: showHeavyFields && weightTon ? Number(weightTon) : null,
      dimensions: showHeavyFields ? dimensions.trim() || null : null,
      needsLoadingHelp,
      needsSpecialEquipment,
      preferredTime: preferredTime.trim() || null,
      phone: phone.trim() || null,
    }),
    [
      category.id,
      origin,
      destination,
      distanceKm,
      condition,
      showHeavyFields,
      weightTon,
      dimensions,
      needsLoadingHelp,
      needsSpecialEquipment,
      preferredTime,
      phone,
    ],
  )

  const message = useMemo(() => buildQuoteMessage(category, input), [category, input])

  const trimmedPhone = phone.trim()
  const canRequestCallback = trimmedPhone.length >= MIN_PHONE_LENGTH
  const isSending = leadStatus === "sending"

  async function submitCallback() {
    if (!canRequestCallback || isSending) return
    setLeadStatus("sending")
    const src = readSource()
    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          phone: phone.trim(),
          name: "",
          service: `حمل ویژه: ${category.title}`,
          city: [origin.trim(), destination.trim()].filter(Boolean).join(" ← "),
          note: message,
          company,
          source: src?.source,
          campaign: src?.campaign,
          path: typeof window === "undefined" ? undefined : window.location.pathname,
        }),
      })
      const data = (await response.json().catch(() => null)) as { ok?: boolean } | null
      setLeadStatus(response.ok && data?.ok === true ? "ok" : "error")
    } catch {
      setLeadStatus("error")
    }
  }

  return (
    <div className="rounded-3xl border border-primary-900/10 bg-white p-4 sm:p-5 shadow-ambient text-primary-900 space-y-4">
      {/* سربرگ */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-accent-700">{"حمل ویژه"}</p>
          <h3 className="mt-0.5 text-lg font-black leading-7 text-primary-900">{category.title}</h3>
          {category.description ? (
            <p className="mt-1 text-xs leading-6 text-primary-600">{category.description}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-primary-900/15 bg-surface px-4 text-xs font-bold text-primary-700 transition hover:border-primary-900/30 hover:text-primary-900"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          {"بازگشت"}
        </button>
      </div>

      {/* سوییچ سریع بین دسته ها */}
      {switcher ? (
        <div role="group" aria-label={"نوع وسیله"} className="flex flex-wrap gap-2">
          {switcher.map((item) => {
            const active = item.id === category.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (!active) onSelectCategory?.(item.id)
                }}
                className={pillClass(active)}
              >
                {item.title}
              </button>
            )
          })}
        </div>
      ) : null}

      {/* پیام اصلی — جای قیمت */}
      <div className="rounded-2xl border border-accent-500/35 bg-accent-100/60 p-4 text-primary-900">
        <div className="flex flex-wrap items-center gap-2">
          <BadgeCheck className="h-5 w-5 shrink-0 text-accent-700" aria-hidden="true" />
          <span className="text-sm font-black text-primary-900">{"نیازمند استعلام"}</span>
          <span className="rounded-full border border-accent-500/35 bg-surface px-2.5 py-0.5 text-2xs font-bold text-accent-700">
            {"قیمت توافقی"}
          </span>
        </div>
        <p className="mt-2 text-sm leading-7 text-primary-800">{rules.quoteMessage}</p>
        {category.equipmentNote ? (
          <p className="mt-3 border-t border-accent-500/25 pt-3 text-xs leading-6 text-primary-700">
            {category.equipmentNote}
          </p>
        ) : null}
      </div>

      {/* فرم کوتاه */}
      <div className="space-y-3.5">
        <p className="text-xs leading-6 text-primary-600">
          {
            "هر چه را می‌دانید پر کنید — هیچ‌کدام اجباری نیست. هر فیلدی که پر شود، یک سوال کمتر پشت تلفن."
          }
        </p>

        <div className={gridClass}>
          <div className="min-w-0">
            <Field label={"مبدأ"}>
              <input
                className={inputClass}
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder={"مثلاً شهرک صنعتی خاوران"}
              />
            </Field>
          </div>
          <div className="min-w-0">
            <Field label={"مقصد"}>
              <input
                className={inputClass}
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={"مثلاً کرج، مهرشهر"}
              />
            </Field>
          </div>
        </div>

        <div className={gridClass}>
          <div className="min-w-0">
            <Field label={"مسافت تقریبی (کیلومتر)"} hint={"اگر نمی‌دانید خالی بگذارید"}>
              <input
                className={`${inputClass} ltr-numbers`}
                inputMode="numeric"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="45"
              />
            </Field>
          </div>
          <div className="min-w-0">
            <Field label={"زمان مورد نظر"}>
              <input
                className={inputClass}
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                placeholder={"مثلاً فردا صبح"}
              />
            </Field>
          </div>
        </div>

        <FieldGroup label={"وضعیت حرکت"}>
          {CONDITIONS.map((c) => {
            const active = condition === c.id
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCondition(active ? null : c.id)}
                className={pillClass(active)}
              >
                {c.label}
              </button>
            )
          })}
        </FieldGroup>

        {showHeavyFields ? (
          <div className={gridClass}>
            <div className="min-w-0">
              <Field label={"وزن تقریبی (تن)"} hint={"مهم‌ترین عدد برای انتخاب بارگیر"}>
                <input
                  className={`${inputClass} ltr-numbers`}
                  inputMode="decimal"
                  value={weightTon}
                  onChange={(e) => setWeightTon(e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder="3.5"
                />
              </Field>
            </div>
            <div className="min-w-0">
              <Field label={"ابعاد یا ارتفاع"}>
                <input
                  className={inputClass}
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  placeholder={"مثلاً ارتفاع دکل ۲٫۲ متر"}
                />
              </Field>
            </div>
          </div>
        ) : null}

        <FieldGroup label={"نیازهای جانبی"}>
          <button
            type="button"
            aria-pressed={needsLoadingHelp}
            onClick={() => setNeedsLoadingHelp(!needsLoadingHelp)}
            className={pillClass(needsLoadingHelp)}
          >
            {"برای بارگیری کمک لازم دارم"}
          </button>
          <button
            type="button"
            aria-pressed={needsSpecialEquipment}
            onClick={() => setNeedsSpecialEquipment(!needsSpecialEquipment)}
            className={pillClass(needsSpecialEquipment)}
          >
            {"تجهیزات ویژه لازم است"}
          </button>
        </FieldGroup>

        <Field label={"شماره تماس شما"} hint={rules.callbackNote}>
          <input
            className={`${inputClass} ltr-numbers`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value.replace(/[^0-9+]/g, ""))
              if (leadStatus === "ok" || leadStatus === "error") setLeadStatus("idle")
            }}
            placeholder="09xxxxxxxxx"
          />
        </Field>
      </div>

      {/* اطلاعاتی که کارشناس خواهد پرسید */}
      {category.requiredInfo.length > 0 ? (
        <div className="rounded-2xl border border-primary-900/10 bg-surface p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-accent-700" aria-hidden="true" />
            <span className="text-xs font-black text-primary-900">
              {"کارشناس این موارد را خواهد پرسید"}
            </span>
          </div>
          <ul className="mt-2 space-y-1 text-xs leading-6 text-primary-700">
            {category.requiredInfo.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* باکس تبدیل — تماس، واتساپ، درخواست تماس */}
      <div className="rounded-2xl border border-white/10 bg-[#141417] p-4 text-white">
        <p className="text-sm font-black">{"استعلام قیمت این دسته"}</p>
        <p className="mt-1 text-xs leading-6 text-white/70">
          {"پیام واتساپ با همین مشخصات آماده می‌شود — فقط دکمه ارسال را بزنید."}
        </p>

        <div className="mt-3.5 space-y-2.5">
          <a
            href={telLink()}
            data-analytics="call-click-estimate-quote"
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-accent-500 px-5 text-sm font-black text-[#0A0A0C] transition hover:bg-accent-600"
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            {rules.contactCta}
            <span className="ltr-numbers font-black">{site.primaryPhone.display}</span>
          </a>
          <a
            href={waLink(message)}
            target="_blank"
            rel="noopener noreferrer"
            data-analytics="whatsapp-click-estimate-quote"
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#15803D] px-5 text-sm font-bold text-white transition hover:bg-[#166534]"
          >
            <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
            {rules.whatsappCta}
          </a>
        </div>

        <div className="mt-3.5 border-t border-white/10 pt-3.5">
          {!canRequestCallback ? (
            <p className="text-2xs leading-5 text-white/60">
              {"با وارد کردن شماره در فرم بالا، می‌توانید درخواست تماس اپراتور هم ثبت کنید."}
            </p>
          ) : leadStatus === "ok" ? (
            <p role="status" className="flex items-start gap-2 text-sm leading-6 text-[#86EFAC]">
              <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {"درخواست تماس ثبت شد. همکاران ما با شماره "}
                <span className="ltr-numbers font-bold">{trimmedPhone}</span>
                {" تماس می‌گیرند."}
              </span>
            </p>
          ) : (
            <>
              <button
                type="button"
                onClick={submitCallback}
                disabled={isSending}
                aria-busy={isSending}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-[#24242A] px-5 text-sm font-bold text-white transition hover:border-white/35 hover:bg-[#2E2E35] disabled:cursor-wait disabled:opacity-70"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {isSending ? "در حال ثبت…" : "با من تماس بگیرید"}
                {!isSending ? (
                  <span className="ltr-numbers font-black">{trimmedPhone}</span>
                ) : null}
              </button>
              {leadStatus === "error" ? (
                <p role="alert" className="mt-2 text-xs leading-6 text-[#FCD34D]">
                  {
                    "ثبت درخواست انجام نشد. لطفاً از دکمه واتساپ استفاده کنید — مشخصات شما آماده ارسال است."
                  }
                </p>
              ) : null}
            </>
          )}

          {/* تله ربات — برای انسان دیده نمی شود */}
          <div className="sr-only" aria-hidden="true">
            <label>
              {"نام شرکت"}
              <input
                type="text"
                name="company"
                tabIndex={-1}
                autoComplete="off"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className={`${inputClass} sr-only`}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
