/**
 * موتور مکان‌یابی استاتیک — جست‌وجوی محله/خیابان/شهر، معکوس‌یابی مختصات،
 * مکان‌های اخیر و ذخیره‌شده (localStorage).
 * کاملاً سمت کلاینت و بدون نیاز به هیچ سرویس خارجی — هرگز از کار نمی‌افتد.
 */

import { geoCities, haversineKm, type GeoCity } from "@/lib/geo"

export type PlaceKind = "city" | "district" | "landmark" | "road"

export type Place = {
  id: string
  name: string
  lat: number
  lon: number
  /** شناسه شهر مادر در geoCities */
  cityId: string
  kind: PlaceKind
  aliases?: string[]
}

/** نقطه مکانی انتخاب‌شده توسط کاربر — از جست‌وجو، GPS یا پین روی نقشه */
export type LocationPoint = {
  name: string
  lat: number
  lon: number
  cityId: string
  source: "place" | "gps" | "pin"
  /** جزئیات دستی آدرس که مشتری اضافه می‌کند (کوچه، پلاک، واحد، نشانی پارکینگ) */
  detail?: string
}

/* ────────── دیتاست محله‌ها و نقاط شاخص ────────── */

const districts: Place[] = [
  // شمال تهران
  {
    id: "tajrish",
    name: "تجریش",
    lat: 35.805,
    lon: 51.433,
    cityId: "tehran",
    kind: "district",
    aliases: ["میدان تجریش", "شمیران"],
  },
  {
    id: "niavaran",
    name: "نیاوران",
    lat: 35.816,
    lon: 51.47,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "elahiyeh",
    name: "الهیه / جردن",
    lat: 35.783,
    lon: 51.421,
    cityId: "tehran",
    kind: "district",
    aliases: ["فرشته", "نلسون ماندلا"],
  },
  {
    id: "velenjak",
    name: "ولنجک",
    lat: 35.81,
    lon: 51.4,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "zaferaniyeh",
    name: "زعفرانیه",
    lat: 35.807,
    lon: 51.415,
    cityId: "tehran",
    kind: "district",
  },
  // غرب تهران
  {
    id: "saadat-abad",
    name: "سعادت‌آباد",
    lat: 35.785,
    lon: 51.375,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "shahrak-gharb",
    name: "شهرک غرب",
    lat: 35.76,
    lon: 51.369,
    cityId: "tehran",
    kind: "district",
    aliases: ["میدان صنعت"],
  },
  {
    id: "punak",
    name: "پونک",
    lat: 35.762,
    lon: 51.331,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "sadeghiyeh",
    name: "صادقیه",
    lat: 35.719,
    lon: 51.336,
    cityId: "tehran",
    kind: "district",
    aliases: ["فلکه دوم صادقیه", "آریاشهر"],
  },
  {
    id: "gisha",
    name: "گیشا",
    lat: 35.738,
    lon: 51.379,
    cityId: "tehran",
    kind: "district",
    aliases: ["کوی نصر"],
  },
  {
    id: "ekbatan",
    name: "اکباتان",
    lat: 35.708,
    lon: 51.308,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "chitgar",
    name: "چیتگر",
    lat: 35.72,
    lon: 51.205,
    cityId: "tehran",
    kind: "district",
    aliases: ["دریاچه خلیج فارس"],
  },
  {
    id: "yaftabad",
    name: "یافت‌آباد",
    lat: 35.66,
    lon: 51.312,
    cityId: "tehran",
    kind: "district",
  },
  // مرکز تهران
  {
    id: "vanak",
    name: "ونک",
    lat: 35.757,
    lon: 51.41,
    cityId: "tehran",
    kind: "district",
    aliases: ["میدان ونک"],
  },
  {
    id: "yusef-abad",
    name: "یوسف‌آباد",
    lat: 35.733,
    lon: 51.407,
    cityId: "tehran",
    kind: "district",
    aliases: ["امیرآباد"],
  },
  {
    id: "enghelab",
    name: "میدان انقلاب",
    lat: 35.701,
    lon: 51.391,
    cityId: "tehran",
    kind: "landmark",
  },
  {
    id: "azadi",
    name: "میدان آزادی",
    lat: 35.7,
    lon: 51.338,
    cityId: "tehran",
    kind: "landmark",
  },
  {
    id: "bazar",
    name: "بازار تهران",
    lat: 35.673,
    lon: 51.421,
    cityId: "tehran",
    kind: "landmark",
    aliases: ["مولوی", "۱۵ خرداد"],
  },
  // شرق تهران
  {
    id: "tehranpars",
    name: "تهران‌پارس",
    lat: 35.735,
    lon: 51.545,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "narmak",
    name: "نارمک",
    lat: 35.728,
    lon: 51.503,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "resalat",
    name: "رسالت",
    lat: 35.738,
    lon: 51.47,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "lavizan",
    name: "لویزان",
    lat: 35.774,
    lon: 51.508,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "piroozi",
    name: "پیروزی",
    lat: 35.691,
    lon: 51.478,
    cityId: "tehran",
    kind: "district",
  },
  // جنوب تهران
  {
    id: "afsariyeh",
    name: "افسریه",
    lat: 35.653,
    lon: 51.492,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "shahre-rey",
    name: "شهرری",
    lat: 35.594,
    lon: 51.438,
    cityId: "tehran",
    kind: "district",
    aliases: ["ری"],
  },
  // اطراف تهران
  {
    id: "eslamshahr",
    name: "اسلام‌شهر",
    lat: 35.561,
    lon: 51.235,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "shahriar",
    name: "شهریار",
    lat: 35.659,
    lon: 51.059,
    cityId: "tehran",
    kind: "district",
    aliases: ["اندیشه"],
  },
  {
    id: "pardis",
    name: "پردیس",
    lat: 35.744,
    lon: 51.816,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "boomehen",
    name: "بومهن",
    lat: 35.73,
    lon: 51.863,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "pakdasht",
    name: "پاکدشت",
    lat: 35.478,
    lon: 51.68,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "varamin",
    name: "ورامین",
    lat: 35.325,
    lon: 51.646,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "lavasan",
    name: "لواسان",
    lat: 35.822,
    lon: 51.63,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "fasham",
    name: "فشم",
    lat: 35.932,
    lon: 51.526,
    cityId: "tehran",
    kind: "district",
  },
  {
    id: "ika-airport",
    name: "فرودگاه امام خمینی",
    lat: 35.416,
    lon: 51.152,
    cityId: "tehran",
    kind: "landmark",
    aliases: ["IKA", "فرودگاه امام"],
  },
  {
    id: "mehrabad",
    name: "فرودگاه مهرآباد",
    lat: 35.692,
    lon: 51.313,
    cityId: "tehran",
    kind: "landmark",
  },
  // کرج
  {
    id: "gohardasht",
    name: "گوهردشت (رجایی‌شهر)",
    lat: 35.86,
    lon: 50.96,
    cityId: "karaj",
    kind: "district",
  },
  {
    id: "mehrshahr",
    name: "مهرشهر",
    lat: 35.795,
    lon: 50.918,
    cityId: "karaj",
    kind: "district",
  },
  {
    id: "fardis",
    name: "فردیس",
    lat: 35.72,
    lon: 50.985,
    cityId: "karaj",
    kind: "district",
  },
  {
    id: "hashtgerd",
    name: "هشتگرد",
    lat: 35.962,
    lon: 50.68,
    cityId: "karaj",
    kind: "district",
  },
  // جاده‌ها و محورهای پرتردد
  {
    id: "chalus-road",
    name: "جاده چالوس",
    lat: 36.05,
    lon: 51.2,
    cityId: "karaj",
    kind: "road",
    aliases: ["کرج چالوس"],
  },
  {
    id: "haraz-road",
    name: "جاده هراز",
    lat: 35.9,
    lon: 52.1,
    cityId: "tehran",
    kind: "road",
    aliases: ["آب‌اسک", "رودهن"],
  },
  {
    id: "firoozkooh-road",
    name: "جاده فیروزکوه",
    lat: 35.7,
    lon: 52.4,
    cityId: "tehran",
    kind: "road",
  },
  {
    id: "tehran-qom-fw",
    name: "اتوبان تهران–قم",
    lat: 35.35,
    lon: 51.1,
    cityId: "tehran",
    kind: "road",
    aliases: ["عوارضی قم"],
  },
  {
    id: "tehran-shomal-fw",
    name: "آزادراه تهران–شمال",
    lat: 35.95,
    lon: 51.3,
    cityId: "tehran",
    kind: "road",
  },
  {
    id: "saveh-road",
    name: "اتوبان ساوه",
    lat: 35.45,
    lon: 50.85,
    cityId: "tehran",
    kind: "road",
  },
  {
    id: "karaj-qazvin-fw",
    name: "اتوبان کرج–قزوین",
    lat: 36.05,
    lon: 50.5,
    cityId: "karaj",
    kind: "road",
  },
]

