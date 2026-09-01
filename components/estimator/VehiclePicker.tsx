"use client"

/**
 * ------------------------------------------------------------------
 * انتخاب خودرو برای یدک‌کش — برند ← مدل ← گروه تعرفه
 * ------------------------------------------------------------------
 * مشتری هرگز لازم نیست بداند «گروه دوم» چیست. او فقط برند
 * و مدل خودرویش را می‌زند؛ سامانه گروه تعرفه را از روی کاتالوگ
 * پیدا می‌کند و فقط برای شفافیت نشانش می‌دهد.
 *
 * دو قاعده جدی این کامپوننت:
 *   ۱) هیچ تطابق تقریبی. مدلی که در کاتالوگ نیست، به نزدیک‌ترین
 *      گروه نسبت داده نمی‌شود — به کارشناس ارجاع می‌شود.
 *   ۲) گروه پنجم عدد نمی‌گیرد؛ همینجا با برچسب «توافقی» اعلام می‌شود.
 */

import { useMemo, useState } from "react"
import { CircleHelp, Info, Search } from "lucide-react"

import type { YadakVehicle } from "@/pricing/vehicle-catalog"
import { searchVehicles, vehicleBrands, vehiclesOfBrand } from "@/pricing/vehicle-catalog"
import type { YadakTariffGroup } from "@/pricing/yadak-tariff"
import { findTariffGroup, findTariffVariant } from "@/pricing/yadak-tariff"
import { formatMoney } from "@/pricing/format"

const faNum = (n: number) => n.toLocaleString("fa-IR")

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
      aria-pressed={selected ? "true" : "false"}
      className={`min-h-14 rounded-2xl border p-3 text-start transition active:scale-[0.98] ${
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
        <span className="mt-0.5 block text-[11px] leading-5 text-primary-500">
          {hint}
        </span>
      ) : null}
    </button>
  )
}

export type VehiclePickerProps = {
  /** کاتالوگ خودرو — همان داده‌ای که از KV می‌آید */
  vehicles: YadakVehicle[]
  /** گروه‌های تعرفه — برای نمایش ورودی و نرخ کیلومتری */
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

  const [brandId, setBrandId] = useState<string | null>(selected?.brandId ?? null)
  const [query, setQuery] = useState("")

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
      {/* ─── جستجوی مستقیم — میان‌بر برای کاربری که نام مدلش را می‌داند ─── */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-500"
          aria-hidden="true"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="نام خودرو را بنویسید — مانند پژو ۲۰۶ یا Peugeot 206"
          className="w-full rounded-2xl border border-primary-600 bg-primary-800 px-4 py-3 pe-10 text-sm text-surface outline-none transition placeholder:text-primary-500 focus:border-accent-500"
          aria-label="جستجوی مدل خودرو"
        />
      </div>

      {trimmed.length >= 2 ? (
        results.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5">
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
          <p className="flex items-start gap-2 rounded-2xl border border-accent-500/40 bg-accent-500/10 p-3.5 text-xs leading-6 text-accent-100">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
              aria-hidden="true"
            />
            <span>
              مدل خودرو در فهرست تعرفه موجود نیست. می‌توانید از فهرست برندها انتخاب کنید؛
              اگر همانجا هم نبود، قیمت را کارشناس اعلام می‌کند.
            </span>
          </p>
        )
      ) : null}

      {/* ─── گام ۱: برند ─── */}
      {trimmed.length < 2 ? (
        <div className="space-y-2.5">
          <p className="text-xs font-black text-primary-400">۱) برند خودرو</p>
          <div className="grid grid-cols-2 gap-2.5">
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
      ) : null}

      {/* ─── گام ۲: مدل دقیق ─── */}
      {trimmed.length < 2 && brandId ? (
        <div className="space-y-2.5">
          <p className="text-xs font-black text-primary-400">۲) مدل دقیق خودرو</p>
          <div className="grid grid-cols-2 gap-2.5">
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

      <SelectedVehiclePanel vehicle={selected} groups={groups} currency={currency} />
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   پنل تأیید — «خودروی شما: X / گروه تعرفه: گروه ۲»
   همین پنل تنها جایی است که مشتری اسم گروه را می‌بیند — فقط برای
   شفافیت، نه برای اینکه لازم باشد چیزی درباره‌اش بداند.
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
        <CircleHelp
          className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
          aria-hidden="true"
        />
        <span>
          گروه تعرفه را لازم نیست شما انتخاب کنید؛ به محض انتخاب مدل، سامانه خودش از روی
          نرخ‌نامه تشخیص می‌دهد.
        </span>
      </p>
    )
  }

  const group = findTariffGroup(groups, vehicle.tariffGroup)
  const variant = findTariffVariant(group, vehicle.variantId)

  /* ۱) مدلی که نرخ‌نامه تکلیفش را قطعی نکرده — هرگز حدس نمی‌زنیم */
  if (vehicle.needsReview || vehicle.tariffGroup == null || !group || !group.enabled) {
    return (
      <div className="rounded-2xl border border-accent-500/40 bg-accent-500/10 p-4">
        <p className="text-sm font-black text-accent-100">نیاز به بررسی کارشناس</p>
        <p className="mt-1.5 text-xs leading-6 text-accent-100/90">
          خودروی شما: <b>{vehicle.model}</b> ({vehicle.brand}) — نرخ‌نامه گروه تعرفه این
          خودرو را به صورت قطعی مشخص نکرده است؛ پس به جای حدس زدن، قیمت را کارشناس اعلام
          می‌کند.
        </p>
      </div>
    )
  }

  /* ۲) گروه پنجم — توافقی. هرگز عدد خودکار، هرگز سقوط به گروه چهارم */
  if (group.pricingMode === "quote") {
    return (
      <div className="rounded-2xl border border-accent-500/40 bg-accent-500/10 p-4">
        <p className="text-sm font-black text-accent-100">
          خودروی شما: {vehicle.model} — وضعیت قیمت: توافقی
        </p>
        <p className="mt-1.5 text-xs leading-6 text-accent-100/90">
          این نوع خودرو در گروه خودروهای توافقی قرار می‌گیرد و قیمت پس از بررسی شرایط حمل
          توسط کارشناس اعلام می‌شود.
        </p>
      </div>
    )
  }

  /* ۳) مسیر عادی — گروه فرمولی پیدا شد */
  const entryFee = variant ? variant.entryFee : group.entryFee
  const perKm = variant ? variant.perKm : group.perKm

  return (
    <div className="rounded-2xl border border-success-600/40 bg-success-600/10 p-4">
      <p className="text-sm font-black text-surface">
        خودروی شما: {vehicle.model}  /  گروه تعرفه: {group.label}
        {variant ? ` — ${variant.label}` : ""}
      </p>
      <dl className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-primary-800/70 p-2.5">
          <dt className="text-primary-400">ورودی اعزام</dt>
          <dd className="mt-0.5 font-black text-surface">
            {formatMoney(entryFee, currency)}
          </dd>
        </div>
        <div className="rounded-xl bg-primary-800/70 p-2.5">
          <dt className="text-primary-400">نرخ هر کیلومتر</dt>
          <dd className="mt-0.5 font-black text-surface">
            {formatMoney(perKm, currency)}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-[11px] leading-5 text-primary-500">
        گروه تعرفه خودکار از نرخ‌نامه خوانده شد؛ لازم نیست چیزی درباره گروه‌ها بدانید.
      </p>
    </div>
  )
}
