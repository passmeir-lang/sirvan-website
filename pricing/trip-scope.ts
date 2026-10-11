/**
 * pricing/trip-scope.ts — تشخیص «داخل تهران / محلی / بین‌شهری»
 * ══════════════════════════════════════════════════════════════
 * تنها منبع حقیقت برای سه تصمیم که قبلاً در چند کامپوننت تکرار می‌شد:
 *
 *   ۱) این سفر داخل محدوده شهر تهران است؟ ← سقف برآورد داخل تهران
 *   ۲) این سفر واقعاً بین‌شهری است؟        ← بارنامه و بیمه‌نامه مجاز است
 *   ۳) کدام گزینه‌ها برای این سرویس و این مسیر مجازند؟
 *
 * ایراد نسخه قبل (رفع‌شده):
 *   • انتخاب سرویس «حمل بین‌شهری» به‌تنهایی سفر را بین‌شهری می‌کرد، حتی اگر
 *     مبدأ و مقصد هر دو داخل تهران بودند؛ پس بارنامه و بیمه‌نامه روی یک
 *     جابه‌جایی محلی حساب می‌شد.
 *   • محدوده شهری فقط «فاصله تا مرکز شهر < ۳۵ کیلومتر» بود.
 *
 * این فایل کاملاً خالص است (بدون DOM و شبکه) تا در آزمون‌ها، پنل مدیریت،
 * مقایسه‌گر خدمات و برآوردگر یکسان استفاده شود.
 */

import { geoCities, haversineKm, type GeoCity } from "../lib/geo"

export type LatLon = { lat: number; lon: number }

/**
 * tehran-local : هر دو نقطه داخل محدوده شهر تهران
 * local        : هر دو نقطه در یک محدوده شهری دیگر (یا حومه‌ی همان شهر)
 * intercity    : دو شهر متفاوت
 */
export type TripScope = "tehran-local" | "local" | "intercity"

/**
 * محدوده تقریبی شهر تهران (۲۲ منطقه شهرداری) — [lon, lat]
 * ─────────────────────────────────────────────────────────
 * عمداً کمی (حدود ۱ تا ۲ کیلومتر) بزرگ‌تر از مرز رسمی رسم شده تا نقاط لبه
 * شهر (چیتگر، شهرک غرب، تهرانپارس، شهرری) به اشتباه «خارج از تهران» نشوند.
 * شهرهای اقماری (اسلامشهر، پرند، پردیس، لواسان، اندیشه) بیرون این محدوده‌اند
 * و تعرفه / قاعده خودشان را دارند.
 *
 * ⚠️ این یک تقریب مهندسی است، نه مرز حقوقی شهرداری.
 */
export const TEHRAN_CITY_POLYGON: Array<[number, number]> = [
  [51.09, 35.715], // غرب منطقه ۲۲ (حوالی وردآورد)
  [51.16, 35.785], // شمال‌غرب منطقه ۲۲
  [51.27, 35.8], // شهرک غرب / سولقان
  [51.36, 35.82], // درکه / ولنجک
  [51.44, 35.832], // دربند / تجریش
  [51.5, 35.818], // نیاوران / جماران
  [51.545, 35.79], // اقدسیه / لویزان
  [51.6, 35.76], // حکیمیه
  [51.625, 35.725], // شرق تهرانپارس
  [51.6, 35.655], // منطقه ۱۵ شرقی (مسعودیه)
  [51.52, 35.565], // جنوب‌شرق شهرری
  [51.42, 35.545], // جنوب شهرری
  [51.335, 35.58], // منطقه ۱۹ / ۱۸ جنوبی
  [51.24, 35.63], // منطقه ۱۸ غربی
  [51.16, 35.67], // منطقه ۲۱ (کن / چیتگر جنوبی)
]

/** آزمون نقطه در چندضلعی (ray casting) */
export function pointInPolygon(p: LatLon, polygon: Array<[number, number]>): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    const intersects =
      yi > p.lat !== yj > p.lat && p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi
    if (intersects) inside = !inside
  }
  return inside
}

/** آیا این نقطه داخل محدوده شهر تهران است؟ */
export function isInsideTehranCity(p: LatLon | null | undefined): boolean {
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return false
  return pointInPolygon(p, TEHRAN_CITY_POLYGON)
}

/** شعاع محدوده شهری برای شهرهای غیر تهران (کیلومتر) */
export const URBAN_RADIUS_KM = 35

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

/** دو نقطه در یک محدوده شهری؟ (منطق قبلی، برای شهرهای غیر تهران حفظ شد) */
export function isSameUrbanArea(a: LatLon, b: LatLon): boolean {
  const ca = nearestCity(a)
  const cb = nearestCity(b)
  return (
    ca.city.id === cb.city.id &&
    ca.distanceKm < URBAN_RADIUS_KM &&
    cb.distanceKm < URBAN_RADIUS_KM
  )
}

