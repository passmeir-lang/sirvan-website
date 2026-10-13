/** Protected, explicit manual retry. It never creates another lead or form count. */
import type { PagesContext } from "../../../server/env"
import { requireAdmin } from "../../../server/guard-request"
import { guarded, jsonError, jsonResponse, methodNotAllowed, readJsonBody } from "../../../server/http"
import { leadKey } from "../../../server/leads"
import type { LeadRecord } from "../../../server/leads"
import { notifyLead, readNotificationReport } from "../../../server/lead-notifications"
export const onRequest = (context: PagesContext): Promise<Response> => guarded(async () => {
  if (context.request.method !== "POST") return methodNotAllowed(["POST"])
  const guard = await requireAdmin(context.request, context.env)
  if (!guard.ok) return guard.response
  if (context.request.headers.get("origin") !== new URL(context.request.url).origin) return jsonError("unauthorized")
  if (!context.env.PRICING_KV) return jsonError("kv_unavailable")
  const body = await readJsonBody<{ id?: unknown; createdAt?: unknown }>(context.request, 512)
  if (!body.ok) return body.response
  if (!body.value || typeof body.value.id !== "string" || !/^[a-f0-9]{12}$/.test(body.value.id) || typeof body.value.createdAt !== "string" || !Number.isFinite(Date.parse(body.value.createdAt))) return jsonError("validation_failed", "شناسه درخواست معتبر نیست.")
  const raw = await context.env.PRICING_KV.get(leadKey(Date.parse(body.value.createdAt), body.value.id))
  if (!raw) return jsonError("not_found")
  const lead = JSON.parse(raw) as LeadRecord
  if (lead.id !== body.value.id || lead.createdAt !== body.value.createdAt) return jsonError("not_found")
  const previous = await readNotificationReport(context.env, lead.id)
  if (previous && Date.now() - Date.parse(previous.attemptedAt) < 30_000) return jsonError("conflict", "برای تلاش دوباره حداقل ۳۰ ثانیه صبر کنید.")
  const notification = await notifyLead(context.env, lead)
  return jsonResponse({ ok: true, notification })
})
