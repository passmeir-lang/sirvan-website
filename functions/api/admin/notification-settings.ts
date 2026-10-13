/** Private write-only credentials + redacted readback. Test sends only the saved configuration. */
import type { PagesContext } from "../../../server/env"
import { requireAdmin } from "../../../server/guard-request"
import { guarded, jsonError, jsonResponse, methodNotAllowed, readJsonBody } from "../../../server/http"
import { SettingsError, loadNotificationSettings, saveNotificationSettings, settingsView } from "../../../server/notification-settings"
import { notifyLead } from "../../../server/lead-notifications"
import { newLeadId } from "../../../server/leads"
const TEST_KEY = "leadsettings:last-test"
export const onRequest = (context: PagesContext): Promise<Response> => guarded(async () => {
  const method = context.request.method
  if (!["GET", "POST"].includes(method)) return methodNotAllowed(["GET", "POST"])
  const guard = await requireAdmin(context.request, context.env)
  if (!guard.ok) return guard.response
  if (!context.env.PRICING_KV) return jsonError("kv_unavailable")
  if (method === "POST") {
    if (context.request.headers.get("origin") !== new URL(context.request.url).origin || context.request.headers.get("sec-fetch-site") === "cross-site") return jsonError("unauthorized")
    if (!context.request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return jsonError("validation_failed", "تنظیمات باید به شکل JSON ارسال شود.")
  }
  try {
    if (method === "GET") return jsonResponse(await settingsView(context.env))
    const body = await readJsonBody<Record<string, unknown>>(context.request, 16_384)
    if (!body.ok) return body.response
    if (!body.value || typeof body.value !== "object" || Array.isArray(body.value)) return jsonError("validation_failed")
    if (body.value.action === "save") return jsonResponse(await saveNotificationSettings(context.env, body.value.settings))
    if (body.value.action === "test") {
      const settings = await loadNotificationSettings(context.env)
      if (body.value.revision !== settings.revision) return jsonError("conflict", "تست فقط روی تنظیمات ذخیره‌شده انجام می‌شود؛ صفحه را تازه کنید.")
      const last = Number(await context.env.PRICING_KV.get(TEST_KEY) ?? "0")
      if (Date.now() - last < 30_000) return jsonError("conflict", "برای تست دوباره ۳۰ ثانیه صبر کنید.")
      await context.env.PRICING_KV.put(TEST_KEY, String(Date.now()), { expirationTtl: 60 })
      const report = await notifyLead(context.env, { id: newLeadId(), createdAt: new Date().toISOString(), phone: "" }, { test: true })
      return jsonResponse({ ok: true, report })
    }
    return jsonError("validation_failed", "عملیات تنظیمات معتبر نیست.")
  } catch (error) {
    if (error instanceof SettingsError) return jsonError(error.code, error.message)
    throw error
  }
})
