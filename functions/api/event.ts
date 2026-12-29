/**
 * POST /api/event — شمارشگر رویدادهای تبدیل (درون‌دامنه)
 * ═════════════════════════════════════════════════
 * جایگزین گوگل آنالیتیکس برای کسب‌وکار ایرانی: فقط شمارش رویداد
 * به تفکیک روز و منبع. هیچ شناسه‌ی کاربری، IP یا کوکی ذخیره نمی‌شود،
 * پس نه تحریم‌پذیر است و نه مشکل حریم خصوصی دارد.
 *
 * پاسخ همیشه ۲۰۴ است — حتی وقتی KV وصل نیست. شمارشگر نباید هرگز
 * تجربه‌ی کاربر یا کلیک تماس را خراب کند.
 */

import type { PagesContext } from "../../server/env"
import { MAX_EVENT_BYTES, bumpStat, statKey, todayKey } from "../../server/leads"
import { guarded, methodNotAllowed, readJsonBody } from "../../server/http"

/** رویدادهای مجاز — هر چیز دیگری به other تبدیل می‌شود */
const ALLOWED = new Set([
  "pageview",
  "call",
  "whatsapp",
  "instagram",
  "estimate-start",
  "estimate-done",
  "quote-request",
  // کلیک دکمه ارسال فرم — پیش از نتیجه؛ شمارش جداگانه از «lead» (که فقط هنگام ثبت واقعی
  // در سرور افزایش مییابد) تا نرخ تلاش به ثبت موفق قابل مقایسه باشد (Phase 6 CRO).
  "lead-submit",
])

const SAFE = /^[a-zA-Z0-9_\-.\u0600-\u06FF]{1,40}$/

function clean(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback
  const trimmed = value.trim()
  return SAFE.test(trimmed) ? trimmed : fallback
}

const NO_CONTENT: Record<string, string> = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
}

export const onRequest = (context: PagesContext): Promise<Response> =>
  guarded(async () => {
    if (context.request.method.toUpperCase() !== "POST") return methodNotAllowed(["POST"])

    const origin = context.request.headers.get("origin")
    if (origin && origin !== new URL(context.request.url).origin)
      return new Response(null, { status: 204, headers: NO_CONTENT })

    const kv = context.env.PRICING_KV
    if (!kv) return new Response(null, { status: 204, headers: NO_CONTENT })

    const body = await readJsonBody<Record<string, unknown>>(
      context.request,
      MAX_EVENT_BYTES,
    )
    if (!body.ok) return new Response(null, { status: 204, headers: NO_CONTENT })

    const rawEvent = clean(body.value.event, "other")
    // Only /api/lead can register a saved form. Old cached clients must not double-count it.
    if (rawEvent === "lead") return new Response(null, { status: 204, headers: NO_CONTENT })
    const event = ALLOWED.has(rawEvent) ? rawEvent : "other"
    const source = clean(body.value.source, "direct")
    const campaign = clean(body.value.campaign, "")

    const day = todayKey()
    await bumpStat(kv, statKey(day, event, source))
    if (campaign) {
      // کمپین جداگانه شمرده می‌شود تا بتوان دو بنر روی یک پلتفرم را مقایسه کرد
      await bumpStat(kv, statKey(day, event, source + "|" + campaign))
    }

    return new Response(null, { status: 204, headers: NO_CONTENT })
  })
