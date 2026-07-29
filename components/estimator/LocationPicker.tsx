"use client"

import { useEffect, useRef, useState } from "react"
import { History, LoaderCircle, LocateFixed, MapPin, Search, Star } from "lucide-react"

import { searchAddresses, type GeocodeResult } from "@/lib/geocoding"
import {
  addRecentLocation,
  describePoint,
  getRecentLocations,
  getSavedLocations,
  isSavedLocation,
  normalizeFa,
  placeToPoint,
  searchPlaces,
  toggleSavedLocation,
  type LocationPoint,
  type Place,
} from "@/lib/locations"

export type LocationPickerProps = {
  label: string
  placeholder?: string
  value: LocationPoint | null
  onChange: (point: LocationPoint) => void
  /** فعال‌سازی حالت پین روی نقشه — توسط والد مدیریت می‌شود */
  onPinRequest?: () => void
  pinActive?: boolean
}

/** پیشنهاد یکپارچه — ترکیب نتایج محلی (فوری) و نتایج زنده نقشه */
type Suggestion = {
  id: string
  name: string
  detail?: string
  point: LocationPoint
}

const KIND_LABEL: Record<string, string> = {
  city: "شهر",
  road: "جاده",
}

function localSuggestions(query: string): Suggestion[] {
  return searchPlaces(query).map((place: Place) => ({
    id: `local-${place.id}`,
    name: place.name,
    detail: KIND_LABEL[place.kind] ?? "محله",
    point: placeToPoint(place),
  }))
}

function mergeSuggestions(local: Suggestion[], remote: GeocodeResult[]): Suggestion[] {
  const merged = [...local.slice(0, 4)]
  const seen = new Set(merged.map((s) => normalizeFa(s.name)))
  for (const r of remote) {
    const key = normalizeFa(r.name)
    if (seen.has(key)) continue
    seen.add(key)
    merged.push({
      id: `geo-${r.id}`,
      name: r.name,
      detail: r.detail,
      point: { ...describePoint(r.lat, r.lon), name: r.name, source: "place" },
    })
    if (merged.length >= 8) break
  }
  return merged
}

/**
 * انتخابگر مکان پیشرفته — جست‌وجوی زنده آدرس، خیابان و محله روی نقشه واقعی
 * (با تکمیل خودکار)، نتایج فوری آفلاین، مکان‌یابی GPS، مکان‌های اخیر و
 * ذخیره‌شده. تماماً سمت کلاینت و سازگار با خروجی استاتیک.
 */
