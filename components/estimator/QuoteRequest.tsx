"use client"

/**
 * فرم استعلام حمل ویژه — دسته‌های «قیمت توافقی»
 * ═══════════════════════════════════════════════════
 * ون، مینی‌بوس، کامیونت، آمبولانس، بابکت، مینی‌بیل و لیفتراک.
 *
 * قانون طراحی: این صفحه نباید مثل خطا به نظر برسد.
 * مشتری نباید احساس کند سیستم «نتوانسته» قیمت بدهد؛ باید بفهمد
 * این دسته ذاتاً توافقی است و اعلام عدد بدون دیدن شرایط، غیرحرفه‌ای است.
 *
 * هیچ عددی در این کامپوننت محاسبه یا نمایش داده نمی‌شود.
 */

import { useMemo, useState } from "react"
import { ArrowRight, BadgeCheck, Phone, Send, ShieldCheck } from "lucide-react"
import type {
  SpecialVehicleCategory,
  SpecialVehicleQuoteInput,
  SpecialVehicleRules,
} from "@/pricing/special-vehicles"
import { buildQuoteMessage } from "@/pricing/special-vehicles"
import { site, telLink, waLink } from "@/config/site"

type ConditionValue = "running" | "not-running" | "unknown"

const CONDITIONS: Array<{ id: ConditionValue; label: string }> = [
  { id: "running", label: "روشن می‌شود" },
  { id: "not-running", label: "خاموش / بدون حرکت" },
  { id: "unknown", label: "مطمئن نیستم" },
]

/** دسته‌هایی که وزن و ابعاد برایشان تعیین‌کننده است */
const HEAVY_IDS = new Set(["bobcat", "mini-excavator", "forklift", "kamyonet"])

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="block text-xs font-bold text-surface">{label}</span>
      {hint ? <span className="mt-0.5 block text-2xs text-primary-500">{hint}</span> : null}
      <span className="mt-1.5 block">{children}</span>
    </label>
  )
}

const inputClass =
  "w-full rounded-2xl border border-primary-700 bg-primary-900 px-3.5 py-2.5 text-sm text-surface outline-none transition placeholder:text-primary-600 focus:border-accent-500/60"

