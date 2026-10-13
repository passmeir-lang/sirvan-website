/**
 * GET /api/admin/leads — دفتر درخواست‌های تماس و آمار کانال‌ها
 * ════════════════════════════════════════════════════
 * دو نما دارد:
 *   ?view=leads (پیش‌فرض) → تازه‌ترین درخواست‌های تماس
 *   ?view=stats&days=14  → شمارش رویدادها به تفکیک روز و منبع
 *
 * محافطت: همان لایه‌ی Cloudflare Access که برای قیمت‌ها استفاده می‌شود
 * (requireAdmin) — شماره‌ی مشتری داده‌ی حساس است و نباید عمومی خوانده شود.
 */

import type { PagesContext } from "../../../server/env"
import { requireAdmin } from "../../../server/guard-request"
import { guarded, jsonError, jsonResponse, methodNotAllowed } from "../../../server/http"
import { LEAD_PREFIX } from "../../../server/leads"
import type { LeadListResponse, LeadRecord } from "../../../server/leads"

import { readNotificationReport } from "../../../server/lead-notifications"
import { readContactStats } from "../../../server/contact-stats"

const MAX_LEADS = 100
const MAX_DAYS = 60

export const onRequest = (context: PagesContext): Promise<Response> =>
  guarded(async () => {
    if (context.request.method.toUpperCase() !== "GET") return methodNotAllowed(["GET"])

    const guard = await requireAdmin(context.request, context.env)
    if (!guard.ok) return guard.response

    const kv = context.env.PRICING_KV
    if (!kv) return jsonError("kv_unavailable")

    const url = new URL(context.request.url)
    const view = url.searchParams.get("view") ?? "leads"

    /* ═════ آمار کانال‌ها ════════════════════════════ */
    if (view === "stats") {
      const requested = Number(url.searchParams.get("days") ?? "14")
      const days = Math.floor(
        Math.min(Math.max(Number.isFinite(requested) ? requested : 14, 1), MAX_DAYS),
      )
      return jsonResponse(await readContactStats(kv, days))
    }

    /* ═════ درخواست‌های تماس ════════════════════════ */
    const requestedLimit = Number(url.searchParams.get("limit") ?? "50")
    const limit = Math.floor(
      Math.min(
        Math.max(Number.isFinite(requestedLimit) ? requestedLimit : 50, 1),
        MAX_LEADS,
      ),
    )
    const cursor = url.searchParams.get("cursor") ?? undefined

    const listed = await kv.list({ prefix: LEAD_PREFIX, limit, cursor })
    const leads: LeadRecord[] = []

    for (const key of listed.keys) {
      const raw = await kv.get(key.name)
      if (!raw) continue
      try {
        const lead = JSON.parse(raw) as LeadRecord
        lead.notification = await readNotificationReport(context.env, lead.id)
        leads.push(lead)
      } catch {
        /* رکورد خراب را نادیده می‌گیریم تا کل فهرست از کار نیفتد */
      }
    }

    const body: LeadListResponse = {
      ok: true,
      leads,
      ...(listed.list_complete ? {} : { cursor: listed.cursor }),
    }
    return jsonResponse(body)
  })