export function LocationPicker({
  label,
  placeholder = "نام محله، خیابان یا شهر را بنویسید…",
  value,
  onChange,
  onPinRequest,
  pinActive,
}: LocationPickerProps) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Suggestion[]>([])
  const [remoteBusy, setRemoteBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [gpsBusy, setGpsBusy] = useState(false)
  const [gpsError, setGpsError] = useState<string | null>(null)
  const [recent, setRecent] = useState<LocationPoint[]>([])
  const [saved, setSaved] = useState<LocationPoint[]>([])
  const rootRef = useRef<HTMLDivElement | null>(null)
  const latestQuery = useRef("")

  useEffect(() => {
    setRecent(getRecentLocations())
    setSaved(getSavedLocations())
  }, [])

  // بستن لیست با کلیک بیرون
  useEffect(() => {
    function onDocClick(e: Event) {
      if (
        rootRef.current &&
        e.target instanceof Node &&
        !rootRef.current.contains(e.target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener("pointerdown", onDocClick)
    return () => document.removeEventListener("pointerdown", onDocClick)
  }, [])

  // جست‌وجوی زنده آدرس — با تاخیر کوتاه پس از توقف تایپ، بدون مسدود کردن نتایج فوری
  useEffect(() => {
    latestQuery.current = query
    const q = query.trim()
    if (q.length < 2) {
      setRemoteBusy(false)
      return
    }
    setRemoteBusy(true)
    const timer = window.setTimeout(async () => {
      const remote = await searchAddresses(q)
      // اگر کاربر در این فاصله عبارت را تغییر داده باشد، نتیجه قدیمی نمایش داده نمی‌شود
      if (latestQuery.current.trim() !== q) return
      setResults(mergeSuggestions(localSuggestions(q), remote))
      setRemoteBusy(false)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [query])

  function choose(point: LocationPoint) {
    onChange(point)
    addRecentLocation(point)
    setRecent(getRecentLocations())
    setQuery("")
    setResults([])
    setOpen(false)
    setGpsError(null)
  }

  function useGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError("مرورگر شما از مکان‌یابی پشتیبانی نمی‌کند. از جست‌وجو استفاده کنید.")
      return
    }
    setGpsBusy(true)
    setGpsError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsBusy(false)
        const p = describePoint(pos.coords.latitude, pos.coords.longitude)
        choose({ ...p, name: `موقعیت فعلی (${p.name})`, source: "gps" })
      },
      () => {
        setGpsBusy(false)
        setGpsError("دسترسی به موقعیت ممکن نشد. از جست‌وجو یا پین روی نقشه استفاده کنید.")
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    )
  }

  const hasQuery = query.trim().length > 0
  const showSuggestions =
    open &&
    (hasQuery
      ? results.length > 0 || query.trim().length >= 2
      : recent.length > 0 || saved.length > 0)

  return (
    <div ref={rootRef} className="relative">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-surface">{label}</span>
        {value ? (
          <button
            type="button"
            onClick={() => {
              const next = toggleSavedLocation(value)
              setSaved(next)
            }}
            className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold text-accent-100/80 transition hover:text-accent-100"
            aria-label="ذخیره این مکان"
          >
            <Star
              className={`h-4 w-4 ${isSavedLocation(value) ? "fill-accent-500 text-accent-500" : ""}`}
              aria-hidden="true"
            />
            {isSavedLocation(value) ? "ذخیره شد" : "ذخیره مکان"}
          </button>
        ) : null}
      </div>

      {/* مکان انتخاب‌شده */}
      {value ? (
        <div className="mb-2 flex items-center justify-between gap-3 rounded-2xl border border-accent-500/30 bg-primary-800 px-4 py-3">
          <span className="flex items-center gap-2 text-sm font-bold text-accent-100">
            <MapPin className="h-4 w-4 shrink-0 text-accent-500" aria-hidden="true" />
            {value.name}
          </span>
        </div>
      ) : null}

      {/* جست‌وجو */}
      <div className="flex items-stretch gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-primary-500"
            aria-hidden="true"
          />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={query}
            placeholder={value ? "تغییر مکان…" : placeholder}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              const q = String(e.target.value)
              setQuery(q)
              setResults(localSuggestions(q))
              setOpen(true)
            }}
            className="min-h-12 w-full rounded-2xl border border-primary-600 bg-primary-800 ps-11 pe-4 text-base font-medium text-surface placeholder:text-primary-500 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/30 sm:text-sm"
            aria-label={label}
          />
        </div>
        <button
          type="button"
          onClick={useGps}
          disabled={gpsBusy}
          className="flex min-h-12 items-center gap-1.5 rounded-2xl border border-primary-600 bg-primary-800 px-3.5 text-xs font-bold text-surface transition hover:border-accent-500/50 active:scale-95 disabled:opacity-60"
          aria-label="استفاده از موقعیت فعلی من"
        >
          {gpsBusy ? (
            <LoaderCircle
              className="h-5 w-5 animate-spin text-accent-500"
              aria-hidden="true"
            />
          ) : (
            <LocateFixed className="h-5 w-5 text-accent-500" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">موقعیت من</span>
        </button>
        {onPinRequest ? (
          <button
            type="button"
            onClick={onPinRequest}
            className={`flex min-h-12 items-center gap-1.5 rounded-2xl border px-3.5 text-xs font-bold transition active:scale-95 ${
              pinActive
                ? "border-accent-500 bg-accent-500/15 text-accent-100"
                : "border-primary-600 bg-primary-800 text-surface hover:border-accent-500/50"
            }`}
            aria-pressed={pinActive ? "true" : "false"}
            aria-label="انتخاب روی نقشه"
          >
            <MapPin className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">روی نقشه</span>
          </button>
        ) : null}
      </div>

      {gpsError ? (
        <p role="alert" className="mt-2 text-xs font-medium text-danger-100">
          {gpsError}
        </p>
      ) : null}

      {/* پیشنهادها */}
      {showSuggestions ? (
        <div className="absolute inset-x-0 top-full z-dropdown mt-2 overflow-hidden rounded-2xl border border-primary-600 bg-primary-800 shadow-overlay">
          {hasQuery ? (
            <div>
              {results.length > 0 ? (
                <ul>
                  {results.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => choose(s.point)}
                        className="flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-start text-sm font-medium text-surface transition hover:bg-primary-700"
                      >
                        <MapPin
                          className="h-4 w-4 shrink-0 text-accent-500"
                          aria-hidden="true"
                        />
                        <span className="flex-1">
                          {s.name}
                          {s.detail ? (
                            <span className="mt-0.5 block text-2xs font-normal leading-4 text-primary-500">
                              {s.detail}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {remoteBusy ? (
                <p className="flex items-center gap-2 border-t border-primary-700 px-4 py-2.5 text-xs font-bold text-primary-500">
                  <LoaderCircle
                    className="h-4 w-4 animate-spin text-accent-500"
                    aria-hidden="true"
                  />
                  در حال جست‌وجوی آدرس روی نقشه…
                </p>
              ) : results.length === 0 ? (
                <p className="px-4 py-3 text-xs font-medium text-primary-500">
                  نتیجه‌ای پیدا نشد. املای دیگری را امتحان کنید یا پین را مستقیم روی نقشه
                  بگذارید.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {saved.length > 0 ? (
                <div>
                  <p className="px-2 pb-1 pt-1.5 text-2xs font-bold text-primary-500">
                    مکان‌های ذخیره‌شده
                  </p>
                  {saved.map((p, i) => (
                    <button
                      key={`s-${i}`}
                      type="button"
                      onClick={() => choose({ ...p })}
                      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2 py-2 text-start text-sm font-medium text-surface transition hover:bg-primary-700"
                    >
                      <Star
                        className="h-4 w-4 shrink-0 fill-accent-500 text-accent-500"
                        aria-hidden="true"
                      />
                      {p.name}
                    </button>
                  ))}
                </div>
              ) : null}
              {recent.length > 0 ? (
                <div>
                  <p className="px-2 pb-1 pt-1.5 text-2xs font-bold text-primary-500">
                    جست‌وجوهای اخیر
                  </p>
                  {recent.map((p, i) => (
                    <button
                      key={`r-${i}`}
                      type="button"
                      onClick={() => choose({ ...p })}
                      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2 py-2 text-start text-sm font-medium text-surface transition hover:bg-primary-700"
                    >
                      <History
                        className="h-4 w-4 shrink-0 text-primary-500"
                        aria-hidden="true"
                      />
                      {p.name}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}

export default LocationPicker