export function QuoteRequest({
  category,
  rules,
  onBack,
}: {
  category: SpecialVehicleCategory
  rules: SpecialVehicleRules
  onBack: () => void
}) {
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

  const showHeavyFields = HEAVY_IDS.has(category.id)

  const input: SpecialVehicleQuoteInput = useMemo(
    () => ({
      categoryId: category.id,
      origin: origin.trim() || null,
      destination: destination.trim() || null,
      distanceKm: distanceKm ? Number(distanceKm) : null,
      condition,
      weightTon: weightTon ? Number(weightTon) : null,
      dimensions: dimensions.trim() || null,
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
      weightTon,
      dimensions,
      needsLoadingHelp,
      needsSpecialEquipment,
      preferredTime,
      phone,
    ],
  )

  const message = useMemo(() => buildQuoteMessage(category, input), [category, input])

  return (
    <div className="space-y-4">
      {/* سربرگ */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-primary-500">
            {"حمل ویژه"}
          </p>
          <h3 className="text-base font-black text-surface">{category.title}</h3>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-primary-600 px-4 text-xs font-bold text-primary-500 transition hover:text-surface"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          {"بازگشت"}
        </button>
      </div>

      {/* پیام اصلی — جای قیمت */}
      <div className="rounded-3xl border border-accent-500/40 bg-accent-500/10 p-4">
        <div className="flex items-center gap-2">
          <BadgeCheck className="h-5 w-5 text-accent-100" aria-hidden="true" />
          <span className="text-sm font-black text-accent-100">
            {"نیازمند استعلام"}
          </span>
          <span className="rounded-full bg-accent-500/20 px-2.5 py-0.5 text-2xs font-bold text-accent-100">
            {"قیمت توافقی"}
          </span>
        </div>
        <p className="mt-2 text-xs leading-6 text-accent-100/85">{rules.quoteMessage}</p>
        {category.equipmentNote ? (
          <p className="mt-2 border-t border-accent-500/20 pt-2 text-2xs leading-6 text-accent-100/70">
            {category.equipmentNote}
          </p>
        ) : null}
      </div>

      {/* فرم کوتاه */}
      <div className="space-y-3.5 rounded-3xl border border-primary-700 bg-primary-800 p-4">
        <p className="text-xs leading-6 text-primary-500">
          {
            "هر چه را می‌دانید پر کنید — هیچ‌کدام اجباری نیست. هر فیلدی که پر شود، یک سوال کمتر پشت تلفن."
          }
        </p>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label={"مبدأ"}>
            <input
              className={inputClass}
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder={"مثلاً شهرک صنعتی خاوران"}
            />
          </Field>
          <Field label={"مقصد"}>
            <input
              className={inputClass}
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder={"مثلاً کرج، مهرشهر"}
            />
          </Field>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field
            label={"مسافت تقریبی (کیلومتر)"}
            hint={"اگر نمی‌دانید خالی بگذارید"}
          >
            <input
              className={`${inputClass} ltr-numbers`}
              inputMode="numeric"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="45"
            />
          </Field>
          <Field label={"زمان مورد نظر"}>
            <input
              className={inputClass}
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              placeholder={"مثلاً فردا صبح"}
            />
          </Field>
        </div>

        <Field label={"وضعیت حرکت"}>
          <span className="flex flex-wrap gap-2">
            {CONDITIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCondition(condition === c.id ? null : c.id)}
                className={
                  condition === c.id
                    ? "rounded-full border border-accent-500/60 bg-accent-500/15 px-3.5 py-2 text-xs font-bold text-accent-100"
                    : "rounded-full border border-primary-700 px-3.5 py-2 text-xs font-bold text-primary-500 transition hover:text-surface"
                }
              >
                {c.label}
              </button>
            ))}
          </span>
        </Field>

        {showHeavyFields ? (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field
              label={"وزن تقریبی (تن)"}
              hint={"مهم‌ترین عدد برای انتخاب بارگیر"}
            >
              <input
                className={`${inputClass} ltr-numbers`}
                inputMode="decimal"
                value={weightTon}
                onChange={(e) => setWeightTon(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="3.5"
              />
            </Field>
            <Field label={"ابعاد یا ارتفاع"}>
              <input
                className={inputClass}
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder={"مثلاً ارتفاع دکل ۲٫۲ متر"}
              />
            </Field>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setNeedsLoadingHelp(!needsLoadingHelp)}
            className={
              needsLoadingHelp
                ? "rounded-full border border-accent-500/60 bg-accent-500/15 px-3.5 py-2 text-xs font-bold text-accent-100"
                : "rounded-full border border-primary-700 px-3.5 py-2 text-xs font-bold text-primary-500 transition hover:text-surface"
            }
          >
            {"برای بارگیری کمک لازم دارم"}
          </button>
          <button
            type="button"
            onClick={() => setNeedsSpecialEquipment(!needsSpecialEquipment)}
            className={
              needsSpecialEquipment
                ? "rounded-full border border-accent-500/60 bg-accent-500/15 px-3.5 py-2 text-xs font-bold text-accent-100"
                : "rounded-full border border-primary-700 px-3.5 py-2 text-xs font-bold text-primary-500 transition hover:text-surface"
            }
          >
            {"تجهیزات ویژه لازم است"}
          </button>
        </div>

        <Field
          label={"شماره تماس شما"}
          hint={rules.callbackNote}
        >
          <input
            className={`${inputClass} ltr-numbers`}
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9+]/g, ""))}
            placeholder="09xxxxxxxxx"
          />
        </Field>
      </div>

      {/* اطلاعاتی که کارشناس خواهد پرسید */}
      {category.requiredInfo.length > 0 ? (
        <div className="rounded-3xl border border-primary-700 bg-primary-800/60 p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary-500" aria-hidden="true" />
            <span className="text-xs font-black text-surface">
              {
                "کارشناس این موارد را خواهد پرسید"
              }
            </span>
          </div>
          <ul className="mt-2 space-y-1 text-2xs leading-6 text-primary-500">
            {category.requiredInfo.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* مسیرهای تماس */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <a
          href={telLink()}
          data-analytics="call-click-quote"
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-accent-500 px-4 text-sm font-black text-primary-900 transition hover:brightness-105"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          {rules.contactCta}
          <span className="ltr-numbers font-bold">{site.primaryPhone.display}</span>
        </a>
        <a
          href={waLink(message)}
          target="_blank"
          rel="noopener noreferrer"
          data-analytics="whatsapp-click-quote"
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-success-600/50 bg-success-600/15 px-4 text-sm font-black text-success-100 transition hover:bg-success-600/25"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {rules.whatsappCta}
        </a>
      </div>

      <p className="text-center text-2xs leading-6 text-primary-500">
        {
          "پیام واتساپ با همین مشخصات آماده می‌شود — فقط دکمهٔ ارسال را بزنید."
        }
      </p>
    </div>
  )
}
