"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { History, LoaderCircle, LocateFixed, MapPin, Search, Star, X } from "lucide-react"

import { reverseGeocodeName, searchAddresses, type GeocodeResult } from "@/lib/geocoding"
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
  /** پاک کردن مکان انتخاب‌شده */
  onClear?: () => void
  /** فعال‌سازی حالت پین روی نقشه — توسط والد مدیریت می‌شود */
  onPinRequest?: () => void
  pinActive?: boolean
  /** مرکز ترجیحی جست‌وجو (مثلاً مبدأ برای فیلد مقصد) */
  near?: { lat: number; lon: number } | null
  /** مکان‌های پیشنهادی یک‌لمسی — فقط وقتی هنوز مکانی انتخاب نشده و متنی تایپ نشده */
  quickPicks?: Array<{ id: string; label: string; point: LocationPoint }>
}

/** پیشنهاد یکپارچه — ترکیب نتایج محلی و نتایج زنده نقشه */
type Suggestion = {
  id: string
  name: string
  detail?: string
  point: LocationPoint
  group: "result" | "saved" | "recent"
}

const KIND_LABEL: Record<string, string> = {
  city: "شهر",
  road: "جاده",
}

const DETAIL_MAX = 140

function localSuggestions(query: string): Suggestion[] {
  return searchPlaces(query).map((place: Place) => ({
    id: `local-${place.id}`,
    name: place.name,
    detail: KIND_LABEL[place.kind] ?? "محله",
    point: placeToPoint(place),
    group: "result" as const,
  }))
}

function mergeSuggestions(local: Suggestion[], remote: GeocodeResult[]): Suggestion[] {
  /* نتایج سرویس نقشه (خیابان و نشانی دقیق) جلوتر از فهرست محله‌های آفلاین */
  const merged: Suggestion[] = []
  const seen = new Set<string>()
  for (const r of remote) {
    if (r.provider === "local") continue
    const key = normalizeFa(r.name + (r.detail ?? ""))
    if (seen.has(key)) continue
    seen.add(key)
    merged.push({
      id: `geo-${r.id}`,
      name: r.name,
      detail: r.detail,
      point: { ...describePoint(r.lat, r.lon), name: r.name, source: "place" },
      group: "result",
    })
    if (merged.length >= 6) break
  }
  for (const l of local) {
    const key = normalizeFa(l.name)
    if (seen.has(key) || merged.some((m) => normalizeFa(m.name) === key)) continue
    merged.push(l)
    if (merged.length >= 9) break
  }
  return merged
}

/** نقطه بدون جزئیات شخصی — برای ذخیره در «اخیر» روی همین دستگاه */
function withoutDetail(p: LocationPoint): LocationPoint {
  const rest = { ...p }
  delete rest.detail
  return rest
}

/** زیرعنوان خوانا برای منبع مکان — بدون نمایش مختصات خام */
function sourceLabel(p: LocationPoint): string {
  if (p.source === "gps") return "از موقعیت GPS"
  if (p.source === "pin") return "انتخاب‌شده روی نقشه"
  return "انتخاب‌شده"
}

/**
 * انتخاب‌گر مکان — جست‌وجوی زنده نشانی، خیابان و محله (نشان → MapTiler → Photon →
 * فهرست آفلاین)، مکان‌یابی GPS با آدرس‌دهی معکوس، مکان‌های اخیر و ذخیره‌شده،
 * انتخاب‌های آماده یک‌لمسی و فیلد جزئیات دستی نشانی (جمع‌شده تا وقتی لازم شود).
 *
 * دسترس‌پذیری: الگوی combobox طبق WAI-ARIA APG — فلش بالا/پایین بین گزینه‌ها،
 * Enter انتخاب (یا جست‌وجوی کامل وقتی گزینه‌ای فعال نیست)، Escape بستن فهرست.
 */
