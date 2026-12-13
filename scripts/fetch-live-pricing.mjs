/**
 * scripts/fetch-live-pricing.mjs — قیمت زنده پیش از next build
 * ═══════════════════════════════════════════
 * پاسخ /api/pricing را در .pricing-snapshot.json مینویسد تا lib/build-pricing.ts
 * HTML ایستا را با همان قیمتهای پنل بسازد. هرگز build را متوقف نمیکند: اگر API در
 * دسترس نبود، کند بود یا پاسخ نامعتبر داد، فایل حذف میشود و ساخت با
 * pricing/defaults.ts ادامه مییابد.
 *
 * متغیرها: PRICING_API_URL (پیشفرض: سایت اصلی)، PRICING_FETCH_TIMEOUT_MS (۱۰ ثانیه)،
 * PRICING_SNAPSHOT=off برای ساخت آفلاین با پیشفرضها.
 */

import { renameSync, rmSync, writeFileSync } from "node:fs"

const OUT = ".pricing-snapshot.json"
const TMP = `${OUT}.tmp`
const API_URL = process.env.PRICING_API_URL || "https://sirvankhodrobar.ir/api/pricing"
const TIMEOUT_MS = Number(process.env.PRICING_FETCH_TIMEOUT_MS) || 10_000

// فایل قبلی هرگز نباید جای قیمت امروز را بگیرد
rmSync(OUT, { force: true })
rmSync(TMP, { force: true })

function looksValid(body) {
  const c = body && body.config
  return Boolean(
    body &&
      body.ok === true &&
      c &&
      typeof c === "object" &&
      c.general &&
      typeof c.general === "object" &&
      Array.isArray(c.services) &&
      c.services.length > 0 &&
      Array.isArray(c.cities) &&
      c.cities.length > 0 &&
      c.yadakKesh &&
      typeof c.yadakKesh === "object",
  )
}

if (process.env.PRICING_SNAPSHOT === "off") {
  console.log("[pricing] PRICING_SNAPSHOT=off, building with pricing/defaults.ts")
} else {
  try {
    const res = await fetch(API_URL, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const body = await res.json()
    if (!looksValid(body)) throw new Error("unexpected response shape")
    writeFileSync(TMP, JSON.stringify(body), "utf8")
    renameSync(TMP, OUT)
    console.log(
      `[pricing] live snapshot saved (source ${body.source}, revision ${body.revision}, updated ${body.updatedAt})`,
    )
  } catch (error) {
    rmSync(TMP, { force: true })
    console.warn(
      `[pricing] live pricing unavailable (${error instanceof Error ? error.message : String(error)}), building with pricing/defaults.ts`,
    )
  }
}
