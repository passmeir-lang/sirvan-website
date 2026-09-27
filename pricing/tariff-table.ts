/**
 * pricing/tariff-table.ts — موتور تعرفه شهری (فاز ۱۱)
 * ════════════════════════════════════════════════════════════
 * تنها مسئولیت: پاسخ به این سؤال —
 *   «برای این مبدأ و مقصد، جدول تعرفه دستی چه مبلغی می‌دهد؟»
 *
 * قاعده کسب‌وکار:
 *   اگر مبدأ = تهران  و  مقصد در جدول تعرفه باشد و فعال باشد
 *   ← قیمت از جدول خوانده می‌شود (در ضرایب شهر ضرب می‌شود)
 *   وگرنه ← محاسبه کیلومتری انجام می‌شود.
 */

import { findCity, isTehran } from "./cities"
import type { CityTariff, Money, Multiplier } from "./types"

export type TariffLookup = {
  /** آیا جدول تعرفه پاسخ داد؟ */
  matched: boolean
  /** ردیف پیداشده */
  city?: CityTariff
  /** قیمت پایه جدول پیش از ضرایب شهر */
  rawBasePrice: Money
  /** حاصل‌ضرب ضرایب شهر (پیش‌فرض × دوردست × کوهستانی × جزیره) */
  cityCoefficient: Multiplier
  /** قیمت نهایی جدول پس از ضرایب شهر */
  basePrice: Money
  /** توضیح فارسی دلیل تطابق یا عدم تطابق */
  reason: string
  /** اجزای ضرایب برای نمایش در پنل */
  coefficientParts: Array<{ label: string; value: Multiplier }>
}

const NO_MATCH = (reason: string): TariffLookup => ({
  matched: false,
  rawBasePrice: 0,
  cityCoefficient: 1,
  basePrice: 0,
  reason,
  coefficientParts: [],
})

/**
 * جست‌وجوی تعرفه دستی برای یک مسیر.
 *
 * @param cities        جدول کامل شهرها از پیکربندی
 * @param originCity    نام شهر مبدأ
 * @param destination   نام شهر مقصد
 * @param requireTehran اگر true باشد، فقط وقتی مبدأ تهران است جدول معتبر است
 */
export function lookupCityTariff(
  cities: CityTariff[],
  originCity: string | null | undefined,
  destination: string | null | undefined,
  requireTehran = true,
): TariffLookup {
  if (!destination)
    return NO_MATCH("مقصد مشخص نشده است، پس جدول تعرفه قابل استفاده نیست.")

  if (requireTehran && !isTehran(originCity)) {
    return NO_MATCH(
      `جدول تعرفه فقط برای مسیرهایی که از تهران شروع می‌شوند تنظیم شده است` +
        `؛ مبدأ فعلی «${originCity ?? "نامشخص"}» است.`,
    )
  }

  const city = findCity(cities, destination)
  if (!city) {
    return NO_MATCH(`شهر «${destination}» در جدول تعرفه ثبت نشده است.`)
  }
  if (!city.enabled) {
    return NO_MATCH(`شهر «${city.city}» در جدول تعرفه غیرفعال شده است.`)
  }
  if (city.basePrice <= 0) {
    return NO_MATCH(`برای شهر «${city.city}» قیمت پایه‌ای ثبت نشده است.`)
  }

  const parts: Array<{ label: string; value: Multiplier }> = []
  const push = (label: string, v: Multiplier | undefined) => {
    if (v != null && v !== 1 && v > 0) parts.push({ label, value: v })
  }
  push("ضریب پیش‌فرض شهر", city.coefficient)
  push("ضریب منطقه دوردست", city.remoteCoefficient)
  push("ضریب مسیر کوهستانی", city.mountainCoefficient)
  push("ضریب جزیره", city.islandCoefficient)

  const cityCoefficient = parts.reduce((acc, p) => acc * p.value, 1)
  const basePrice = Math.round(city.basePrice * cityCoefficient)

  return {
    matched: true,
    city,
    rawBasePrice: city.basePrice,
    cityCoefficient,
    basePrice,
    reason:
      parts.length === 0
        ? `قیمت مستقیماً از جدول تعرفه دستی برای «${city.city}» خوانده شد.`
        : `قیمت جدول تعرفه برای «${city.city}» در ${parts.map((p) => p.label).join(" و ")} ضرب شد.`,
    coefficientParts: parts,
  }
}

/**
 * مقایسه تعرفه جدول با محاسبه کیلومتری.
 * اگر اختلاف از حد مجاز بیشتر باشد، متن هشدار برمی‌گرداند.
 */
export function compareTariffWithDistance(
  tariffTotal: Money,
  distanceTotal: Money,
  warnPercent: number,
): { differPercent: number; warning: string | null } {
  if (tariffTotal <= 0 || distanceTotal <= 0) return { differPercent: 0, warning: null }

  const differPercent = Math.round(
    (Math.abs(tariffTotal - distanceTotal) / distanceTotal) * 100,
  )
  if (differPercent <= warnPercent) return { differPercent, warning: null }

  const cheaper = tariffTotal < distanceTotal
  return {
    differPercent,
    warning:
      `اختلاف ${differPercent}٪ بین جدول تعرفه و محاسبه کیلومتری وجود دارد. ` +
      `جدول تعرفه ${cheaper ? "ارزان‌تر" : "گران‌تر"} است. ` +
      `اگر این اختلاف منطقی نیست، قیمت این شهر را در بخش «شهرها» بررسی کنید.`,
  }
}
