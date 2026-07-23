/**
 * موتور مسیریابی — مسیر واقعی رانندگی با fallback چندلایه.
 *
 * لایه ۱: OSRM عمومی (رایگان، بدون کلید، سازگار با Cloudflare Pages — فقط fetch سمت کلاینت)
 * لایه ۲: ماتریس فاصله جاده‌ای داخلی بین شهرها (lib/geo.ts)
 * لایه ۳: هاورساین × ضریب جاده/شهر
 *
 * هیچ مسیری هرگز بدون نتیجه نمی‌ماند — برآوردگر هرگز از کار نمی‌افتد.
 */

import { geoCities, haversineKm, roadDistanceKm, type GeoCity } from "@/lib/geo"

export type LatLon = { lat: number; lon: number }

/** مختصات مسیر به صورت [lon, lat] — مطابق GeoJSON */
export type RouteGeometry = Array<[number, number]>

export type RouteResult = {
  distanceKm: number
  /** مدت رانندگی خودروی سواری — null یعنی از سرعت متوسط پیکربندی محاسبه کنید */
  drivingMinutes: number | null
  /** مسیر واقعی برای رسم روی نقشه — null یعنی خط منحنی نمادین رسم شود */
  geometry: RouteGeometry | null
  /** منبع محاسبه — برای شفافیت در UI */
  source: "online" | "matrix" | "offline"
}

/** ضریب تبدیل فاصله مستقیم به جاده‌ای */
const ROAD_FACTOR_INTERCITY = 1.28
/** مسیرهای درون‌شهری پیچ‌وخم بیشتری دارند */
const ROAD_FACTOR_URBAN = 1.45

const OSRM_BASE = "https://router.project-osrm.org/route/v1/driving"
const OSRM_TIMEOUT_MS = 4500

/** کش درون‌حافظه‌ای — جلوگیری از درخواست تکراری هنگام جابه‌جایی پین */
const cache = new Map<string, RouteResult>()

function cacheKey(a: LatLon, b: LatLon): string {
  const r = (n: number) => n.toFixed(3)
  return `${r(a.lat)},${r(a.lon)}|${r(b.lat)},${r(b.lon)}`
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

/** fallback آفلاین — همیشه جواب دارد */
function offlineRoute(a: LatLon, b: LatLon): RouteResult {
  const ca = nearestCity(a)
  const cb = nearestCity(b)
  const straight = haversineKm(
    { lat: a.lat, lon: a.lon } as GeoCity,
    {
      lat: b.lat,
      lon: b.lon,
    } as GeoCity,
  )

  // دو شهر متفاوت و هر دو نزدیک مراکز شناخته‌شده ← ماتریس جاده‌ای داخلی
  if (ca.city.id !== cb.city.id && ca.distanceKm < 25 && cb.distanceKm < 25) {
    const matrixKm = roadDistanceKm(ca.city.id, cb.city.id)
    // فاصله نقاط واقعی تا مرکز شهرها را هم اضافه می‌کنیم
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

type OsrmResponse = {
  code?: string
  routes?: Array<{
    distance?: number
    duration?: number
    geometry?: { coordinates?: Array<[number, number]> }
  }>
}

/**
 * مسیر واقعی رانندگی بین دو نقطه.
 * اول مسیریاب آنلاین (با مهلت کوتاه)، در صورت قطعی/کندی/فیلترینگ، fallback آفلاین.
 * هرگز reject نمی‌شود.
 */
export async function getDrivingRoute(a: LatLon, b: LatLon): Promise<RouteResult> {
  const key = cacheKey(a, b)
  const cached = cache.get(key)
  if (cached) return cached

  let result: RouteResult
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS)
    const url = `${OSRM_BASE}/${a.lon},${a.lat};${b.lon},${b.lat}?overview=simplified&geometries=geojson&alternatives=false&steps=false`
    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(timer)
    if (!res.ok) throw new Error(`OSRM ${res.status}`)
    const data = (await res.json()) as OsrmResponse
    const route = data.routes?.[0]
    if (data.code !== "Ok" || !route?.distance) throw new Error("OSRM no route")
    result = {
      distanceKm: Math.max(Math.round(route.distance / 1000), 1),
      drivingMinutes: route.duration ? Math.round(route.duration / 60) : null,
      geometry: route.geometry?.coordinates ?? null,
      source: "online",
    }
  } catch {
    result = offlineRoute(a, b)
  }

  cache.set(key, result)
  return result
}
