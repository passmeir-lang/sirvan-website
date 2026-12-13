/**
 * lib/build-pricing.ts — قیمت زمان ساخت
 * فقط در سرور و هنگام next build؛ هرگز در کامپوننت کلاینت import نشود (node:fs).
 * ═══════════════════════════════════════════════════════════
 * HTML ایستای صفحات (عنوان متا، بلوک قیمت مسیر، جدول تعرفه) باید همان عددی را نشان
 * دهد که بازدیدکننده پس از بارگذاری از پنل زنده میبیند.
 *
 * زنجیره:
 *   ۱) .pricing-snapshot.json که scripts/fetch-live-pricing.mjs پیش از next build از
 *      /api/pricing میگیرد، پس از guardPricingConfig (شامل migrateConfig) و toPublicConfig
 *   ۲) اگر فایل نبود، کهنه بود (بیش از ۲۴ ساعت)، KV خالی بود یا اعتبارسنجی رد شد
 *      → pricing/defaults.ts
 */

import { existsSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { createDefaultConfig } from "@/pricing/defaults"
import { toPublicConfig } from "@/pricing/public-config"
import { guardPricingConfig } from "@/pricing/schema-guard"
import type { PricingConfig } from "@/pricing/types"

export const PRICING_SNAPSHOT_FILE = ".pricing-snapshot.json"
const MAX_AGE_MS = 24 * 60 * 60 * 1000

export type BuildPricing = {
  config: PricingConfig
  source: "live" | "defaults"
  revision: number
  updatedAt: string
  reason: string | null
}

let cached: BuildPricing | null = null

function fromDefaults(reason: string): BuildPricing {
  const config = createDefaultConfig()
  return { config, source: "defaults", revision: 0, updatedAt: config.updatedAt, reason }
}

function load(): BuildPricing {
  const file = path.join(process.cwd(), PRICING_SNAPSHOT_FILE)
  try {
    if (!existsSync(file)) return fromDefaults("snapshot file not found")
    if (Date.now() - statSync(file).mtimeMs > MAX_AGE_MS) {
      return fromDefaults("snapshot older than 24h")
    }
    const body: unknown = JSON.parse(readFileSync(file, "utf8"))
    if (!body || typeof body !== "object") return fromDefaults("snapshot is not an object")
    const envelope = body as {
      ok?: unknown
      source?: unknown
      revision?: unknown
      updatedAt?: unknown
      config?: unknown
    }
    if (envelope.ok !== true) return fromDefaults("snapshot ok !== true")
    if (envelope.source !== "kv") {
      return fromDefaults(`API served "${String(envelope.source)}" instead of KV`)
    }
    const guarded = guardPricingConfig(envelope.config)
    if (!guarded.ok) {
      return fromDefaults(`validation failed: ${guarded.errors.slice(0, 3).join(" | ")}`)
    }
    return {
      config: toPublicConfig(guarded.config),
      source: "live",
      revision: typeof envelope.revision === "number" ? envelope.revision : 0,
      updatedAt:
        typeof envelope.updatedAt === "string" ? envelope.updatedAt : guarded.config.updatedAt,
      reason: null,
    }
  } catch (error) {
    return fromDefaults(
      `snapshot unreadable: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
}

/** یک بار در هر فرایند ساخت خوانده و نگه داشته میشود */
export function getBuildPricing(): BuildPricing {
  if (!cached) {
    cached = load()
    console.log(
      cached.source === "live"
        ? `[pricing] static HTML uses live prices (revision ${cached.revision}, ${cached.updatedAt})`
        : `[pricing] static HTML uses pricing/defaults.ts (${cached.reason})`,
    )
  }
  return cached
}
