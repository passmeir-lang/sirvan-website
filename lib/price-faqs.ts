/**
 * lib/price-faqs.ts — سوال «قیمت چقدر است؟» از روی تعرفهٔ زمان ساخت
 * ═══════════════════════════════════════════════════════════
 * هیچ عددی اینجا نوشته نشده؛ همه از PricingConfig (snapshot زندهٔ پنل یا defaults) میآید.
 * این FAQ در HTML ایستا و اسکیمای FAQPage مینشیند؛ پس از تغییر قیمت در پنل، مثل
 * عنوان متای صفحات مسیر، باید دوباره build شود.
 */

import {
  computePrices,
  computeRoutePrice,
  formatRange,
  routePriceText,
} from "@/components/pricing/price-model"
import { faNum, surchargePercent, toman } from "@/lib/format-toman"
import type { PricingConfig } from "@/pricing/types"

export type Faq = { q: string; a: string }

/** اگر صفحه از قبل سوال قیمت دارد، سوال تکراری اضافه نمیشود */
export function mergePriceFaq(priceFaq: Faq | null, faqs: Faq[]): Faq[] {
  if (!priceFaq || faqs.some((f) => /هزینه|قیمت/.test(f.q))) return faqs
  return [priceFaq, ...faqs]
}

/** FAQ قیمت صفحات /routes/[slug] — همان منطق بلوک RoutePrice */
export function routePriceFaq(
  config: PricingConfig,
  route: { title: string; destination: string; priceIncludes?: string },
  tariffCities?: string[],
  note?: string,
): Faq | null {
  const price = computeRoutePrice(config, tariffCities)
  if (!price) return null
  const parts: string[] = []
  if (price.kind === "tariff") {
    parts.push(
      `طبق جدول تعرفه، مبلغ کل مسیر تهران به ${route.destination} ${routePriceText(price)}${route.priceIncludes ? `؛ ${route.priceIncludes}` : ""} است و کیلومتر جداگانه حساب نمیشود.`,
    )
  } else {
    parts.push(
      `برای این مسیر جدول تعرفهٔ ثابت نداریم؛ مبلغ با فرمول ورودی ${toman(price.base)} + هر کیلومتر ${toman(price.perKm)} از مسافت واقعی مسیر حساب میشود.`,
    )
  }
  if (price.cityEntryFee > 0) {
    parts.push(
      `اگر خودرو از داخل شهر تهران جمعآوری شود، ورودیهٔ ${toman(price.cityEntryFee)} اضافه میشود.`,
    )
  }
  parts.push("بارنامهٔ رسمی و بیمهٔ حمل جداست و پیش از حرکت اعلام میشود.")
  if (note) parts.push(note)
  parts.push("مبلغ قطعی پیش از اعزام تأیید میشود.")
  return { q: `هزینهٔ ${route.title} چقدر است؟`, a: parts.join(" ") }
}

/* ═════ صفحات /coverage/[slug] ═════ */

/** نیمفاصله و فاصله در نام شهرهای جدول تعرفه یکدست نیست؛ مقایسه بدون آنها */
const norm = (s: string): string => s.replace(/[‌\s]/g, "")

/** منطقههایی که در جدول تعرفه مبلغ مسیر دارند */
const COVERAGE_TARIFF_CITIES: Record<string, string[]> = {
  karaj: ["کرج"],
  "eslamshahr-shahriar": ["اسلامشهر", "شهریار"],
  "pardis-boomehen": ["پردیس", "بومهن"],
}

/** منطقههای داخل شهر تهران — نرخ کفی داخل تهران */
const TEHRAN_AREAS = new Set(["gharb-tehran", "shargh-tehran", "shomal-tehran", "jonub-tehran"])

export function coveragePriceFaq(
  config: PricingConfig,
  city: { slug: string; title: string; parent?: string },
): Faq | null {
  const q = `قیمت کفی خودروبر در ${city.title} چقدر است؟`

  const tariffNames = COVERAGE_TARIFF_CITIES[city.slug]
  if (tariffNames) {
    const parts = tariffNames.flatMap((name) => {
      const t = config.cities.find((c) => c.enabled && norm(c.city) === norm(name))
      if (!t || !(t.basePrice > 0)) return []
      const max = t.priceMax && t.priceMax > t.basePrice ? t.priceMax : null
      return [`${t.city} ${max ? formatRange(t.basePrice, max) : toman(t.basePrice)}`]
    })
    if (parts.length === 0) return null
    return {
      q,
      a: `طبق جدول تعرفه، مبلغ حمل خودرو با کفی بین تهران و این منطقه: ${parts.join("، ")}. شرایط جمعآوری و مبلغ قطعی پیش از اعزام اعلام میشود و برآوردگر آنلاین سایت بازهٔ قیمت مسیر دقیق شما را همان لحظه نشان میدهد.`,
    }
  }

  // صفحات محله‌ای تهران همان نرخ کفی داخل تهران را دارند
  if (!TEHRAN_AREAS.has(city.slug) && !(city.parent && TEHRAN_AREAS.has(city.parent))) return null
  const p = computePrices(config)
  if (!p.kafi) return null
  const g = config.general
  const perKm = p.kafi.perKm ?? g.cityPerKm
  const s: string[] = [
    `کفی خودروبر داخل تهران: ورودی ${toman(p.kafi.basePrice)} + هر کیلومتر ${toman(perKm)}.`,
  ]
  if (g.freeWaitingMinutes > 0 && g.waitingPerMinute > 0) {
    s.push(
      `${faNum(g.freeWaitingMinutes)} دقیقهٔ اول انتظار رایگان است و بعد از آن هر دقیقه ${toman(g.waitingPerMinute)}.`,
    )
  }
  if (g.nightCoefficient > 1) {
    s.push(
      `اعزام از ساعت ${faNum(g.nightFromHour)} تا ${faNum(g.nightToHour)} صبح ${surchargePercent(g.nightCoefficient)} بیشتر است.`,
    )
  }
  if (p.yadakFrom > 0) {
    s.push(`اگر یدککش برای خودروی شما کافی باشد، نرخ یدککش از ${toman(p.yadakFrom)} شروع میشود.`)
  }
  s.push("مبلغ قطعی را پیش از اعزام اعلام میکنیم؛ بدون هزینهٔ پنهان.")
  return { q, a: s.join(" ") }
}
