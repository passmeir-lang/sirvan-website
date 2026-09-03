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
import { LEAD_PREFIX, STAT_PREFIX } from "../../../server/leads"
import type { LeadListResponse, LeadRecord, StatsResponse } from "../../../server/leads"

const MAX_LEADS = 100
const MAX_DAYS = 60

function dayList(days: number): string[] {
  const out: string[] = []
  const today = Date.now()
  for (let i = 0; i < days; i += 1) {
    out.push(new Date(today - i * 86_400_000).toISOString().slice(0, 10))
  }
  return out
}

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
      const days = Math.min(
        Math.max(Number.isFinite(requested) ? requested : 14, 1),
        MAX_DAYS,
      )
      const wanted = new Set(dayList(days))

      const listed = await kv.list({ prefix: STAT_PREFIX, limit: 1000 })
      const buckets = new Map<
        string,
        Array<{ event: string; source: string; count: number }>
      >()

      for (const key of listed.keys) {
        // stat:<day>:<event>:<source>
        const rest = key.name.slice(STAT_PREFIX.length)
        const firstColon = rest.indexOf(":")
        if (firstColon < 0) continue
        const day = rest.slice(0, firstColon)
        if (!wanted.has(day)) continue

        const tail = rest.slice(firstColon + 1)
        const secondColon = tail.indexOf(":")
        if (secondColon < 0) continue
        const event = tail.slice(0, secondColon)
        const source = tail.slice(secondColon + 1)

        const raw = await kv.get(key.name)
        const count = Number(raw ?? "0")
        if (!Number.isFinite(count) || count <= 0) continue

        const bucket = buckets.get(day) ?? []
        bucket.push({ event, source, count })
        buckets.set(day, bucket)
      }

      const body: StatsResponse = {
        ok: true,
        days: Array.from(buckets.entries())
          .sort((a, b) => (a[0] < b[0] ? 1 : -1))
          .map(([day, events]) => ({
            day,
            events: events.sort((a, b) => b.count - a.count),
          })),
      }
      return jsonResponse(body)
    }

    /* ═════ درخواست‌های تماس ════════════════════════ */
    const requestedLimit = Number(url.searchParams.get("limit") ?? "50")
    const limit = Math.min(
      Math.max(Number.isFinite(requestedLimit) ? requestedLimit : 50, 1),
      MAX_LEADS,
    )
    const cursor = url.searchParams.get("cursor") ?? undefined

    const listed = await kv.list({ prefix: LEAD_PREFIX, limit, cursor })
    const leads: LeadRecord[] = []

    for (const key of listed.keys) {
      const raw = await kv.get(key.name)
      if (!raw) continue
      try {
        leads.push(JSON.parse(raw) as LeadRecord)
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
