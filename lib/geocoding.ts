/**
 * ژئوکدینگ واقعی — جست‌وجوی آدرس، خیابان، محله و مکان‌های مهم
 *
 * زنجیره سرویس‌دهنده‌ها:
 *   ۱) نشان (Neshan Search v3 / Reverse v5) از طریق پراکسی سمت سرور ‎/api/geo/*‎
 *      — بهترین پوشش فارسی کوچه و محله‌های تهران؛ کلید فقط در Cloudflare می‌ماند.
 *   ۲) MapTiler — اگر NEXT_PUBLIC_MAPTILER_KEY تعریف شده باشد
 *   ۳) Photon (komoot) — رایگان، داده OSM، مناسب تکمیل خودکار
 *   ۴) Nominatim (OSM) — فقط برای جست‌وجوی صریح (Enter) و آدرس‌دهی معکوس؛
 *      طبق سیاست استفاده Nominatim، تکمیل خودکار حین تایپ روی آن ممنوع است.
 *   ۵) فهرست آفلاین محله‌ها (lib/locations.ts)
 *
 * ✅ رفع ایراد بحرانی: آدرس همه سرویس‌ها در نسخه قبل با «{{…}}» خراب بود و هیچ
 *    جست‌وجوی آنلاینی انجام نمی‌شد؛ فقط فهرست آفلاین جواب می‌داد.
 */

import { isGeoProxyUnavailable, markGeoProxyUnavailable } from "@/lib/routing"
import { describePoint, searchPlaces, type LocationPoint } from "@/lib/locations"

export type GeocodeResult = {
  id: string
  /** نام اصلی — مثلاً نام خیابان یا محله */
  name: string
  /** توضیح تکمیلی — مثلاً شهر و استان */
  detail?: string
  lat: number
  lon: number
  provider?: "neshan" | "maptiler" | "photon" | "nominatim" | "local"
}

const IRAN_BBOX = "44,25,63.6,39.8" // lon-min,lat-min,lon-max,lat-max
const TIMEOUT_MS = 5000

/** مرکز پیش‌فرض جست‌وجو — تهران */
const DEFAULT_CENTER = { lat: 35.6892, lon: 51.389 }

function withTimeout(url: string, signal?: AbortSignal): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  const onAbort = () => controller.abort()
  signal?.addEventListener("abort", onAbort, { once: true })
  return fetch(url, { signal: controller.signal }).finally(() => {
    clearTimeout(timer)
    signal?.removeEventListener("abort", onAbort)
  })
}

/* ────────── یکسان‌سازی متن فارسی ────────── */

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩"

/** ارقام فارسی و عربی ← لاتین */
export function toLatinDigits(s: string): string {
  return s.replace(/[۰-۹٠-٩]/g, (d) => {
    const fa = FA_DIGITS.indexOf(d)
    return String(fa >= 0 ? fa : AR_DIGITS.indexOf(d))
  })
}

/**
 * آماده‌سازی عبارت جست‌وجو برای سرویس‌دهنده‌ها:
 * ي/ك عربی ← ی/ک فارسی، ة ← ه، أ/إ ← ا، ارقام ← لاتین، حذف اعراب و فاصله‌های اضافه.
 * نیم‌فاصله حفظ می‌شود چون بخشی از املای درست فارسی است.
 */
