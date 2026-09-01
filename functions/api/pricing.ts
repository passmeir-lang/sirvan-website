/**
 * GET /api/pricing — خواندن عمومی قیمت زنده
 * ═══════════════════════════════════════
 * تنها نقطه‌ای که برای همه باز است. تخمین‌گر، صفحات خدمات و مقایسه‌گر
 * قیمت را از همینجا می‌خوانند.
 *
 * نکته‌ی امنیتی: updatedBy (ایمیل مدیر) عمداً حذف می‌شود.
 */

import { PUBLIC_CACHE_TTL } from "../../pricing/kv-schema"
import type { PublicConfigResponse } from "../../pricing/kv-schema"
import { toPublicConfig } from "../../pricing/public-config"
import type { PagesContext } from "../../server/env"
import { guarded, methodNotAllowed } from "../../server/http"
import { readEnvelope } from "../../server/repository"

export const onRequest = (context: PagesContext): Promise<Response> =>
  guarded(async () => {
    const method = context.request.method.toUpperCase()
    if (method !== "GET" && method !== "HEAD") return methodNotAllowed(["GET", "HEAD"])

    const { envelope, source } = await readEnvelope(context.env, PUBLIC_CACHE_TTL)
    const etag = '"pricing-' + source + "-" + envelope.revision + '"'

    const headers: Record<string, string> = {
      "content-type": "application/json; charset=utf-8",
      etag,
      "cache-control":
        "public, max-age=0, s-maxage=" +
        PUBLIC_CACHE_TTL +
        ", stale-while-revalidate=300",
      "x-content-type-options": "nosniff",
    }

    // مرورگر همین نسخه را دارد — بدنه نمی‌فرستیم
    if (context.request.headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304, headers })
    }

    if (method === "HEAD") return new Response(null, { status: 200, headers })

    const body: PublicConfigResponse = {
      ok: true,
      source,
      revision: envelope.revision,
      updatedAt: envelope.updatedAt,
      /*
       * پیکربندی سبک‌شده — بازدیدکننده کل جدول مدیریت را نمی‌گیرد.
       * جزئیات چه می‌ماند و چه حذف می‌شود در pricing/public-config.ts.
       */
      config: toPublicConfig(envelope.config),
    }

    return new Response(JSON.stringify(body), { status: 200, headers })
  })
