"use client"

/**
 * ------------------------------------------------------------------
 * انتخاب خودرو برای یدک‌کش — انتخاب سریع ← برند ← مدل
 * ------------------------------------------------------------------
 * مشتری فقط برند و مدل خودرویش را می‌زند؛ سامانه مبلغ ورودی و
 * نرخ کیلومتری همان خودرو را پیدا می‌کند و برای شفافیت نشان می‌دهد.
 *
 * دو قاعده جدی این کامپوننت:
 *   ۱) هیچ تطابق تقریبی. مدلی که در فهرست خودروها نیست، به نزدیک‌ترین
 *      دسته نسبت داده نمی‌شود — به کارشناس ارجاع می‌شود.
 *   ۲) خودروهای توافقی عدد نمی‌گیرند؛ همین‌جا با برچسب «توافقی» اعلام می‌شوند.
 */

import { useEffect, useMemo, useState } from "react"
import { ChevronDown, CircleHelp, Info, Search } from "lucide-react"

import type { YadakVehicle } from "@/pricing/vehicle-catalog"
import { searchVehicles, vehicleBrands, vehiclesOfBrand } from "@/pricing/vehicle-catalog"
import type { YadakTariffGroup } from "@/pricing/yadak-tariff"
import { findTariffGroup, findTariffVariant } from "@/pricing/yadak-tariff"
import { formatMoney } from "@/pricing/format"

const faNum = (n: number) => n.toLocaleString("fa-IR")

/** شناسه‌های خودروهای پرتکرار — فقط شناسه؛ قیمت همیشه از داده‌ها خوانده می‌شود */
const QUICK_PICK_IDS: readonly string[] = [
  "pride",
  "peugeot-206",
  "peugeot-207",
  "peugeot-pars",
  "samand",
  "quick",
  "dena",
  "tara",
  "tiba",
  "shahin",
]
const QUICK_PICK_LIMIT = 8
const QUICK_PICK_MIN = 4

function Chip({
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
      title={hint ? `${label} — ${hint}` : label}
      aria-pressed={selected ? "true" : "false"}
      className={`flex min-h-12 w-full min-w-0 flex-col justify-center rounded-2xl border px-3 py-2.5 text-start transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/40 ${
        selected
          ? "border-accent-500 bg-accent-100/60 shadow-ambient"
          : "border-primary-900/12 bg-surface hover:border-primary-900/25 hover:bg-white"
      }`}
    >
      <span className="block min-w-0 break-words text-sm font-black leading-6 text-primary-900">
        {label}
      </span>
      {hint ? (
        <span
          className={`block min-w-0 truncate text-[11px] leading-5 ${
            selected ? "text-accent-700" : "text-primary-500"
          }`}
        >
          {hint}
        </span>
      ) : null}
    </button>
  )
}

export type VehiclePickerProps = {
  /** فهرست خودروها — همان داده‌ای که از KV می‌آید */
  vehicles: YadakVehicle[]
  /** دسته‌های قیمت — برای نمایش ورودی و نرخ کیلومتری */
  groups: YadakTariffGroup[]
  /** شناسه مدل انتخاب‌شده */
  value: string | null
  onChange: (vehicleId: string | null) => void
  currency: string
}

