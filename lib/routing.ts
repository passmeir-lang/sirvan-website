/**
 * موتور مسیریابی — مسیر واقعی رانندگی با زنجیره چند سرویس‌دهنده.
 *
 * ترتیب سرویس‌دهنده‌ها (سازگار با Cloudflare Pages رایگان):
 *   ۱) نشان (Neshan) از طریق پراکسی سمت سرور ‎/api/geo/route‎ — کلید هرگز به مرورگر نمی‌رسد
 *      (متغیر محیطی NESHAN_API_KEY در Cloudflare Pages؛ بدون آن پراکسی ۵۰۳ می‌دهد و رد می‌شود)
 *   ۲) OpenRouteService — اگر NEXT_PUBLIC_ORS_KEY تعریف شده باشد (کلید عمومی و محدود به دامنه)
 *   ۳) GraphHopper — اگر NEXT_PUBLIC_GRAPHHOPPER_KEY تعریف شده باشد
 *   ۴) OSRM عمومی — بدون کلید؛ سرور نمایشی است و تضمین دسترس‌پذیری ندارد
 *   ۵) برآورد آفلاین (ماتریس جاده‌ای / خط مستقیم × ضریب جاده) — همیشه جواب دارد
 *      ولی «تقریبی» علامت می‌خورد و هرگز به‌عنوان مسیر واقعی نمایش داده نمی‌شود.
 *
 * ✅ رفع ایراد بحرانی: در نسخه قبل آدرس هر سه سرویس آنلاین با «{{…}}» خراب شده بود
 *    (`{{https://…}}`)؛ fetch به یک آدرس نسبی روی همین سایت می‌رفت، ۴۰۴ می‌گرفت و
 *    برآوردگر بی‌صدا همیشه به برآورد آفلاین (خط مستقیم × ۱٫۴۵) سقوط می‌کرد.
 */

import { geoCities, haversineKm, roadDistanceKm, type GeoCity } from "@/lib/geo"
import { isSameUrbanArea as sameUrbanArea } from "@/pricing/trip-scope"

export type LatLon = { lat: number; lon: number }

/** مختصات مسیر به صورت [lon, lat] — مطابق GeoJSON */
export type RouteGeometry = Array<[number, number]>

export type RouteProvider = "neshan" | "ors" | "graphhopper" | "osrm"

export type RouteResult = {
  distanceKm: number
  /** مدت رانندگی خودروی سواری — null یعنی از سرعت متوسط پیکربندی محاسبه کنید */
  drivingMinutes: number | null
  /** مسیر واقعی برای رسم روی نقشه — null یعنی خط‌چین نمادین رسم شود */
  geometry: RouteGeometry | null
  /** منبع محاسبه — online = مسیریاب واقعی شبکه معابر */
  source: "online" | "matrix" | "offline"
  /** true یعنی مسافت از مسیریاب واقعی نیامده و تقریبی است */
  approximate: boolean
  /** فاصله خط مستقیم — فقط برای شفافیت در رابط کاربری */
  straightKm: number
  provider?: RouteProvider
}

/** ضریب تبدیل فاصله مستقیم به جاده‌ای (فقط برای برآورد آفلاین) */
const ROAD_FACTOR_INTERCITY = 1.28
/** مسیرهای درون‌شهری پیچ‌وخم بیشتری دارند */
const ROAD_FACTOR_URBAN = 1.4

const TIMEOUT_MS = 6000

/** کش درون‌حافظه‌ای — جلوگیری از درخواست تکراری هنگام جابه‌جایی جزئی پین (~۱۱ متر) */
const cache = new Map<string, RouteResult>()
const CACHE_LIMIT = 60

function cacheKey(a: LatLon, b: LatLon): string {
  const r = (n: number) => n.toFixed(4)
  return `${r(a.lat)},${r(a.lon)}|${r(b.lat)},${r(b.lon)}`
}

function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  return fetch(url, { ...init, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  )
}

