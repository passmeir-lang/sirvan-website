/**
 * components/estimator/presets.ts — گزینه‌ها و میان‌برهای آماده فرم برآورد
 * ═══════════════════════════════════════════════════════════════════════════
 * فقط داده نمایشی و انتخاب‌های پیش‌فرض اینجاست؛ هیچ عددی از قیمت‌گذاری
 * و هیچ مختصاتی هاردکد نمی‌شود. مکان‌های آماده همگی از دیتاست
 * `@/lib/locations` خوانده می‌شوند تا تنها منبع حقیقت مختصات همان‌جا بماند.
 */

import { places, placeToPoint, type LocationPoint, type Place } from "@/lib/locations"
import type { ConditionId, SellerTypeId, TimingId, VehicleTypeId } from "@/pricing/types"

/* ────────── نوع‌ها ────────── */

/** یک میان‌بر انتخاب سریع مکان (چیپ زیر فیلد مبدأ/مقصد) */
export type QuickPick = { id: string; label: string; point: LocationPoint }

/* ────────── جدول گزینه‌های فرم ────────── */

export const VEHICLE_OPTIONS: Array<{ id: VehicleTypeId; label: string; hint: string }> = [
  { id: "sedan", label: "سواری", hint: "پراید، پژو، سمند، تیبا و مشابه" },
  { id: "suv", label: "شاسی‌بلند", hint: "توسان، اسپورتیج، لندکروزر و مشابه" },
  { id: "pickup", label: "وانت", hint: "نیسان، آریسان، پیکاپ‌ها" },
  { id: "van", label: "ون / مینی‌بوس", hint: "ون مسافربری و خودروهای بلند" },
  { id: "lux", label: "لوکس", hint: "بنز، بی‌ام‌و، لکسوس و مشابه" },
  { id: "sport", label: "اسپرت", hint: "ارتفاع کم — نیازمند کفی و رمپ مخصوص" },
  { id: "classic", label: "کلاسیک", hint: "خودروی قدیمی و کلکسیونی با مهار ویژه" },
  { id: "electric", label: "برقی / هیبرید", hint: "بدون یدک‌کشی چرخ‌روی زمین" },
]

export const CONDITION_OPTIONS: Array<{ id: ConditionId; label: string; hint: string }> = [
  { id: "running", label: "روشن می‌شود", hint: "خودرو حرکت می‌کند و خودش بار می‌شود" },
  { id: "not-running", label: "روشن نمی‌شود", hint: "خاموش یا خراب — بارگیری با وینچ" },
  { id: "accident", label: "تصادفی", hint: "آسیب‌دیده؛ ممکن است مهار ویژه لازم باشد" },
  { id: "low-clearance", label: "ارتفاع کم", hint: "اسپرت یا اسپویلر‌دار — رمپ کم‌شیب" },
]

export const TIMING_OPTIONS: Array<{ id: TimingId; label: string; hint: string }> = [
  { id: "immediate", label: "فوری", hint: "اعزام نزدیک‌ترین امدادگر همین حالا" },
  { id: "scheduled", label: "رزرو زمان", hint: "انتخاب روز و ساعت دلخواه" },
]

export const VALUE_OPTIONS: Array<{ id: string; label: string; hint: string; value: number }> = [
  { id: "v1", label: "تا ۸۰۰ میلیون", hint: "خودروهای اقتصادی و داخلی", value: 800_000_000 },
  { id: "v2", label: "حدود ۱٫۸ میلیارد", hint: "خودروهای میان‌رده", value: 1_800_000_000 },
  { id: "v3", label: "حدود ۳٫۲ میلیارد", hint: "شاسی‌بلند و وارداتی", value: 3_200_000_000 },
  { id: "v4", label: "۵٫۵ میلیارد و بیشتر", hint: "لوکس، اسپرت و کلکسیونی", value: 5_500_000_000 },
]

export const SELLER_OPTIONS: Array<{ id: SellerTypeId; label: string; hint: string }> = [
  { id: "dealer", label: "نمایندگی / نمایشگاه", hint: "هماهنگی تحویل و تشریفات با فروشنده" },
  { id: "private", label: "فروشنده شخصی", hint: "خرید مستقیم از مالک خودرو" },
  { id: "auction", label: "مزایده", hint: "هماهنگی ترخیص و تحویل از محل مزایده" },
]

/* ────────── میان‌برهای مکانی ────────── */

/** شناسه‌های مبدأهای پرتکرار تهران */
const ORIGIN_PICK_IDS = [
  "vanak",
  "saadat-abad",
  "tehranpars",
  "sadeghiyeh",
  "tajrish",
  "azadi",
  "chitgar",
  "shahre-rey",
] as const

/** مقصدهای بین‌شهری و جاده‌ای (city-* از geoCities ساخته می‌شود) */
const INTERCITY_DESTINATION_IDS = [
  "city-karaj",
  "city-qom",
  "city-isfahan",
  "city-rasht",
  "city-sari",
  "chalus-road",
  "city-mashhad",
  "city-shiraz",
] as const

/** مقصدهای پرتکرار داخل تهران و اطراف */
const LOCAL_DESTINATION_IDS = [
  "tehranpars",
  "saadat-abad",
  "vanak",
  "azadi",
  "chitgar",
  "city-karaj",
  "ika-airport",
  "city-qom",
] as const

/** نمایه شناسه → مکان؛ یک‌بار ساخته می‌شود */
let placeIndex: Map<string, Place> | null = null
function getPlaceIndex(): Map<string, Place> {
  if (!placeIndex) placeIndex = new Map(places.map((p) => [p.id, p]))
  return placeIndex
}

/**
 * تبدیل فهرست شناسه‌ها به میان‌بر مکانی از روی دیتاست `places`.
 * شناسه ناموجود بی‌صدا نادیده گرفته می‌شود تا رابط کاربری هرگز خراب نشود.
 */
export function pickPlacesById(ids: string[]): QuickPick[] {
  const index = getPlaceIndex()
  const picks: QuickPick[] = []
  for (const id of ids) {
    const place = index.get(id)
    if (!place) continue
    picks.push({ id: place.id, label: place.name, point: placeToPoint(place) })
  }
  return picks
}

/** میان‌برهای مبدأ — محله‌های پرتکرار تهران */
export function getOriginQuickPicks(): QuickPick[] {
  return pickPlacesById([...ORIGIN_PICK_IDS])
}

/** میان‌برهای مقصد — در حالت بین‌شهری شهرها و جاده‌ها، وگرنه تهران و اطراف */
export function getDestinationQuickPicks(intercityMode: boolean): QuickPick[] {
  return pickPlacesById(
    intercityMode ? [...INTERCITY_DESTINATION_IDS] : [...LOCAL_DESTINATION_IDS],
  )
}
