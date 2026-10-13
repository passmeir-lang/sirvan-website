/**
 * POST /api/lead — ثبت درخواست تماس مشتری
 * ═════════════════════════════════════
 * مسأله‌ای که حل می‌کند: تا پیش از این، تنها راه تبدیل سایت تماس تلفنی بود.
 * کاربری که نیمه‌شب تردید دارد، یا شارژ ندارد، یا در محیط ساکت نمی‌تواند حرف بزند،
 * بی‌صدا می‌رفت. اکنون شماره‌اش را می‌گذارد و مالک در تلگرام بلافاصله خبردار می‌شود.
 *
 * امنیت: این تنها نقطه‌ی عمومی نوشتنی است، پس:
 *   • سقف حجم بدنه ۴ کیلوبایت
 *   • فقط فیلدهای شناخته‌شده و کوتاه‌شده ذخیره می‌شوند
 *   • هر شماره در هر ۲ دقیقه فقط یک بار (جلوگیری از ارسال تکراری و سیلاب ربات)
 *   • هیچ داده‌ی مدیریتی و هیچ پیکربندی قیمتی از این مسیر خوانده یا نوشته نمی‌شود
 */

import type { PagesContext } from "../../server/env"
import {
  LEAD_TTL_SECONDS,
  MAX_LEAD_BYTES,
  bumpStat,
  leadKey,
  newLeadId,
  notifyLead,
  statKey,
  todayKey,
  validateLead,
} from "../../server/leads"
import type { LeadCreateResponse, LeadRecord } from "../../server/leads"
import {
  guarded,
  jsonError,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from "../../server/http"

/** پنجره‌ی جلوگیری از ارسال تکراری همان شماره */
const DEDUPE_TTL_SECONDS = 120

export const onRequest = (context: PagesContext): Promise<Response> =>
  guarded(async () => {
    if (context.request.method.toUpperCase() !== "POST") return methodNotAllowed(["POST"])

    const kv = context.env.PRICING_KV
    if (!kv) return jsonError("kv_unavailable")

    const body = await readJsonBody<unknown>(context.request, MAX_LEAD_BYTES)
    if (!body.ok) return body.response

    const parsed = validateLead(body.value)
    if (!parsed.ok) return jsonError("validation_failed", parsed.issues[0], parsed.issues)
    // ربات: پاسخ موفق ساختگی، بدون ذخیره و بدون اعلان
    if (parsed.spam) return jsonResponse({ ok: true, id: "0" } satisfies LeadCreateResponse)

    // جلوگیری از دوباره‌فرستادن — پاسخ موفق می‌دهیم تا کاربر سرگردان نشود
    const dedupeKey = "leaddup:" + parsed.value.phone
    const already = await kv.get(dedupeKey)
    if (already)
      return jsonResponse({ ok: true, id: already } satisfies LeadCreateResponse)

    const now = new Date()
    const id = newLeadId()
    const lead: LeadRecord = {
      ...parsed.value,
      id,
      createdAt: now.toISOString(),
      country: context.request.headers.get("cf-ipcountry") ?? undefined,
    }

    await kv.put(leadKey(now.getTime(), id), JSON.stringify(lead), {
      expirationTtl: LEAD_TTL_SECONDS,
    })
    await kv.put(dedupeKey, id, { expirationTtl: DEDUPE_TTL_SECONDS })

    // شمارشگر کانال — همین عدد مشخص می‌کند بودجه‌ی هفته‌ی بعد کجا برود
    const source = lead.source ?? "direct"
    try {
      await bumpStat(kv, statKey(todayKey(now), "lead", source))
    } catch {
      // The customer request is already saved; a failed counter must not report form failure.
    }

    // اعلان ایمیل/تلگرام پاسخ را معطل نمی‌کند؛ ثبت فرم از نتیجه اعلان مستقل است
    context.waitUntil(notifyLead(context.env, lead))

    return jsonResponse({ ok: true, id } satisfies LeadCreateResponse)
  })
