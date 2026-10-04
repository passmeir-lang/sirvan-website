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
 * دامنه سفر را فقط از مبدأ و مقصد واقعی تعیین می‌کند — نه از نام سرویس.
 * سرویس بدون مقصد (امداد، باتری، تعمیر، وینچ): محل حادثه داخل تهران ← tehran-local.
 */
export function classifyTrip(
  origin: LatLon | null | undefined,
  destination: LatLon | null | undefined,
  needsDestination = true,
): TripScope {
  if (!origin) return "local"
  if (!needsDestination) return isInsideTehranCity(origin) ? "tehran-local" : "local"
  if (!destination) return isInsideTehranCity(origin) ? "tehran-local" : "local"
  if (isInsideTehranCity(origin) && isInsideTehranCity(destination)) {
    return "tehran-local"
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
