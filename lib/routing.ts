/**
 * موتور مسیریابی — مسیر واقعی رانندگی با زنجیره چند سرویس‌دهنده.
 *
 * ترتیب سرویس‌دهنده‌ها (همه سمت کلاینت، سازگار با Cloudflare Pages):
 *   ۱) OpenRouteService — اصلی (نیازمند کلید رایگان: NEXT_PUBLIC_ORS_KEY)
 *   ۲) GraphHopper — دوم (نیازمند کلید رایگان: NEXT_PUBLIC_GRAPHHOPPER_KEY)
 *   ۳) OSRM عمومی — fallback (بدون کلید)
 *   ۴) ماتریس فاصله جاده‌ای داخلی + ضریب جاده — آفلاین، همیشه جواب دارد
 *
 * کلیدها را در Cloudflare Pages به‌عنوان Environment Variable تعریف کنید؛
 * بدون کلید، زنجیره به‌صورت خودکار از OSRM شروع می‌شود.
 * برآوردگر هرگز از کار نمی‌افتد — هیچ لایه‌ای reject نمی‌کند.
 */

import { geoCities, haversineKm, roadDistanceKm, type GeoCity } from "@/lib/geo"

export type LatLon = { lat: number; lon: number }

/** مختصات مسیر به صورت [lon, lat] — مطابق GeoJSON */
export type RouteGeometry = Array<[number, number]>

export type RouteResult = {
  distanceKm: number
  /** مدت رانندگی خودروی سواری — null یعنی از سرعت متوسط پیکربندی محاسبه کنید */
  drivingMinutes: number | null
  /** مسیر واقعی برای رسم روی نقشه — null یعنی خط نمادین رسم شود */
  geometry: RouteGeometry | null
  /** منبع محاسبه — برای شفافیت در UI */
  source: "online" | "matrix" | "offline"
  /** سرویس‌دهنده مسیر آنلاین — فقط برای اشکال‌زدایی */
  provider?: "ors" | "graphhopper" | "osrm"
}

/** ضریب تبدیل فاصله مستقیم به جاده‌ای */
const ROAD_FACTOR_INTERCITY = 1.28
/** مسیرهای درون‌شهری پیچ‌وخم بیشتری دارند */
const ROAD_FACTOR_URBAN = 1.45

const TIMEOUT_MS = 5000

/** کش درون‌حافظه‌ای — جلوگیری از درخواست تکراری هنگام جابه‌جایی پین */
const cache = new Map<string, RouteResult>()

function cacheKey(a: LatLon, b: LatLon): string {
  const r = (n: number) => n.toFixed(3)
  return `${r(a.lat)},${r(a.lon)}|${r(b.lat)},${r(b.lon)}`
}

function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer))
}

function nearestCity(p: LatLon): { city: GeoCity; distanceKm: number } {
  let best = geoCities[0]
  let bestD = Infinity
  for (const c of geoCities) {
    const d = haversineKm({ lat: p.lat, lon: p.lon } as GeoCity, c)
    if (d < bestD) {
      bestD = d
      best = c
    }
  }
  return { city: best, distanceKm: bestD }
}

/** آیا دو نقطه در یک محدوده شهری هستند؟ (برای انتخاب نرخ داخل/بین‌شهری) */
export function isSameUrbanArea(a: LatLon, b: LatLon): boolean {
  const ca = nearestCity(a)
  const cb = nearestCity(b)
  return ca.city.id === cb.city.id && ca.distanceKm < 35 && cb.distanceKm < 35
}

/* ────────── سرویس‌دهنده‌های آنلاین ────────── */

/** ۱) OpenRouteService — سرویس‌دهنده اصلی (کلید رایگان از openrouteservice.org) */
async function routeOrs(a: LatLon, b: LatLon): Promise<RouteResult> {
  const key = process.env.NEXT_PUBLIC_ORS_KEY
  if (!key) throw new Error("no ORS key")
  const url = `{{https://api.openrouteservice.org/v2/directions/driving-car?api_key=${key}}}&start=${a.lon},${a.lat}&end=${b.lon},${b.lat}`
  const res = await fetchWithTimeout(url)
  if (!res.ok) throw new Error(`ORS ${res.status}`)
  const data = (await res.json()) as {
    features?: Array<{
      properties?: { summary?: { distance?: number; duration?: number } }
      geometry?: { coordinates?: Array<[number, number]> }
    }>
  }
  const f = data.features?.[0]
  const distance = f?.properties?.summary?.distance
  if (!distance) throw new Error("ORS no route")
  return {
    distanceKm: Math.max(Math.round(distance / 1000), 1),
    drivingMinutes: f?.properties?.summary?.duration
      ? Math.round(f.properties.summary.duration / 60)
      : null,
    geometry: f?.geometry?.coordinates ?? null,
    source: "online",
    provider: "ors",
  }
}