function straightKm(a: LatLon, b: LatLon): number {
  return Math.round(haversineKm(a as GeoCity, b as GeoCity) * 10) / 10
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

/** آیا دو نقطه در یک محدوده شهری هستند؟ (منبع واحد: pricing/trip-scope.ts) */
export function isSameUrbanArea(a: LatLon, b: LatLon): boolean {
  return sameUrbanArea(a, b)
}

/** گرد کردن مسافت جاده‌ای: زیر ۱۰ کیلومتر با یک رقم اعشار، بالاتر عدد صحیح */
export function roundKm(km: number): number {
  if (!Number.isFinite(km) || km <= 0) return 0
  return km < 10 ? Math.max(0.5, Math.round(km * 10) / 10) : Math.round(km)
}

/* ────────── ۱) پراکسی نشان (سمت سرور) ────────── */

/** اگر پراکسی در این نشست در دسترس نبود (۴۰۴ در محیط استاتیک، ۵۰۳ بدون کلید)، دیگر امتحان نمی‌شود */
let geoProxyUnavailable = false

export function markGeoProxyUnavailable(): void {
  geoProxyUnavailable = true
}
export function isGeoProxyUnavailable(): boolean {
  return geoProxyUnavailable
}

async function routeNeshan(a: LatLon, b: LatLon): Promise<RouteResult> {
  if (geoProxyUnavailable) throw new Error("proxy unavailable")
  const params = new URLSearchParams({
    o: `${a.lat.toFixed(6)},${a.lon.toFixed(6)}`,
    d: `${b.lat.toFixed(6)},${b.lon.toFixed(6)}`,
  })
  const res = await fetchWithTimeout(`/api/geo/route?${params.toString()}`)
  if (res.status === 404 || res.status === 503) {
    geoProxyUnavailable = true
    throw new Error(`proxy ${res.status}`)
  }
  if (!res.ok) throw new Error(`proxy ${res.status}`)
  const data = (await res.json()) as {
    ok?: boolean
    distanceMeters?: number
    durationSeconds?: number
    geometry?: RouteGeometry | null
  }
  if (!data.ok || !data.distanceMeters) throw new Error("neshan no route")
  return {
    distanceKm: roundKm(data.distanceMeters / 1000),
    drivingMinutes: data.durationSeconds ? Math.round(data.durationSeconds / 60) : null,
    geometry: data.geometry && data.geometry.length > 1 ? data.geometry : null,
    source: "online",
    approximate: false,
    straightKm: straightKm(a, b),
    provider: "neshan",
  }
}

/* ────────── ۲) OpenRouteService ────────── */

async function routeOrs(a: LatLon, b: LatLon): Promise<RouteResult> {
  const key = process.env.NEXT_PUBLIC_ORS_KEY
  if (!key) throw new Error("no ORS key")
  const url =
    "https://api.openrouteservice.org/v2/directions/driving-car" +
    `?api_key=${encodeURIComponent(key)}&start=${a.lon},${a.lat}&end=${b.lon},${b.lat}`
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
    distanceKm: roundKm(distance / 1000),
    drivingMinutes: f?.properties?.summary?.duration
      ? Math.round(f.properties.summary.duration / 60)
      : null,
    geometry: f?.geometry?.coordinates ?? null,
    source: "online",
    approximate: false,
    straightKm: straightKm(a, b),
    provider: "ors",
  }
}

/* ────────── ۳) GraphHopper ────────── */

async function routeGraphHopper(a: LatLon, b: LatLon): Promise<RouteResult> {
  const key = process.env.NEXT_PUBLIC_GRAPHHOPPER_KEY
  if (!key) throw new Error("no GraphHopper key")
  const url =
    "https://graphhopper.com/api/1/route" +
    `?point=${a.lat},${a.lon}&point=${b.lat},${b.lon}` +
    `&profile=car&points_encoded=false&key=${encodeURIComponent(key)}`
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
    distanceKm: roundKm(p.distance / 1000),
    drivingMinutes: p.time ? Math.round(p.time / 60000) : null,
    geometry: p.points?.coordinates ?? null,
    source: "online",
    approximate: false,
    straightKm: straightKm(a, b),
    provider: "graphhopper",
  }
}

