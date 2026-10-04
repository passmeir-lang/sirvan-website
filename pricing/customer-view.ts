/**
 * pricing/customer-view.ts — لایه نمایش مشتری
 * ═══════════════════════════════════════════════════════════
 * تنها مسئولیت: تصمیم اینکه یک متن یا یک ردیف فاکتور «حرف مشتری»
 * است یا «حرف مدیر».
 *
 * چرا یک فایل جدا و نه پاک کردن متن‌ها از موتور قیمت؟
 *   • پنل مدیریت، اسکریپت‌های آزمون و گزارش سلامت باید همان متن‌های
 *     فنی و همه لایه‌ها را ببینند؛ آن‌ها ابزار ردیابی قیمت‌اند.
 *   • صفحه عمومی نباید ادبیات داخلی (گروه تعرفه، نرخ‌نامه، گرد کردن،
 *     تعدیل کلی، مضرب، ضریب و …) را نشان بدهد.
 * پس موتور هیچ‌چیز را حذف نمی‌کند و این فایل فقط «فیلتر نمایش» است.
 *
 * قاعده جدی: پنهان کردن یک ردیف هرگز نباید جمع فاکتور را خراب کند.
 * مبلغ ردیف‌های پنهان‌شده در آخرین ردیف قابل نمایش تجمیع می‌شود، پس
 * جمع ریز فاکتور همیشه دقیقاً برابر مبلغ نهایی موتور می‌ماند.
 */

import type { PriceLayer } from "./types"

/* ═══════════════════════════════════════════════════════════
   ۱) واژه‌های داخلی
   ═══════════════════════════════════════════════════════════
   هر متنی که یکی از این‌ها را داشته باشد، برای مشتری معنا ندارد
   یا او را وارد جزئیاتی می‌کند که قرار بود نبیند.
   ═══════════════════════════════════════════════════════════ */

export const INTERNAL_PHRASES: string[] = [
  "گروه تعرفه",
  "نرخ‌نامه",
  "نرخ نامه",
  "گرد کردن",
  "گرد شد",
  "مضرب",
  "تعدیل کلی",
  "تعدیل دستی",
  "موتور قیمت",
  "پیکربندی",
  "کاتالوگ",
  "اپراتور",
  "انجمن امداد",
  "مبنای این تصمیم",
  "لازم نیست چیزی درباره",
  "پنل مدیریت",
  "جدول تعرفه",
  "منبع:",
  "صفحه ۱",
  "صفحه ۲",
  "config",
  "KV",
]

export const INTERNAL_PATTERNS: RegExp[] = [
  /گروه\s*(اول|دوم|سوم|چهارم|پنجم)/,
  /گروه\s*[۰-۹0-9]+/,
  /تعرفه\s*گروه/,
  /ضریب/,
  /لایه\s*(قیمت|فاکتور)?/,
]

/** آیا این متن، متن داخلی است و نباید به مشتری نشان داده شود؟ */
export function isInternalText(text: string | null | undefined): boolean {
  if (!text) return false
  const t = text.trim()
  if (t.length === 0) return false
  if (INTERNAL_PHRASES.some((p) => t.includes(p))) return true
  return INTERNAL_PATTERNS.some((re) => re.test(t))
}

/**
 * متن آماده نمایش به مشتری.
 * اگر متن داخلی باشد رشته خالی برمی‌گردد تا کامپوننت آن را نگذارد.
 */
export function customerText(text: string | null | undefined): string {
  if (!text) return ""
  return isInternalText(text) ? "" : text.trim()
}

/* ═══════════════════════════════════════════════════════════
   ۲) ردیف‌های فاکتور
   ═══════════════════════════════════════════════════════════ */

/** ردیف‌هایی که ماهیتاً داخلی‌اند — حتی اگر برچسبشان عوض شود */
export const INTERNAL_LAYER_IDS: string[] = [
  "rounding",
  "manual",
  "global-adjust",
  "yadak-global-adjust",
  "yadak-condition-state",
]

/**
 * برچسب مشتری‌پسند برای ردیف‌هایی که برچسب موتور، فنی نوشته شده است.
 * کلید = شناسه ردیف؛ پس تغییر برچسب موتور این نگاشت را نمی‌شکند.
 */
export const CUSTOMER_LAYER_LABELS: Record<string, string> = {
  "min-charge": "حداقل مبلغ این سرویس",
  "max-price": "سقف مبلغ این سرویس",
  "yadak-min": "حداقل مبلغ این سرویس",
  "yadak-max": "سقف مبلغ این سرویس",
  "city-entry": "هزینه ورود به شهر",
  loading: "هزینه بارگیری",
  insurance: "بیمه‌نامه حمل",
  waybill: "بارنامه",
  "document-fees": "بارنامه و بیمه‌نامه",
  "tehran-cap": "سقف برآورد داخل تهران",
}

export function isInternalLayer(layer: PriceLayer): boolean {
  if (INTERNAL_LAYER_IDS.includes(layer.id)) return true
  if (layer.amount === 0) return true
  return isInternalText(CUSTOMER_LAYER_LABELS[layer.id] ?? layer.label)
}

/** برچسبی که مشتری می‌بیند */
export function customerLayerLabel(layer: PriceLayer): string {
  return CUSTOMER_LAYER_LABELS[layer.id] ?? layer.label
}

/**
 * ریز فاکتور مخصوص مشتری.
 *
 * ۱) ردیف‌های داخلی و صفر حذف می‌شوند.
 * ۲) مبلغ ردیف‌های حذف‌شده در آخرین ردیف باقی‌مانده تجمیع می‌شود، پس
 *    جمع ردیف‌های نمایشی = مبلغ نهایی موتور. (اگر این کار را نمی‌کردیم،
 *    مشتری ردیف‌ها را جمع می‌زد و به عدد نهایی نمی‌رسید.)
 * ۳) جمع تجمعی هر ردیف بازمحاسبه می‌شود.
 */
export function customerLayers(layers: PriceLayer[]): PriceLayer[] {
  const visible: PriceLayer[] = []
  let hidden = 0

  for (const layer of layers) {
    if (isInternalLayer(layer)) {
      hidden += layer.amount
      continue
    }
    visible.push({ ...layer, label: customerLayerLabel(layer) })
  }

  if (hidden !== 0 && visible.length > 0) {
    const last = visible.length - 1
    visible[last] = { ...visible[last], amount: visible[last].amount + hidden }
  } else if (hidden !== 0 && layers.length > 0) {
    // همه ردیف‌ها داخلی بودند (مثلاً یدک‌کش بدون مسافت): یک ردیف عمومی تا جمع صفر نشود
    visible.push({
      ...layers[0],
      id: "service-total",
      label: "هزینه سرویس",
      amount: hidden,
    })
  }

  let running = 0
  return visible.map((layer) => {
    running += layer.amount
    return { ...layer, runningTotal: Math.round(running) }
  })
}

/** جمع ردیف‌های نمایشی — برای آزمون درستی تجمیع */
export function customerLayersTotal(layers: PriceLayer[]): number {
  return customerLayers(layers).reduce((sum, layer) => sum + layer.amount, 0)
}