const cityPlaces: Place[] = geoCities.map((c: GeoCity) => ({
  id: `city-${c.id}`,
  name: c.name,
  lat: c.lat,
  lon: c.lon,
  cityId: c.id,
  kind: "city" as const,
}))

/** همه مکان‌های قابل جست‌وجو — شهرها + محله‌ها + نقاط شاخص + جاده‌ها */
export const places: Place[] = [...cityPlaces, ...districts]

/* ────────── جست‌وجو و معکوس‌یابی ────────── */

/** نرمال‌سازی متن فارسی برای جست‌وجوی مقاوم در برابر تفاوت حروف عربی/فارسی و نیم‌فاصله */
export function normalizeFa(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))) // ارقام فارسی → لاتین
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))) // ارقام عربی → لاتین
    .replace(/[\u064a\u0649]/g, "\u06cc") // ي / ى → ی
    .replace(/\u0643/g, "\u06a9") // ك → ک
    .replace(/\u0629/g, "\u0647") // ة → ه
    .replace(/[\u0623\u0625\u0671]/g, "\u0627") // أ / إ → ا
    .replace(/[\u200c\u200f\u200e]/g, " ") // نیم‌فاصله و نویسه‌های جهت → فاصله
    .replace(/[\u064b-\u065f]/g, "") // اعراب
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
}

