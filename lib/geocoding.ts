/**
 * ژئوکدینگ واقعی — جست‌وجوی آدرس، خیابان، محله، کسب‌وکار و مکان‌های مهم
 *
 * زنجیره سرویس‌دهنده‌ها (همه رایگان، بدون کلید، سمت کلاینت):
 *   ۱) Photon (komoot) — سریع، مناسب تکمیل خودکار، داده OSM
 *   ۲) Nominatim (OSM) — دقیق، پشتیبان زبان فارسی
 *   ۳) فهرست آفلاین محله‌ها (lib/locations.ts) — اگر اینترنت یا سرویس‌ها در دسترس نبود
 *
 * اگر کلید MapTiler تعریف شده باشد (NEXT_PUBLIC_MAPTILER_KEY)، ژئوکدینگ MapTiler
 * به ابتدای زنجیره اضافه می‌شود. جست‌وجو هرگز با خطا متوقف نمی‌شود.
 */

import { describePoint, searchPlaces, type LocationPoint } from "@/lib/locations"

export type GeocodeResult = {
  id: string
  /** نام اصلی — مثلاً نام خیابان یا محله */
  name: string
  /** توضیح تکمیلی — مثلاً شهر و استان */
  detail?: string
  lat: number
  lon: number
}

const IRAN_BBOX = "44,25,63.6,39.8" // lon-min,lat-min,lon-max,lat-max
const TIMEOUT_MS = 4000

function withTimeout(url: string): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer))
}

/* ────────── سرویس‌دهنده‌ها ────────── */

async function searchMapTiler(query: string): Promise<GeocodeResult[]> {
  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY
  if (!key) return []
  const url = `{{https://api.maptiler.com/geocoding/${encodeURIComponent(query)}}}.json?key=${key}&language=fa&country=ir&limit=6`
  const res = await withTimeout(url)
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
    }))
    .filter((r) => r.name)
}

async function searchPhoton(query: string): Promise<GeocodeResult[]> {
  const url = `{{https://photon.komoot.io/api/?q=${encodeURIComponent(query)}}}&limit=6&lat=35.69&lon=51.39&bbox=${IRAN_BBOX}`
  const res = await withTimeout(url)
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
      }
    })
    .filter((r) => r.name)
}

async function searchNominatim(query: string): Promise<GeocodeResult[]> {
  const url = `{{https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}}}&accept-language=fa&countrycodes=ir&limit=6&addressdetails=0`
  const res = await withTimeout(url)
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
      }
    })
}

/* ────────── API عمومی ────────── */

/**
 * جست‌وجوی آدرس/مکان — زنجیره سرویس‌دهنده‌ها با بازگشت آفلاین.
 * هرگز reject نمی‌شود؛ در بدترین حالت نتایج فهرست آفلاین را برمی‌گرداند.
 */
export async function searchAddresses(query: string): Promise<GeocodeResult[]> {
  const q = query.trim()
  if (q.length < 2) return []
  const providers = [searchMapTiler, searchPhoton, searchNominatim]
  for (const provider of providers) {
    try {
      const results = await provider(q)
      if (results.length > 0) return results
    } catch {
      // سرویس بعدی را امتحان کن
    }
  }
  // بازگشت آفلاین — فهرست داخلی محله‌ها و شهرها
  return searchPlaces(q).map((p) => ({
    id: `local-${p.id}`,
    name: p.name,
    lat: p.lat,
    lon: p.lon,
  }))
}

/**
 * ژئوکدینگ معکوس — تبدیل مختصات به نام خوانای فارسی.
 * در صورت خطا، null برمی‌گرداند (والد از توصیف آفلاین استفاده می‌کند).
 */
export async function reverseGeocodeName(
  lat: number,
  lon: number,
): Promise<string | null> {
  try {
    const url = `{{https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}}}&lon=${lon}&accept-language=fa&zoom=16`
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
  } catch {
    return null
  }
}

/**
 * ساخت LocationPoint کامل از مختصات — ابتدا نام آفلاین فوری، سپس تلاش برای
 * نام دقیق‌تر با ژئوکدینگ معکوس. cityId از نزدیک‌ترین شهر تعیین می‌شود.
 */
export function pointFromCoords(
  lat: number,
  lon: number,
  source: LocationPoint["source"],
): LocationPoint {
  return { ...describePoint(lat, lon), source }
}