export function normalizeQuery(query: string): string {
  return toLatinDigits(query)
    .replace(/\u064a/g, "\u06cc")
    .replace(/\u0649/g, "\u06cc")
    .replace(/\u0643/g, "\u06a9")
    .replace(/\u0629/g, "\u0647")
    .replace(/[\u0623\u0625\u0671]/g, "\u0627")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .replace(/[\u200e\u200f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

/* ────────── سرویس‌دهنده‌ها ────────── */

export type SearchOptions = {
  signal?: AbortSignal
  /** مرکز ترجیحی جست‌وجو (مثلاً مبدأ انتخاب‌شده) */
  near?: { lat: number; lon: number } | null
  /** کاربر Enter زده؟ فقط در این حالت Nominatim مجاز است */
  explicit?: boolean
}

async function searchNeshan(
  query: string,
  opts: SearchOptions,
): Promise<GeocodeResult[]> {
  if (isGeoProxyUnavailable()) return []
  const center = opts.near ?? DEFAULT_CENTER
  const params = new URLSearchParams({
    q: query,
    lat: center.lat.toFixed(5),
    lon: center.lon.toFixed(5),
  })
  const res = await withTimeout(`/api/geo/search?${params.toString()}`, opts.signal)
  if (res.status === 404 || res.status === 503) {
    markGeoProxyUnavailable()
    return []
  }
  if (!res.ok) throw new Error(`neshan ${res.status}`)
  const data = (await res.json()) as { ok?: boolean; items?: GeocodeResult[] }
  return (data.items ?? [])
    .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lon) && r.name)
    .map((r) => ({ ...r, provider: "neshan" as const }))
}

async function searchMapTiler(
  query: string,
  opts: SearchOptions,
): Promise<GeocodeResult[]> {
  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY
  if (!key) return []
  const url =
    `https://api.maptiler.com/geocoding/${encodeURIComponent(query)}.json` +
    `?key=${encodeURIComponent(key)}&language=fa&country=ir&limit=6`
  const res = await withTimeout(url, opts.signal)
  if (!res.ok) throw new Error(`maptiler ${res.status}`)
  const data = (await res.json()) as {
    features?: Array<{
      id?: string
      place_name?: string
      text?: string
      center?: [number, number]
    }>
  }
  return (data.features ?? [])
    .filter((f) => Array.isArray(f.center))
    .map((f, i) => ({
      id: `mt-${f.id ?? i}`,
      name: f.text ?? f.place_name ?? "",
      detail: f.place_name,
      lon: f.center![0],
      lat: f.center![1],
      provider: "maptiler" as const,
    }))
    .filter((r) => r.name)
}

async function searchPhoton(
  query: string,
  opts: SearchOptions,
): Promise<GeocodeResult[]> {
  const center = opts.near ?? DEFAULT_CENTER
  const url =
    `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}` +
    // lang=default ← نام محلی (فارسی) OSM؛ بدون آن Photon بر اساس Accept-Language مرورگر انگلیسی برمی‌گرداند
    `&limit=6&lang=default&lat=${center.lat}&lon=${center.lon}&bbox=${IRAN_BBOX}`
  const res = await withTimeout(url, opts.signal)
  if (!res.ok) throw new Error(`photon ${res.status}`)
  const data = (await res.json()) as {
    features?: Array<{
      geometry?: { coordinates?: [number, number] }
      properties?: {
        osm_id?: number
        name?: string
        street?: string
        housenumber?: string
        district?: string
        city?: string
        state?: string
        countrycode?: string
      }
    }>
  }
  return (data.features ?? [])
    .filter(
      (f) =>
        f.geometry?.coordinates &&
        (!f.properties?.countrycode || f.properties.countrycode === "IR"),
    )
    .map((f, i) => {
      const p = f.properties ?? {}
      const name = p.name ?? [p.street, p.housenumber].filter(Boolean).join(" ")
      const detail = [p.district, p.city, p.state]
        .filter((x) => x && x !== name)
        .join("، ")
      return {
        id: `ph-${p.osm_id ?? i}`,
        name: name || detail,
        detail: detail || undefined,
        lon: f.geometry!.coordinates![0],
        lat: f.geometry!.coordinates![1],
        provider: "photon" as const,
      }
    })
    .filter((r) => r.name)
}

async function searchNominatim(
  query: string,
  opts: SearchOptions,
): Promise<GeocodeResult[]> {
  // سیاست Nominatim: بدون تکمیل خودکار؛ فقط جست‌وجوی صریح کاربر
  if (!opts.explicit) return []
  const url =
    "https://nominatim.openstreetmap.org/search?format=jsonv2" +
    `&q=${encodeURIComponent(query)}&accept-language=fa&countrycodes=ir&limit=6&addressdetails=0`
  const res = await withTimeout(url, opts.signal)
  if (!res.ok) throw new Error(`nominatim ${res.status}`)
  const data = (await res.json()) as Array<{
    place_id?: number
    display_name?: string
    lat?: string
    lon?: string
  }>
  return data
    .filter((r) => r.lat && r.lon && r.display_name)
    .map((r, i) => {
      const parts = r.display_name!.split("،").map((s) => s.trim())
      return {
        id: `nm-${r.place_id ?? i}`,
        name: parts[0] ?? r.display_name!,
        detail: parts.slice(1, 4).join("، ") || undefined,
        lat: Number(r.lat),
        lon: Number(r.lon),
        provider: "nominatim" as const,
      }
    })
}

/* ────────── API عمومی ────────── */

/**
 * جست‌وجوی آدرس/مکان — زنجیره سرویس‌دهنده‌ها با بازگشت آفلاین.
 * هرگز reject نمی‌شود (مگر لغو با AbortSignal که نتیجه‌اش نادیده گرفته می‌شود).
 */
export async function searchAddresses(
  query: string,
  opts: SearchOptions = {},
): Promise<GeocodeResult[]> {
  const q = normalizeQuery(query)
  if (q.length < 2) return []
  const providers = [searchNeshan, searchMapTiler, searchPhoton, searchNominatim]
  for (const provider of providers) {
    if (opts.signal?.aborted) return []
    try {
      const results = await provider(q, opts)
      if (results.length > 0) return results
    } catch {
      // سرویس بعدی را امتحان کن
    }
  }
  return searchPlaces(q).map((p) => ({
    id: `local-${p.id}`,
    name: p.name,
    lat: p.lat,
    lon: p.lon,
    provider: "local" as const,
  }))
}

async function reverseNeshan(lat: number, lon: number): Promise<string | null> {
  if (isGeoProxyUnavailable()) return null
  const res = await withTimeout(
    `/api/geo/reverse?lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}`,
  )
  if (res.status === 404 || res.status === 503) {
    markGeoProxyUnavailable()
    return null
  }
  if (!res.ok) return null
  const data = (await res.json()) as { ok?: boolean; address?: string }
  return data.ok && data.address ? data.address : null
}

async function reverseNominatim(lat: number, lon: number): Promise<string | null> {
  const url =
    "https://nominatim.openstreetmap.org/reverse?format=jsonv2" +
    `&lat=${lat}&lon=${lon}&accept-language=fa&zoom=17`
  const res = await withTimeout(url)
  if (!res.ok) return null
  const data = (await res.json()) as {
    name?: string
    display_name?: string
    address?: {
      road?: string
      neighbourhood?: string
      suburb?: string
      city?: string
      town?: string
      village?: string
      county?: string
    }
  }
  const a = data.address ?? {}
  const parts = [
    a.road,
    a.neighbourhood ?? a.suburb,
    a.city ?? a.town ?? a.village ?? a.county,
  ].filter(Boolean)
  if (parts.length > 0) return parts.join("، ")
  return data.name ?? data.display_name?.split("،").slice(0, 3).join("، ") ?? null
}

/** کش آدرس‌دهی معکوس (~۱۱ متر) — جابه‌جایی جزئی پین درخواست تکراری نمی‌سازد */
const reverseCache = new Map<string, string>()

/**
 * ژئوکدینگ معکوس — تبدیل مختصات به نام خوانای فارسی.
 * در صورت خطا null برمی‌گرداند (والد از توصیف آفلاین استفاده می‌کند).
 */
export async function reverseGeocodeName(
  lat: number,
  lon: number,
): Promise<string | null> {
  const key = `${lat.toFixed(4)},${lon.toFixed(4)}`
  const hit = reverseCache.get(key)
  if (hit) return hit
  for (const provider of [reverseNeshan, reverseNominatim]) {
    try {
      const name = await provider(lat, lon)
      if (name) {
        reverseCache.set(key, name)
        return name
      }
    } catch {
      // بعدی
    }
  }
  return null
}

/**
 * ساخت LocationPoint کامل از مختصات — نام آفلاین فوری؛ والد سپس با
 * reverseGeocodeName نام دقیق‌تر را جایگزین می‌کند.
 */
export function pointFromCoords(
  lat: number,
  lon: number,
  source: LocationPoint["source"],
): LocationPoint {
  return { ...describePoint(lat, lon), source }
}