/* ────────── ۴) OSRM عمومی ────────── */

async function routeOsrm(a: LatLon, b: LatLon): Promise<RouteResult> {
  const url =
    "https://router.project-osrm.org/route/v1/driving/" +
    `${a.lon},${a.lat};${b.lon},${b.lat}` +
    "?overview=full&geometries=geojson&alternatives=false&steps=false"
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
    distanceKm: roundKm(route.distance / 1000),
    drivingMinutes: route.duration ? Math.round(route.duration / 60) : null,
    geometry: route.geometry?.coordinates ?? null,
    source: "online",
    approximate: false,
    straightKm: straightKm(a, b),
    provider: "osrm",
  }
}

/* ────────── ۵) برآورد آفلاین ────────── */

/** همیشه جواب دارد — ماتریس جاده‌ای داخلی یا ضریب جاده. همیشه approximate=true */
export function offlineRoute(a: LatLon, b: LatLon): RouteResult {
  const ca = nearestCity(a)
  const cb = nearestCity(b)
  const straight = straightKm(a, b)

  // دو شهر متفاوت و هر دو نزدیک مراکز شناخته‌شده ← ماتریس جاده‌ای داخلی
  if (ca.city.id !== cb.city.id && ca.distanceKm < 25 && cb.distanceKm < 25) {
    const matrixKm = roadDistanceKm(ca.city.id, cb.city.id)
    const distanceKm = Math.round(
      matrixKm + (ca.distanceKm + cb.distanceKm) * ROAD_FACTOR_URBAN * 0.6,
    )
    return {
      distanceKm,
      drivingMinutes: null,
      geometry: null,
      source: "matrix",
      approximate: true,
      straightKm: straight,
    }
  }

  const urban = isSameUrbanArea(a, b)
  const factor = urban ? ROAD_FACTOR_URBAN : ROAD_FACTOR_INTERCITY
  const distanceKm = Math.max(roundKm(straight * factor), urban ? 1 : 5)
  return {
    distanceKm,
    drivingMinutes: null,
    geometry: null,
    source: "offline",
    approximate: true,
    straightKm: straight,
  }
}

/* ────────── API عمومی ────────── */

const PROVIDERS = [routeNeshan, routeOrs, routeGraphHopper, routeOsrm]

/**
 * مسیر واقعی رانندگی بین دو نقطه.
 * زنجیره: نشان ← ORS ← GraphHopper ← OSRM ← آفلاین. هرگز reject نمی‌شود.
 * نتیجه آفلاین کش نمی‌شود تا با برگشت اینترنت، مسیر واقعی دوباره امتحان شود.
 */
export async function getDrivingRoute(a: LatLon, b: LatLon): Promise<RouteResult> {
  const key = cacheKey(a, b)
  const cached = cache.get(key)
  if (cached) return cached

  for (const provider of PROVIDERS) {
    try {
      const result = await provider(a, b)
      if (cache.size >= CACHE_LIMIT) {
        const first = cache.keys().next().value
        if (first !== undefined) cache.delete(first)
      }
      cache.set(key, result)
      return result
    } catch {
      // سرویس‌دهنده بعدی
    }
  }
  return offlineRoute(a, b)
}

/** برچسب فارسی منبع مسیر — برای نمایش شفاف */
export function routeSourceLabel(route: RouteResult | null | undefined): string {
  if (!route) return ""
  if (!route.approximate) return "مسیر واقعی رانندگی"
  return route.source === "matrix"
    ? "تقریبی — از جدول فاصله شهرها (مسیریاب در دسترس نبود)"
    : "تقریبی — خط مستقیم × ضریب جاده (مسیریاب در دسترس نبود)"
}
