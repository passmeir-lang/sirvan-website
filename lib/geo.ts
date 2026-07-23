/**
 * موتور جغرافیایی برآوردگر و نقشه پوشش —
 * مختصات شهرها، ماتریس فاصله جاده‌ای و توابع کمکی.
 * کاملاً استاتیک و بدون نیاز به هیچ API خارجی (fallback همیشه فعال است).
 */

export type GeoCity = {
  id: string
  name: string
  /** طول جغرافیایی */
  lon: number
  /** عرض جغرافیایی */
  lat: number
  /** آیا در شبکه اصلی پوشش اعزام سریع است؟ */
  hub?: boolean
  /** جزیره — نیازمند لندینگ‌کرافت */
  island?: boolean
}

export const geoCities: GeoCity[] = [
  { id: "tehran", name: "تهران", lon: 51.39, lat: 35.69, hub: true },
  { id: "karaj", name: "کرج", lon: 51.0, lat: 35.84, hub: true },
  { id: "qom", name: "قم", lon: 50.88, lat: 34.64, hub: true },
  { id: "qazvin", name: "قزوین", lon: 50.0, lat: 36.27 },
  { id: "sari", name: "ساری (مازندران)", lon: 53.06, lat: 36.56 },
  { id: "rasht", name: "رشت (گیلان)", lon: 49.58, lat: 37.28 },
  { id: "isfahan", name: "اصفهان", lon: 51.67, lat: 32.65 },
  { id: "mashhad", name: "مشهد", lon: 59.61, lat: 36.3 },
  { id: "shiraz", name: "شیراز", lon: 52.53, lat: 29.6 },
  { id: "tabriz", name: "تبریز", lon: 46.29, lat: 38.08 },
  { id: "ahvaz", name: "اهواز", lon: 48.67, lat: 31.32 },
  { id: "kerman", name: "کرمان", lon: 57.08, lat: 30.28 },
  { id: "yazd", name: "یزد", lon: 54.37, lat: 31.9 },
  { id: "hamedan", name: "همدان", lon: 48.51, lat: 34.8 },
  { id: "kermanshah", name: "کرمانشاه", lon: 47.06, lat: 34.31 },
  { id: "zanjan", name: "زنجان", lon: 48.48, lat: 36.67 },
  { id: "arak", name: "اراک", lon: 49.69, lat: 34.09 },
  { id: "semnan", name: "سمنان", lon: 53.39, lat: 35.57 },
  { id: "gorgan", name: "گرگان", lon: 54.43, lat: 36.84 },
  { id: "ardabil", name: "اردبیل", lon: 48.29, lat: 38.25 },
  { id: "urmia", name: "ارومیه", lon: 45.07, lat: 37.55 },
  { id: "bushehr", name: "بوشهر", lon: 50.83, lat: 28.92 },
  { id: "bandar-abbas", name: "بندرعباس", lon: 56.28, lat: 27.18 },
  { id: "zahedan", name: "زاهدان", lon: 60.86, lat: 29.5 },
  { id: "kish", name: "کیش", lon: 53.98, lat: 26.53, island: true },
]

export function getGeoCity(id: string): GeoCity | undefined {
  return geoCities.find((c) => c.id === id)
}

/**
 * ماتریس فاصله جاده‌ای واقعی (کیلومتر).
 * کلیدها با «__» جدا می‌شوند تا با خط تیره داخل شناسه‌ها تداخل نکند.
 * برای مسیرهایی که اینجا نیستند، fallback هوشمند (هاورساین × ضریب جاده) استفاده می‌شود.
 */
const roadDistances: Record<string, number> = {
  tehran__karaj: 45,
  tehran__qom: 150,
  tehran__qazvin: 150,
  tehran__sari: 260,
  tehran__rasht: 325,
  tehran__isfahan: 450,
  tehran__mashhad: 900,
  tehran__shiraz: 935,
  tehran__tabriz: 620,
  tehran__ahvaz: 815,
  tehran__kerman: 990,
  tehran__yazd: 625,
  tehran__hamedan: 320,
  tehran__kermanshah: 500,
  tehran__zanjan: 330,
  tehran__arak: 285,
  tehran__semnan: 220,
  tehran__gorgan: 400,
  tehran__ardabil: 590,
  tehran__urmia: 740,
  tehran__bushehr: 1090,
  "tehran__bandar-abbas": 1280,
  tehran__zahedan: 1600,
  tehran__kish: 1250, // تا بندر چارک — ادامه مسیر با لندینگ‌کرافت
  karaj__qazvin: 110,
  qom__isfahan: 300,
  isfahan__shiraz: 480,
  isfahan__yazd: 320,
  shiraz__bushehr: 290,
  tabriz__urmia: 180,
  tabriz__ardabil: 220,
  mashhad__gorgan: 560,
}

/** ضریب تبدیل فاصله مستقیم به فاصله جاده‌ای در fallback */
const ROAD_FACTOR = 1.28

export function haversineKm(a: GeoCity, b: GeoCity): number {
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLon = ((b.lon - a.lon) * Math.PI) / 180
  const la1 = (a.lat * Math.PI) / 180
  const la2 = (b.lat * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** فاصله جاده‌ای دو شهر — اول ماتریس واقعی، بعد fallback. هرگز خطا نمی‌دهد. */
export function roadDistanceKm(originId: string, destId: string): number {
  if (originId === destId) return 25 // جابه‌جایی داخل‌شهری متوسط
  const key1 = `${originId}__${destId}`
  const key2 = `${destId}__${originId}`
  const known = roadDistances[key1] ?? roadDistances[key2]
  if (known) return known
  const a = getGeoCity(originId)
  const b = getGeoCity(destId)
  if (!a || !b) return 0
  return Math.round(haversineKm(a, b) * ROAD_FACTOR)
}

/** تبدیل مختصات جغرافیایی به مختصات SVG نقشه ایران */
const MAP_BOUNDS = {
  LON_MIN: 44,
  LON_MAX: 63.6,
  LAT_MIN: 25,
  LAT_MAX: 39.8,
} as const

export function projectToMap(
  lon: number,
  lat: number,
  width: number,
  height: number,
): { x: number; y: number } {
  const { LON_MIN, LON_MAX, LAT_MIN, LAT_MAX } = MAP_BOUNDS
  return {
    x: ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * width,
    y: ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * height,
  }
}

/** معکوس projectToMap — تبدیل مختصات بوم نقشه به طول/عرض جغرافیایی (برای پین روی نقشه) */
export function unprojectFromMap(
  x: number,
  y: number,
  width: number,
  height: number,
): { lon: number; lat: number } {
  const { LON_MIN, LON_MAX, LAT_MIN, LAT_MAX } = MAP_BOUNDS
  return {
    lon: LON_MIN + (x / width) * (LON_MAX - LON_MIN),
    lat: LAT_MAX - (y / height) * (LAT_MAX - LAT_MIN),
  }
}

/** قالب‌بندی مدت زمان به فارسی: «۵ ساعت و ۳۰ دقیقه» */
export function formatDurationFa(totalMinutes: number): string {
  const faNum = (n: number) => String(n).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)])
  const h = Math.floor(totalMinutes / 60)
  const m = Math.round(totalMinutes % 60)
  if (h === 0) return `${faNum(m)} دقیقه`
  if (m === 0) return `${faNum(h)} ساعت`
  return `${faNum(h)} ساعت و ${faNum(m)} دقیقه`
}