/**
 * شهرهای اقماری استان تهران که سایت آن‌ها را «محدوده خدمت محلی» معرفی می‌کند
 * (config/site.ts → areaServed و صفحات /coverage/). [lat, lon] مرکز تقریبی + شعاع.
 * ─────────────────────────────────────────────────────────────────────
 * مشکل پیشین: تشخیص «محلی/بین‌شهری» برای این نقاط به این بستگی داشت که نزدیک‌ترین
 * شهرِ فهرست lib/geo.ts کدام باشد؛ ونک ← اسلامشهر «محلی» بود ولی ونک ← شهریار
 * (نزدیک‌تر به کرج) و ونک ← پردیس (۳۸ کیلومتر از مرکز تهران) «بین‌شهری» می‌شد و
 * بارنامه و بیمه‌نامه می‌گرفت، در حالی که هر دو در یک صفحه‌ی پوشش محلی معرفی شده‌اند.
 *
 * ⚠️ قاعده‌ی کسب‌وکاری — نیازمند تأیید مالک (فعلاً خاموش):
 *   اگر روشن شود، سفر بین شهر تهران و این حومه‌ها (یا بین دو حومه) «local» است: بدون بارنامه و
 *   بیمه‌نامه و بدون سقف ۵ میلیونی (سقف فقط برای داخل شهر تهران است).
 *   کرج (استان البرز) عمداً در این فهرست نیست؛ تهران ← کرج صفحه‌ی مسیر بین‌شهری دارد.
 *   با false (پیش‌فرض)، رفتار قبلی مبتنی بر نزدیک‌ترین شهر حفظ می‌شود.
 */
export const TEHRAN_METRO_SUBURBS_ARE_LOCAL = false
// ↑ پیش‌فرض false = رفتار فعلی قیمت حفظ می‌شود. اثر true با پیکربندی پیش‌فرض (کفی، سمند، روشن‌نشو):
//   ونک ← پردیس ۴۵km: ۷٬۳۰۰٬۰۰۰ ← ۵٬۳۷۵٬۰۰۰ · ونک ← شهریار ۳۸km: ۶٬۹۰۰٬۰۰۰ ← ۴٬۸۵۰٬۰۰۰
//   ونک ← فرودگاه امام ۵۵km: ۷٬۸۵۰٬۰۰۰ ← ۶٬۱۲۵٬۰۰۰ (بدون ۵۰۰٬۰۰۰ بارنامه/بیمه‌نامه)

export type MetroSatellite = { id: string; name: string; lat: number; lon: number; radiusKm: number }

export const TEHRAN_METRO_SATELLITES: readonly MetroSatellite[] = [
  { id: "eslamshahr", name: "اسلامشهر", lat: 35.5446, lon: 51.235, radiusKm: 7 },
  { id: "shahriar", name: "شهریار", lat: 35.6597, lon: 51.0592, radiusKm: 6 },
  { id: "andisheh", name: "اندیشه", lat: 35.6935, lon: 51.023, radiusKm: 4 },
  { id: "robat-karim", name: "رباط‌کریم", lat: 35.4846, lon: 51.0829, radiusKm: 5 },
  { id: "pardis", name: "پردیس", lat: 35.7417, lon: 51.809, radiusKm: 6 },
  { id: "bumehen", name: "بومهن", lat: 35.73, lon: 51.869, radiusKm: 5 },
  { id: "varamin", name: "ورامین", lat: 35.3242, lon: 51.6457, radiusKm: 7 },
  { id: "pakdasht", name: "پاکدشت", lat: 35.4817, lon: 51.6803, radiusKm: 6 },
  { id: "ikia", name: "فرودگاه امام خمینی", lat: 35.4161, lon: 51.1522, radiusKm: 7 },
]

/** نقطه در یکی از حومه‌های محدوده خدمت محلی تهران است؟ (شناسه حومه یا null) */
export function tehranMetroSatelliteOf(p: LatLon | null | undefined): string | null {
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return null
  for (const s of TEHRAN_METRO_SATELLITES) {
    if (haversineKm({ lat: p.lat, lon: p.lon } as GeoCity, s as unknown as GeoCity) <= s.radiusKm)
      return s.id
  }
  return null
}

/** شهر تهران یا یکی از حومه‌های محدوده خدمت محلی */
export function isInTehranMetroServiceArea(p: LatLon | null | undefined): boolean {
  return isInsideTehranCity(p) || tehranMetroSatelliteOf(p) !== null
}

/**
 * دامنه سفر را فقط از مبدأ و مقصد واقعی تعیین می‌کند — نه از نام سرویس.
 * سرویس بدون مقصد (امداد، باتری، تعمیر، وینچ): محل حادثه داخل تهران ← tehran-local.
 */
export function classifyTrip(
  origin: LatLon | null | undefined,
  destination: LatLon | null | undefined,
  needsDestination = true,
  opts: { metroSuburbsLocal?: boolean } = {},
): TripScope {
  const metroLocal = opts.metroSuburbsLocal ?? TEHRAN_METRO_SUBURBS_ARE_LOCAL
  if (!origin) return "local"
  if (!needsDestination) return isInsideTehranCity(origin) ? "tehran-local" : "local"
  if (!destination) return isInsideTehranCity(origin) ? "tehran-local" : "local"
  if (isInsideTehranCity(origin) && isInsideTehranCity(destination)) {
    return "tehran-local"
  }
  if (
    metroLocal &&
    isInTehranMetroServiceArea(origin) &&
    isInTehranMetroServiceArea(destination)
  ) {
    return "local"
  }
  return isSameUrbanArea(origin, destination) ? "local" : "intercity"
}

/** سفر بین‌شهری است؟ */
export function isIntercityScope(scope: TripScope | null | undefined): boolean {
  return scope === "intercity"
}

/** برچسب فارسی دامنه سفر — برای خلاصه برآورد و پیام واتساپ */
export const TRIP_SCOPE_LABELS: Record<TripScope, string> = {
  "tehran-local": "داخل شهر تهران",
  local: "درون‌شهری / حومه",
  intercity: "بین‌شهری",
}