export function LocationPicker({
  label,
  placeholder = "نشانی یا محله",
  value,
  onChange,
  onClear,
  onPinRequest,
  pinActive,
  near,
  quickPicks,
}: LocationPickerProps) {
  const uid = useId()
  const inputId = `${uid}-input`
  const listId = `${uid}-list`
  const detailId = `${uid}-detail`

  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Suggestion[]>([])
  const [remoteBusy, setRemoteBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [gpsBusy, setGpsBusy] = useState(false)
  const [gpsError, setGpsError] = useState<string | null>(null)
  const [gpsNote, setGpsNote] = useState<string | null>(null)
  const [recent, setRecent] = useState<LocationPoint[]>([])
  const [saved, setSaved] = useState<LocationPoint[]>([])
  const [showDetail, setShowDetail] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const detailRef = useRef<HTMLInputElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const valueRef = useRef(value)
  valueRef.current = value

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

  // مکان تازه یا پاک‌شده بدون جزئیات → بخش جزئیات دوباره جمع می‌شود
  const pointKey = value ? `${value.lat},${value.lon}` : ""
  useEffect(() => {
    if (!valueRef.current?.detail) setShowDetail(false)
  }, [pointKey])

  /** اجرای جست‌وجوی زنده؛ درخواست قبلی همیشه لغو می‌شود تا نتیجه کهنه نرسد */
  function runSearch(q: string, explicit: boolean) {
    abortRef.current?.abort()
    const trimmed = q.trim()
    if (trimmed.length < 2) {
      setRemoteBusy(false)
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setRemoteBusy(true)
    void searchAddresses(trimmed, { signal: controller.signal, near, explicit }).then(
      (remote) => {
        if (controller.signal.aborted) return
        setResults(mergeSuggestions(localSuggestions(trimmed), remote))
        setRemoteBusy(false)
        setActive(-1)
      },
    )
  }

  // جست‌وجوی زنده با تأخیر کوتاه پس از توقف تایپ
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      abortRef.current?.abort()
      setRemoteBusy(false)
      return
    }
    const timer = window.setTimeout(() => runSearch(q, false), 350)
    return () => window.clearTimeout(timer)
    // runSearch عمداً در وابستگی‌ها نیست؛ فقط تغییر متن باید جست‌وجو را آغاز کند
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  useEffect(() => () => abortRef.current?.abort(), [])

  function choose(point: LocationPoint) {
    abortRef.current?.abort()
    const clean = withoutDetail(point)
    onChange(clean)
    addRecentLocation(clean)
    setRecent(getRecentLocations())
    setQuery("")
    setResults([])
    setOpen(false)
    setActive(-1)
    setGpsError(null)
    setGpsNote(null)
    setShowDetail(false)
  }

  function clearValue() {
    if (!onClear) return
    onClear()
    setGpsNote(null)
    setShowDetail(false)
    inputRef.current?.focus()
  }

  function openDetail() {
    setShowDetail(true)
    window.requestAnimationFrame(() => detailRef.current?.focus())
  }

  function useGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError(
        "مرورگر شما از مکان‌یابی پشتیبانی نمی‌کند. از جست‌وجو یا نقشه استفاده کنید.",
      )
      return
    }
    setGpsBusy(true)
    setGpsError(null)
    setGpsNote(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsBusy(false)
        const { latitude: lat, longitude: lon, accuracy } = pos.coords
        const p = describePoint(lat, lon)
        const point: LocationPoint = {
          ...p,
          name: `موقعیت فعلی (${p.name})`,
          source: "gps",
        }
        onChange(point)
        setOpen(false)
        setShowDetail(false)
        if (Number.isFinite(accuracy) && accuracy > 150) {
          setGpsNote(
            `دقت موقعیت حدود ${Math.round(accuracy).toLocaleString("fa-IR")} متر است؛ ` +
              "لطفاً نقطه را روی نقشه بررسی و در صورت نیاز جابه‌جا کنید.",
          )
        }
        // نشانی خوانا از سرویس آدرس‌دهی معکوس — فقط اگر کاربر در این فاصله نقطه را عوض نکرده باشد
        void reverseGeocodeName(lat, lon).then((name) => {
          const cur = valueRef.current
          if (!name || !cur || cur.lat !== lat || cur.lon !== lon) return
          onChange({ ...cur, name })
        })
      },
      (err) => {
        setGpsBusy(false)
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? "اجازه دسترسی به موقعیت داده نشد. از تنظیمات مرورگر اجازه دهید، یا از جست‌وجو و نقشه استفاده کنید."
            : "موقعیت شما پیدا نشد. از جست‌وجو یا انتخاب روی نقشه استفاده کنید.",
        )
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30_000 },
    )
  }

  const hasQuery = query.trim().length > 0
  const options: Suggestion[] = hasQuery
    ? results
    : [
        ...saved.map((p, i) => ({
          id: `s-${i}`,
          name: p.name,
          point: p,
          group: "saved" as const,
        })),
        ...recent.map((p, i) => ({
          id: `r-${i}`,
          name: p.name,
          point: p,
          group: "recent" as const,
        })),
      ]
  const showList =
    open &&
    (hasQuery ? query.trim().length >= 2 || results.length > 0 : options.length > 0)
  const optionId = (i: number) => `${uid}-opt-${i}`
  const isSaved = value ? isSavedLocation(value) : false
  const detailOpen = value ? showDetail || Boolean(value.detail) : false
  const showQuickPicks = !value && !hasQuery && quickPicks && quickPicks.length > 0

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (options.length === 0 ? -1 : (i + 1) % options.length))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (options.length === 0 ? -1 : i <= 0 ? options.length - 1 : i - 1))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (showList && active >= 0 && options[active]) {
        choose({ ...options[active].point })
      } else if (query.trim().length >= 2) {
        // Enter = جست‌وجوی کامل (اجازه استفاده از Nominatim فقط در همین حالت)
        setOpen(true)
        runSearch(query, true)
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault()
        setOpen(false)
        setActive(-1)
      } else if (query) {
        e.preventDefault()
        setQuery("")
        setResults([])
      }
    }
  }

  const statusText = !hasQuery
    ? ""
    : remoteBusy
      ? "در حال جست‌وجو…"
      : results.length > 0
        ? `${results.length.toLocaleString("fa-IR")} نتیجه پیدا شد`
        : query.trim().length >= 2
          ? "نتیجه‌ای پیدا نشد"
          : ""

  let lastGroup: Suggestion["group"] | null = null

  return (
    <div ref={rootRef} className="relative">
      <label htmlFor={inputId} className="mb-2 block text-sm font-bold text-primary-900">
        {label}
      </label>

      {/* مکان انتخاب‌شده (کارت فشرده) + جزئیات اختیاری نشانی */}
      {value ? (
        <div className="mb-2 rounded-2xl border border-accent-500/40 bg-accent-100/35 px-3.5 py-2.5">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-bold leading-5 text-primary-900">
                {value.name}
              </p>
              <p className="mt-0.5 text-2xs font-medium text-primary-500">
                {sourceLabel(value)}
              </p>
            </div>
            <div className="-my-1.5 -ml-1.5 flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => setSaved(toggleSavedLocation(withoutDetail(value)))}
                className="flex h-10 w-10 items-center justify-center rounded-full text-primary-500 transition hover:bg-white hover:text-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/25 active:scale-[0.96]"
                aria-pressed={isSaved ? "true" : "false"}
                aria-label={`ذخیره ${label} در مکان‌های ذخیره‌شده`}
                title={isSaved ? "ذخیره شد" : "ذخیره مکان"}
              >
                <Star
                  className={`h-4 w-4 ${isSaved ? "fill-accent-500 text-accent-700" : ""}`}
                  aria-hidden="true"
                />
              </button>
              {onClear ? (
                <button
                  type="button"
                  onClick={clearValue}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-primary-500 transition hover:bg-white hover:text-primary-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/25 active:scale-[0.96]"
                  aria-label={`پاک کردن ${label}`}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {detailOpen ? (
            <div className="mt-2 border-t border-accent-500/20 pt-2">
              <label htmlFor={detailId} className="text-2xs font-bold text-primary-500">
                جزئیات نشانی (اختیاری): کوچه، پلاک، واحد یا نشانه
              </label>
              <input
                ref={detailRef}
                id={detailId}
                type="text"
                inputMode="text"
                autoComplete="off"
                maxLength={DETAIL_MAX}
                value={value.detail ?? ""}
                onChange={(e) =>
                  onChange({ ...value, detail: e.target.value.slice(0, DETAIL_MAX) })
                }
                placeholder="مثلاً: کوچه سوم، پلاک ۱۲، پارکینگ طبقه منفی یک"
                className="mt-1 min-h-12 w-full rounded-xl border border-primary-900/15 bg-surface px-3 text-base text-primary-900 placeholder:text-primary-500 focus:border-accent-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent-500/25 sm:text-sm"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={openDetail}
              aria-expanded="false"
              className="mt-1.5 flex min-h-11 w-full items-center rounded-xl px-2 text-start text-xs font-bold text-accent-700 transition hover:bg-accent-100/60 hover:text-primary-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/25"
            >
              + افزودن کوچه، پلاک یا طبقه پارکینگ (اختیاری)
            </button>
          )}
        </div>
      ) : null}

      {/* جست‌وجو + پیشنهادها */}
      <div className="relative">
        <div className="flex items-stretch gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-primary-500"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id={inputId}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showList ? "true" : "false"}
              aria-controls={listId}
              aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
              value={query}
              placeholder={value ? "تغییر مکان…" : placeholder}
              onFocus={() => setOpen(true)}
              onKeyDown={onKeyDown}
              onChange={(e) => {
                const q = String(e.target.value)
                setQuery(q)
                setResults(localSuggestions(q))
                setActive(-1)
                setOpen(true)
              }}
              className="min-h-12 w-full rounded-2xl border border-primary-900/15 bg-surface pl-11 pr-11 text-base font-medium text-primary-900 placeholder:text-primary-500 focus:border-accent-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent-500/25 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  abortRef.current?.abort()
                  setQuery("")
                  setResults([])
                  setActive(-1)
                  inputRef.current?.focus()
                }}
                className="absolute left-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-primary-500 transition hover:bg-primary-900/5 hover:text-primary-900"
                aria-label="پاک کردن متن جست‌وجو"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={useGps}
            disabled={gpsBusy}
            className="flex min-h-12 min-w-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-primary-900/15 bg-white px-3 text-sm font-bold text-primary-900 transition hover:border-accent-500 hover:bg-accent-100/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/25 active:scale-[0.98] disabled:opacity-60"
            aria-label="استفاده از موقعیت فعلی من"
          >
            {gpsBusy ? (
              <LoaderCircle className="h-5 w-5 animate-spin text-accent-700" aria-hidden="true" />
            ) : (
              <LocateFixed className="h-5 w-5 text-accent-700" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">موقعیت من</span>
          </button>
          {onPinRequest ? (
            <button
              type="button"
              onClick={onPinRequest}
              className={`flex min-h-12 min-w-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl border px-3 text-sm font-bold text-primary-900 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/25 active:scale-[0.98] ${
                pinActive
                  ? "border-accent-500 bg-accent-100/60"
                  : "border-primary-900/15 bg-white hover:border-accent-500 hover:bg-accent-100/60"
              }`}
              aria-pressed={pinActive ? "true" : "false"}
              aria-label={`انتخاب ${label} روی نقشه`}
            >
              <MapPin className="h-5 w-5 text-accent-700" aria-hidden="true" />
              <span className="hidden sm:inline">روی نقشه</span>
            </button>
          ) : null}
        </div>

        {showList ? (
          <div className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto overscroll-contain rounded-2xl border border-primary-900/15 bg-white shadow-overlay">
            <ul
              id={listId}
              role="listbox"
              aria-label={`پیشنهادهای ${label}`}
              className="py-1"
            >
              {options.map((s, i) => {
                const heading =
                  !hasQuery && s.group !== lastGroup
                    ? s.group === "saved"
                      ? "مکان‌های ذخیره‌شده"
                      : "جست‌وجوهای اخیر"
                    : null
                lastGroup = s.group
                return (
                  <li key={s.id} role="presentation">
                    {heading ? (
                      <span
                        className="block px-4 pb-1 pt-2.5 text-2xs font-bold text-primary-500"
                        aria-hidden="true"
                      >
                        {heading}
                      </span>
                    ) : null}
                    <div
                      id={optionId(i)}
                      role="option"
                      aria-selected={active === i ? "true" : "false"}
                      tabIndex={-1}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => choose({ ...s.point })}
                      onMouseEnter={() => setActive(i)}
                      className={`flex min-h-12 w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-start text-sm font-medium text-primary-900 transition ${
                        active === i ? "bg-surface" : "hover:bg-surface"
                      }`}
                    >
                      {s.group === "saved" ? (
                        <Star
                          className="h-4 w-4 shrink-0 fill-accent-500 text-accent-700"
                          aria-hidden="true"
                        />
                      ) : s.group === "recent" ? (
                        <History className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" />
                      ) : (
                        <MapPin className="h-4 w-4 shrink-0 text-accent-700" aria-hidden="true" />
                      )}
                      <span className="min-w-0 flex-1">
                        {s.name}
                        {s.detail ? (
                          <span className="mt-0.5 block text-2xs font-normal leading-4 text-primary-500">
                            {s.detail}
                          </span>
                        ) : null}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
            {hasQuery && remoteBusy ? (
              <p className="flex items-center gap-2 border-t border-primary-900/10 px-4 py-2.5 text-xs font-bold text-primary-500">
                <LoaderCircle className="h-4 w-4 animate-spin text-accent-700" aria-hidden="true" />
                در حال جست‌وجوی نشانی روی نقشه…
              </p>
            ) : hasQuery && results.length === 0 && query.trim().length >= 2 ? (
              <p className="px-4 py-3 text-xs font-medium leading-6 text-primary-500">
                نتیجه‌ای پیدا نشد. Enter بزنید تا جست‌وجوی کامل‌تری انجام شود، املای دیگری
                را امتحان کنید یا نقطه را روی نقشه انتخاب کنید.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* انتخاب‌های آماده یک‌لمسی */}
      {showQuickPicks && quickPicks ? (
        <div
          className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-3"
          role="group"
          aria-label={`مکان‌های پیشنهادی برای ${label}`}
        >
          {quickPicks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => choose(item.point)}
              className="min-h-9 w-full truncate rounded-full border border-primary-900/12 bg-surface px-3 py-1.5 text-xs font-bold text-primary-700 transition hover:border-accent-500 hover:bg-accent-100/60 hover:text-primary-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/25 active:scale-[0.98]"
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {statusText}
      </p>

      {gpsError ? (
        <p
          className="mt-2 rounded-xl bg-danger-100 px-3 py-2 text-xs font-medium leading-5 text-danger-700"
          role="alert"
        >
          {gpsError}
        </p>
      ) : null}
      {gpsNote && value?.source === "gps" ? (
        <p className="mt-2 rounded-xl bg-accent-100/60 px-3 py-2 text-xs font-medium leading-5 text-accent-700">
          {gpsNote}
        </p>
      ) : null}
    </div>
  )
}

export default LocationPicker