/** جست‌وجوی مکان با رتبه‌بندی: شروع‌شونده > شامل > مستعار */
export function searchPlaces(query: string, limit = 8): Place[] {
  const q = normalizeFa(query)
  if (!q) return []
  const scored: Array<{ place: Place; score: number }> = []
  for (const place of places) {
    const name = normalizeFa(place.name)
    let score = -1
    if (name.startsWith(q)) score = 100
    else if (name.includes(q)) score = 60
    else if (place.aliases?.some((a) => normalizeFa(a).includes(q))) score = 40
    if (score >= 0) {
      // شهرها و محله‌های تهران اولویت بالاتر
      if (place.kind === "city") score += 8
      if (place.cityId === "tehran" || place.cityId === "karaj") score += 4
      scored.push({ place, score })
    }
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.place)
}

/** نزدیک‌ترین مکان دیتاست به مختصات داده‌شده — معکوس‌یابی آفلاین */
export function nearestPlace(
  lat: number,
  lon: number,
): { place: Place; distanceKm: number } {
  const probe = { id: "probe", name: "", lat, lon } as GeoCity
  let best: Place = places[0]
  let bestD = Infinity
  for (const place of places) {
    const d = haversineKm(probe, {
      id: place.id,
      name: place.name,
      lat: place.lat,
      lon: place.lon,
    } as GeoCity)
    if (d < bestD) {
      bestD = d
      best = place
    }
  }
  return { place: best, distanceKm: bestD }
}

/** توصیف فارسی یک مختصات — مثل «نزدیک ونک، تهران» */
export function describePoint(lat: number, lon: number): LocationPoint {
  const { place, distanceKm } = nearestPlace(lat, lon)
  const city = geoCities.find((c) => c.id === place.cityId)
  let name: string
  if (distanceKm < 1.5) name = place.name
  else if (distanceKm < 12) name = `نزدیک ${place.name}`
  else if (city) name = `حوالی ${city.name}`
  else name = "نقطه انتخابی روی نقشه"
  return { name, lat, lon, cityId: place.cityId, source: "pin" }
}

/** تبدیل Place به LocationPoint */
export function placeToPoint(place: Place): LocationPoint {
  return {
    name: place.name,
    lat: place.lat,
    lon: place.lon,
    cityId: place.cityId,
    source: "place",
  }
}

/** دسته شهر برای زمان رسیدن امدادگر (پیکربندی pickupMinutes) */
export function pickupZone(cityId: string): "tehran" | "karaj" | "other" {
  if (cityId === "tehran") return "tehran"
  if (cityId === "karaj") return "karaj"
  return "other"
}

/* ────────── مکان‌های اخیر و ذخیره‌شده (localStorage) ────────── */

const RECENT_KEY = "sirvan.recentLocations.v1"
const SAVED_KEY = "sirvan.savedLocations.v1"
const RECENT_MAX = 5

function readStore(key: string): LocationPoint[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (p): p is LocationPoint =>
        typeof p === "object" &&
        p !== null &&
        typeof (p as LocationPoint).name === "string" &&
        typeof (p as LocationPoint).lat === "number" &&
        typeof (p as LocationPoint).lon === "number",
    )
  } catch {
    return []
  }
}

function writeStore(key: string, value: LocationPoint[]): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* حافظه پر یا غیرفعال — بی‌صدا رد می‌شویم */
  }
}

export function getRecentLocations(): LocationPoint[] {
  return readStore(RECENT_KEY)
}

export function addRecentLocation(point: LocationPoint): void {
  const rest = readStore(RECENT_KEY).filter(
    (p) => !(Math.abs(p.lat - point.lat) < 0.002 && Math.abs(p.lon - point.lon) < 0.002),
  )
  writeStore(RECENT_KEY, [point, ...rest].slice(0, RECENT_MAX))
}

export function getSavedLocations(): LocationPoint[] {
  return readStore(SAVED_KEY)
}

export function toggleSavedLocation(point: LocationPoint): LocationPoint[] {
  const current = readStore(SAVED_KEY)
  const without = current.filter(
    (p) => !(Math.abs(p.lat - point.lat) < 0.002 && Math.abs(p.lon - point.lon) < 0.002),
  )
  const next =
    without.length === current.length ? [point, ...current].slice(0, 8) : without
  writeStore(SAVED_KEY, next)
  return next
}

export function isSavedLocation(point: LocationPoint): boolean {
  return readStore(SAVED_KEY).some(
    (p) => Math.abs(p.lat - point.lat) < 0.002 && Math.abs(p.lon - point.lon) < 0.002,
  )
}
