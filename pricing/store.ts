/**
 * pricing/store.ts — ابزارهای سمت مرورگر (مهاجرت به Cloudflare KV)
 * ═════════════════════════════════════════════════════
 * مهم: دیگر هیچ قیمتی در localStorage ذخیره نمی‌شود.
 *
 * چرا حذف شد؟
 *   ۱) قیمت مخصوص یک مرورگر نیست؛ دارایی کسب‌وکار است و باید روی سرور باشد.
 *   ۲) کش مرورگر یعنی خطر نمایش قیمت قدیمی به مشتری پس از تغییر تعرفه.
 *   ۳) مالک باید از هر دستگاهی همان اعداد را ببیند.
 *
 * منبع حقیقت اکنون Cloudflare KV است (از طریق pricing/remote.ts).
 * این فایل فقط مسئول سه کار بی‌ضرر مرورگر است:
 *   • پشتیبان‌گیری / بازیابی فایل JSON و دانلود CSV
 *   • اطلاع‌رسانی تغییر قیمت به بقیه‌ی صفحه (پیش‌نمایش زنده)
 *   • هماهنگی بین تب‌های باز مرورگر
 */

import { migrateConfig } from "./migrate"
import type { PricingConfig } from "./types"

/** مهاجرت پیکربندی در modules/migrate.ts است تا Worker هم بتواند از آن استفاده کند */
export { migrateConfig }

/** کانال هماهنگی بین تب‌های باز مرورگر */
export const PRICING_CHANNEL = "sirvan-pricing"

const hasWindow = () => typeof window !== "undefined"

/* ═════ پشتیبان‌گیری و بازیابی فایل ═════════════════════════ */

export function exportConfigJson(config: PricingConfig): string {
  return JSON.stringify(config, null, 2)
}

export type ImportResult =
  { ok: true; config: PricingConfig } | { ok: false; error: string }

/**
 * خواندن فایل پشتیبان.
 * توجه: این فقط یک بررسی مقدماتی است. تصمیم نهایی با اعتبارسنج سرور است
 * و هیچ فایلی بدون عبور از آن به KV نمی‌رسد.
 */
export function importConfigJson(text: string): ImportResult {
  try {
    const parsed: unknown = JSON.parse(text)
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "فایل معتبر نیست." }
    }
    if (!("general" in parsed) || !("services" in parsed)) {
      return {
        ok: false,
        error:
          "این فایل تنظیمات قیمت‌گذاری نیست. فایلی را انتخاب کنید که از همین پنل پشتیبان گرفته‌اید.",
      }
    }
    return { ok: true, config: migrateConfig(parsed) }
  } catch {
    return { ok: false, error: "فایل JSON خراب است یا کامل خوانده نشد." }
  }
}

/** دانلود یک فایل متنی (JSON یا CSV) در مرورگر */
export function downloadTextFile(
  filename: string,
  content: string,
  mime = "application/json;charset=utf-8",
): void {
  if (!hasWindow()) return
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/* ═════ پیش‌نمایش زنده ════════════════════════════════════ */

type Listener = (config: PricingConfig) => void
const listeners = new Set<Listener>()

/** اشتراک در تغییر قیمت — مخصوص کامپوننت‌های React */
export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * پس از هر ذخیره‌ی موفق صدا زده می‌شود.
 * هم به کامپوننت‌های همین تب خبر می‌دهد، هم به تب‌های دیگر مرورگر.
 */
export function notifyConfigChange(config: PricingConfig): void {
  listeners.forEach((fn) => {
    try {
      fn(config)
    } catch {
      /* یک شنونده‌ی خراب نباید بقیه را متوقف کند */
    }
  })

  if (!hasWindow() || typeof BroadcastChannel === "undefined") return
  try {
    const channel = new BroadcastChannel(PRICING_CHANNEL)
    channel.postMessage({ type: "pricing-updated", at: Date.now() })
    channel.close()
  } catch {
    /* مرورگر قدیمی — فقط همین تب به‌روز می‌شود */
  }
}