/** ۲) GraphHopper — سرویس‌دهنده دوم (کلید رایگان از graphhopper.com) */
async function routeGraphHopper(a: LatLon, b: LatLon): Promise<RouteResult> {
  const key = process.env.NEXT_PUBLIC_GRAPHHOPPER_KEY
  if (!key) throw new Error("no GraphHopper key")
  const url = `{{https://graphhopper.com/api/1/route?point=${a.lat}}},${a.lon}&point=${b.lat},${b.lon}&profile=car&points_encoded=false&key=${key}`
  const res = await fetchWithTimeout(url)
  if (!res.ok) throw new Error(`GraphHopper ${res.status}`)
  const data = (await res.json()) as {
    paths?: Array<{
      distance?: number
      time?: number
      points?: { coordinates?: Array<[number, number]> }
    }>
  }
  const p = data.paths?.[0]
  if (!p?.distance) throw new Error("GraphHopper no route")
  return {
    distanceKm: Math.max(Math.round(p.distance / 1000), 1),
    drivingMinutes: p.time ? Math.round(p.time / 60000) : null,
    geometry: p.points?.coordinates ?? null,
    source: "online",
    provider: "graphhopper",
  }
}

/** ۳) OSRM عمومی — fallback بدون کلید */
async function routeOsrm(a: LatLon, b: LatLon): Promise<RouteResult> {
  const url = `{{https://router.project-osrm.org/route/v1/driving/${a.lon}}},${a.lat};${b.lon},${b.lat}?overview=full&geometries=geojson&alternatives=false&steps=false`
  const res = await fetchWithTimeout(url)
  if (!res.ok) throw new Error(`OSRM ${res.status}`)
  const data = (await res.json()) as {
    code?: string
    routes?: Array<{
      distance?: number
      duration?: number
      geometry?: { coordinates?: Array<[number, number]> }
    }>
  }
  const route = data.routes?.[0]
  if (data.code !== "Ok" || !route?.distance) throw new Error("OSRM no route")
  return {
    distanceKm: Math.max(Math.round(route.distance / 1000), 1),
    drivingMinutes: route.duration ? Math.round(route.duration / 60) : null,
    geometry: route.geometry?.coordinates ?? null,
    source: "online",
    provider: "osrm",
  }
}

/* ────────── fallback آفلاین ────────── */

/** ۴) همیشه جواب دارد — ماتریس جاده‌ای داخلی یا ضریب جاده */
function offlineRoute(a: LatLon, b: LatLon): RouteResult {
  const ca = nearestCity(a)
  const cb = nearestCity(b)
  const straight = haversineKm(
    { lat: a.lat, lon: a.lon } as GeoCity,
    { lat: b.lat, lon: b.lon } as GeoCity,
  )

  // دو شهر متفاوت و هر دو نزدیک مراکز شناخته‌شده ← ماتریس جاده‌ای داخلی
  if (ca.city.id !== cb.city.id && ca.distanceKm < 25 && cb.distanceKm < 25) {
    const matrixKm = roadDistanceKm(ca.city.id, cb.city.id)
    const distanceKm = Math.round(
      matrixKm + (ca.distanceKm + cb.distanceKm) * ROAD_FACTOR_URBAN * 0.6,
    )
    return { distanceKm, drivingMinutes: null, geometry: null, source: "matrix" }
  }

  const urban = isSameUrbanArea(a, b)
  const factor = urban ? ROAD_FACTOR_URBAN : ROAD_FACTOR_INTERCITY
  const distanceKm = Math.max(Math.round(straight * factor), urban ? 3 : 5)
  return { distanceKm, drivingMinutes: null, geometry: null, source: "offline" }
}

/* ────────── API عمومی ────────── */

/**
 * مسیر واقعی رانندگی بین دو نقطه.
 * قیمت‌گذاری همیشه بر اساس مسافت جاده‌ای واقعی است — نه خط مستقیم و نه نام شهر.
 * زنجیره: ORS ← GraphHopper ← OSRM ← آفلاین. هرگز reject نمی‌شود.
 */
export async function getDrivingRoute(a: LatLon, b: LatLon): Promise<RouteResult> {
  const key = cacheKey(a, b)
  const cached = cache.get(key)
  if (cached) return cached

  let result: RouteResult | null = null
  for (const provider of [routeOrs, routeGraphHopper, routeOsrm]) {
    try {
      result = await provider(a, b)
      break
    } catch {
      // سرویس‌دهنده بعدی
    }
  }
  if (!result) result = offlineRoute(a, b)

  cache.set(key, result)
  return result
}