export function VehiclePicker({
  vehicles,
  groups,
  value,
  onChange,
  currency,
}: VehiclePickerProps) {
  const pool = useMemo(() => vehicles.filter((v) => v.enabled), [vehicles])
  const selected = useMemo(() => pool.find((v) => v.id === value) ?? null, [pool, value])

  /* ─── خودروهای پرتکرار — پویا از روی داده‌های فعال ─── */
  const quickPicks = useMemo(() => {
    const byId = new Map(pool.map((v) => [v.id, v] as const))
    const picks: YadakVehicle[] = []
    for (const id of QUICK_PICK_IDS) {
      if (picks.length >= QUICK_PICK_LIMIT) break
      const v = byId.get(id)
      if (v) picks.push(v)
    }
    if (picks.length < QUICK_PICK_MIN) {
      const taken = new Set(picks.map((p) => p.id))
      for (const v of pool) {
        if (picks.length >= QUICK_PICK_LIMIT) break
        if (!taken.has(v.id)) {
          picks.push(v)
          taken.add(v.id)
        }
      }
    }
    return picks
  }, [pool])

  const quickPickIds = useMemo(() => new Set(quickPicks.map((v) => v.id)), [quickPicks])

  const [brandId, setBrandId] = useState<string | null>(selected?.brandId ?? null)
  const [query, setQuery] = useState("")
  const [showAllBrands, setShowAllBrands] = useState<boolean>(
    () => selected != null && !quickPickIds.has(selected.id),
  )

  /* اگر خودروی انتخاب‌شده در انتخاب سریع نیست، فهرست کامل باز می‌شود */
  useEffect(() => {
    if (selected && !quickPickIds.has(selected.id)) setShowAllBrands(true)
  }, [selected, quickPickIds])

  const brands = useMemo(() => vehicleBrands(pool), [pool])
  const trimmed = query.trim()

  const results = useMemo(
    () => (trimmed.length >= 2 ? searchVehicles(pool, trimmed, 24) : []),
    [pool, trimmed],
  )

  const models = useMemo(
    () => (brandId ? vehiclesOfBrand(pool, brandId) : []),
    [pool, brandId],
  )

  const pick = (vehicle: YadakVehicle) => {
    setBrandId(vehicle.brandId)
    setQuery("")
    onChange(vehicle.id)
  }

  return (
    <div className="animate-step-in space-y-4">
      {/* ─── جستجوی مستقیم — میانبر برای کاربری که نام مدلش را می‌داند ─── */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-500"
          aria-hidden="true"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="نام خودرو را بنویسید — مانند پژو ۲۰۶ یا Peugeot 206"
          className="min-h-12 w-full rounded-2xl border border-primary-900/15 bg-white py-3 ps-10 pe-11 text-base text-primary-900 outline-none transition placeholder:text-primary-500 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 sm:text-sm"
          aria-label="جستجوی مدل خودرو"
        />
        {query.length > 0 ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="پاک کردن جستجو"
            className="absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-lg leading-none text-primary-500 transition hover:bg-surface hover:text-primary-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/40"
          >
            <span aria-hidden="true">×</span>
          </button>
        ) : null}
      </div>

      {/* ─── نتایج جستجو ─── */}
      {trimmed.length >= 2 ? (
        results.length > 0 ? (
          <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:grid-cols-[repeat(3,minmax(0,1fr))]">
            {results.map((v) => (
              <Chip
                key={v.id}
                selected={value === v.id}
                label={v.model}
                hint={v.brand}
                onClick={() => pick(v)}
              />
            ))}
          </div>
        ) : (
          <p className="flex items-start gap-2 rounded-2xl border border-accent-500/40 bg-accent-100/60 p-3.5 text-xs leading-6 text-primary-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" aria-hidden="true" />
            <span>
              این مدل در فهرست خودروها پیدا نشد. جستجو را پاک کنید و از{" "}
              <b className="text-accent-700">فهرست همه برندها</b> انتخاب کنید؛ اگر آنجا هم
              نبود، قیمت را کارشناس اعلام می‌کند.
            </span>
          </p>
        )
      ) : null}

      {trimmed.length < 2 ? (
        <>
          {/* ─── انتخاب سریع: پرتکرارترین خودروها ─── */}
          {quickPicks.length > 0 ? (
            <section className="space-y-2.5" aria-label="پرتکرارترین خودروها">
              <p className="text-xs font-black text-primary-500">
                پرتکرارترین خودروها (انتخاب سریع)
              </p>
              <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:grid-cols-[repeat(4,minmax(0,1fr))]">
                {quickPicks.map((v) => (
                  <Chip
                    key={v.id}
                    selected={value === v.id}
                    label={v.model}
                    hint={v.brand}
                    onClick={() => pick(v)}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {/* ─── فهرست کامل برندها و مدل‌ها ─── */}
          <div className="rounded-2xl border border-primary-900/15 bg-white">
            <button
              type="button"
              onClick={() => setShowAllBrands((open) => !open)}
              aria-expanded={showAllBrands ? "true" : "false"}
              aria-controls="vehicle-picker-all-brands"
              className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-start text-sm font-black text-primary-900 transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/40"
            >
              <span className="min-w-0 truncate">انتخاب از فهرست همه برندها</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-primary-500 transition-transform ${
                  showAllBrands ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {showAllBrands ? (
              <div
                id="vehicle-picker-all-brands"
                className="space-y-4 border-t border-primary-900/10 p-3 sm:p-4"
              >
                {/* گام ۱: برند */}
                <div className="space-y-2.5">
                  <p className="text-xs font-black text-primary-500">۱) برند خودرو</p>
                  <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:grid-cols-[repeat(3,minmax(0,1fr))]">
                    {brands.map((b) => (
                      <Chip
                        key={b.id}
                        selected={brandId === b.id}
                        label={b.label}
                        hint={`${faNum(b.count)} مدل`}
                        onClick={() => {
                          setBrandId(b.id)
                          if (selected && selected.brandId !== b.id) onChange(null)
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* گام ۲: مدل دقیق */}
                {brandId ? (
                  <div className="space-y-2.5">
                    <p className="text-xs font-black text-primary-500">۲) مدل دقیق خودرو</p>
                    <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:grid-cols-[repeat(3,minmax(0,1fr))]">
                      {models.map((v) => (
                        <Chip
                          key={v.id}
                          selected={value === v.id}
                          label={v.model}
                          onClick={() => pick(v)}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      <SelectedVehiclePanel vehicle={selected} groups={groups} currency={currency} />
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   پنل تأیید — «خودروی شما: X» به‌همراه ورودی و نرخ کیلومتری
   مشتری لازم نیست چیزی درباره دسته‌بندی داخلی قیمت بداند.
   ═══════════════════════════════════════════════════════════ */

function SelectedVehiclePanel({
  vehicle,
  groups,
  currency,
}: {
  vehicle: YadakVehicle | null
  groups: YadakTariffGroup[]
  currency: string
}) {
  if (!vehicle) {
    return (
      <p className="flex items-start gap-2 text-xs leading-6 text-primary-500">
        <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" aria-hidden="true" />
        <span>برند و مدل خودرو را انتخاب کنید؛ قیمت دقیقاً برای همان خودرو حساب می‌شود.</span>
      </p>
    )
  }

  const group = findTariffGroup(groups, vehicle.tariffGroup)
  const variant = findTariffVariant(group, vehicle.variantId)

  /* ۱) مدلی که قیمتش قطعی نشده — هرگز حدس نمی‌زنیم */
  if (vehicle.needsReview || vehicle.tariffGroup == null || !group || !group.enabled) {
    return (
      <div className="rounded-2xl border border-accent-500/40 bg-accent-100/60 p-4 text-primary-900">
        <p className="text-sm font-black text-accent-700">نیاز به بررسی کارشناس</p>
        <p className="mt-1.5 text-xs leading-6">
          خودروی شما: <b>{vehicle.model}</b> ({vehicle.brand}) — این خودرو نرخ ثابت ندارد؛
          پس به جای حدس زدن، کارشناس مبلغ دقیق را اعلام می‌کند.
        </p>
      </div>
    )
  }

  /* ۲) خودروی توافقی — هرگز عدد خودکار، هرگز جایگزینی با دسته دیگر */
  if (group.pricingMode === "quote") {
    return (
      <div className="rounded-2xl border border-accent-500/40 bg-accent-100/60 p-4 text-primary-900">
        <p className="text-sm font-black">
          خودروی شما: {vehicle.model} — وضعیت قیمت:{" "}
          <span className="text-accent-700">توافقی</span>
        </p>
        <p className="mt-1.5 text-xs leading-6">
          قیمت این نوع خودرو ثابت نیست و پس از بررسی شرایط حمل توسط کارشناس اعلام می‌شود.
        </p>
      </div>
    )
  }

  /* ۳) مسیر عادی — قیمت فرمولی پیدا شد */
  const entryFee = variant ? variant.entryFee : group.entryFee
  const perKm = variant ? variant.perKm : group.perKm

  return (
    <div className="rounded-2xl border border-success-600/35 bg-success-100/60 p-4">
      <p className="text-sm font-black text-primary-900">خودروی شما: {vehicle.model}</p>
      <dl className="mt-2.5 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 text-xs">
        <div className="min-w-0 rounded-xl border border-primary-900/10 bg-white p-2.5">
          <dt className="text-primary-500">ورودی اعزام</dt>
          <dd className="mt-0.5 break-words font-black text-primary-900">
            {formatMoney(entryFee, currency)}
          </dd>
        </div>
        <div className="min-w-0 rounded-xl border border-primary-900/10 bg-white p-2.5">
          <dt className="text-primary-500">نرخ هر کیلومتر</dt>
          <dd className="mt-0.5 break-words font-black text-primary-900">
            {formatMoney(perKm, currency)}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-[11px] leading-5 text-primary-500">
        این مبلغ‌ها برای همین خودرو ثبت شده است؛ چیز دیگری لازم نیست انتخاب کنید.
      </p>
    </div>
  )
}
