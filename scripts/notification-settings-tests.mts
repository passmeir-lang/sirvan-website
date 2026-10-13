import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { onRequest } from "../functions/api/admin/notification-settings"
import { loadNotificationSettings, saveNotificationSettings, settingsView, SETTINGS_KEY, encryptionReady } from "../server/notification-settings"
import { notifyLead, notificationKey } from "../server/lead-notifications"
import type { Env, KVNamespace, PagesContext } from "../server/env"
import type { NotificationSettingsInput } from "../lib/notification-settings-types"
let passed = 0
const check = (actual: unknown, expected: unknown) => { assert.deepEqual(actual, expected); passed++ }
class MockKV implements KVNamespace {
  data = new Map<string, string>()
  async get(key: string) { return this.data.get(key) ?? null }
  async put(key: string, value: string) { this.data.set(key, value) }
  async delete(key: string) { this.data.delete(key) }
  async list(options?: { prefix?: string }) { return { keys: [...this.data.keys()].filter(k => k.startsWith(options?.prefix ?? "")).map(name => ({ name })), list_complete: true } }
}
const KEY = btoa(String.fromCharCode(...Array.from({ length: 32 }, (_, i) => i + 1)))
const TOKEN1 = "123456:" + "A".repeat(35), TOKEN2 = "654321:" + "B".repeat(35)
const MAILKEY = "re_TEST_ONLY_KEY_123456"
const kv = new MockKV(), env: Env = { PRICING_KV: kv, LEAD_SETTINGS_KEY: KEY, ENVIRONMENT: "development", ALLOW_INSECURE_LOCAL_ADMIN: "true" }
const ctx = (request: Request, e = env): PagesContext => ({ request, env: e, params: {}, data: {}, next: async () => new Response(), waitUntil: () => {} })
const request = (body?: unknown, origin = "http://localhost") => new Request("http://localhost/api/admin/notification-settings", { method: body === undefined ? "GET" : "POST", headers: { origin, "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) })
const clone = <T>(value: T): T => structuredClone(value)
let input: NotificationSettingsInput = { revision: "environment", email: { enabled: true, from: "leads@example.test", recipients: ["owner@example.test", "team@example.test", "OWNER@EXAMPLE.TEST"], apiKey: MAILKEY }, telegram: [{ id: "bot-one", label: "پاسخگویی", enabled: true, chatIds: ["1234567", "-1007654321"], token: TOKEN1 }, { id: "bot-two", label: "تیم دوم", enabled: true, chatIds: ["@testchannel"], token: TOKEN2 }] }
const calls: { url: string; body: Record<string, unknown>; headers: Headers }[] = []
const realFetch = globalThis.fetch
let failureRecipient = ""
globalThis.fetch = async (url, init) => {
  const body = JSON.parse(String(init?.body)), href = String(url)
  calls.push({ url: href, body, headers: new Headers(init?.headers) })
  if (body.chat_id === failureRecipient || (body.to as string[] | undefined)?.includes(failureRecipient)) return Response.json({ message: "NEVER ECHO " + TOKEN1 }, { status: 500 })
  return href.includes("resend") ? Response.json({ id: "fixture-id" }) : Response.json({ ok: true, result: { message_id: 42 } })
}
try {
  check(await encryptionReady(env), true); check(await encryptionReady({ LEAD_SETTINGS_KEY: "bad" }), false)
  const base = await settingsView(env); check(base.revision, "environment"); check(base.encryptionReady, true)
  check((await onRequest(ctx(request(), { ...env, ENVIRONMENT: "production", ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com", ACCESS_AUD: "x" }))).status, 401)
  check((await onRequest(ctx(request({ action: "save", settings: input }, "https://attacker.test")))).status, 401)
  check((await onRequest(ctx(new Request("http://localhost/api/admin/notification-settings", { method: "POST", headers: { origin: "http://localhost", "content-type": "text/plain" }, body: "{}" })))).status, 422)
  check((await onRequest(ctx(new Request("http://localhost/api/admin/notification-settings", { method: "DELETE" })))).status, 405)
  check((await onRequest(ctx(request({ action: "save", settings: input }), { ...env, LEAD_SETTINGS_KEY: undefined }))).status, 503)
  check(kv.data.size, 0)
  check((await onRequest(ctx(request({ action: "save", settings: input }), { ...env, PRICING_KV: undefined }))).status, 503)
  const save = await onRequest(ctx(request({ action: "save", settings: input }))); check(save.status, 200)
  const view = await save.json(); check(view.source, "panel"); check(view.email.recipients.length, 2); check(view.telegram.length, 2); check(view.email.apiKeyConfigured, true); check(view.telegram[0].tokenConfigured, true)
  for (const secret of [TOKEN1, TOKEN2, MAILKEY, KEY]) { check(JSON.stringify(view).includes(secret), false); check(kv.data.get(SETTINGS_KEY)!.includes(secret), false) }
  check(kv.data.get(SETTINGS_KEY)!.includes("owner@example.test"), false)
  check((await loadNotificationSettings(env)).telegram[1].token, TOKEN2)
  const savedCipher = kv.data.get(SETTINGS_KEY)!
  const stored = await loadNotificationSettings(env)
  input = { revision: view.revision, email: { enabled: true, from: stored.email.from, recipients: stored.email.recipients }, telegram: stored.telegram.map(({ token, ...bot }) => bot) }
  const preserve = await onRequest(ctx(request({ action: "save", settings: input }))); check(preserve.status, 200)
  const keptView = await preserve.json(); input.revision = keptView.revision
  check((await loadNotificationSettings(env)).email.apiKey, MAILKEY); check((await loadNotificationSettings(env)).telegram[0].token, TOKEN1)
  check(kv.data.get(SETTINGS_KEY) === savedCipher, false) // Random IV for each write.
  check((await onRequest(ctx(request({ action: "save", settings: { ...input, revision: "stale" } })))).status, 409)
  const invalids: NotificationSettingsInput[] = []
  let bad = clone(input); bad.email.recipients = ["bad\r\n@example.test"]; invalids.push(bad)
  bad = clone(input); bad.email.from = "bad"; invalids.push(bad)
  bad = clone(input); bad.email.apiKey = "<script>secret</script>"; invalids.push(bad)
  bad = clone(input); bad.email.clearApiKey = true; invalids.push(bad)
  bad = clone(input); bad.email.recipients = Array.from({ length: 11 }, (_, i) => `a${i}@example.test`); invalids.push(bad)
  bad = clone(input); bad.telegram[0].token = "not-a-bot-token"; invalids.push(bad)
  bad = clone(input); bad.telegram[0].chatIds = ["https://attacker.test"]; invalids.push(bad)
  bad = clone(input); bad.telegram[0].chatIds = ["123\nother"]; invalids.push(bad)
  bad = clone(input); bad.telegram[0].clearToken = true; invalids.push(bad)
  bad = clone(input); bad.telegram[1].id = bad.telegram[0].id; invalids.push(bad)
  bad = clone(input); bad.telegram[1].token = TOKEN1; bad.telegram[1].chatIds = ["1234567"]; invalids.push(bad)
  bad = clone(input); bad.telegram = Array.from({ length: 6 }, (_, i) => ({ ...bad.telegram[0], id: "bot-" + i, enabled: false })); invalids.push(bad)
  bad = clone(input); bad.telegram[0].chatIds = Array.from({ length: 11 }, (_, i) => String(1000 + i)); invalids.push(bad)
  bad = clone(input); bad.telegram = Array.from({ length: 3 }, (_, i) => ({ ...bad.telegram[0], id: "bot-more-" + i, token: `${123456 + i}:${"C".repeat(35)}`, chatIds: Array.from({ length: 10 }, (_, j) => String(1000 + j)) })); invalids.push(bad)
  for (const invalid of invalids) { const response = await onRequest(ctx(request({ action: "save", settings: invalid }))); check(response.status, 422); check(JSON.stringify(await response.json()).includes(TOKEN1), false) }
  check((await onRequest(ctx(request({ action: "save", settings: "x".repeat(17000) })))).status, 413)
  check((await onRequest(ctx(request(null)))).status, 422)
  check((await onRequest(ctx(request({ action: "unknown" })))).status, 422)
  const lead = { id: "aabbccddeeff", createdAt: new Date().toISOString(), phone: "09100000000", name: "TEST CLIENT" }
  failureRecipient = "team@example.test"
  const report = await notifyLead(env, lead)
  check(report.targets?.length, 5); check(report.email.state, "failed"); check(report.telegram.state, "accepted"); check(calls.length, 5)
  const emailCalls = calls.filter(c => c.url.includes("resend")); check(emailCalls.length, 2)
  check(emailCalls.every(c => (c.body.to as string[]).length === 1), true)
  check(new Set(emailCalls.map(c => c.headers.get("idempotency-key"))).size, 2)
  for (const secret of [TOKEN1, TOKEN2, MAILKEY]) check(kv.data.get(notificationKey(lead.id))!.includes(secret), false)
  const originalReport = kv.data.get(notificationKey(lead.id))!
  kv.data.set(notificationKey(lead.id), JSON.stringify({ ...report, targets: "corrupt" }))
  const { readNotificationReport } = await import("../server/lead-notifications")
  check(await readNotificationReport(env, lead.id), undefined)
  kv.data.set(notificationKey(lead.id), originalReport)
  const beforeRetry = calls.length; failureRecipient = ""
  const retry = await notifyLead(env, lead); check(retry.email.state, "accepted"); check(calls.length, beforeRetry + 1)
  check(calls[calls.length - 1].headers.get("idempotency-key"), emailCalls[1].headers.get("idempotency-key"))
  await notifyLead(env, lead); check(calls.length, beforeRetry + 1)
  const beforeTest = calls.length, beforeKeys = [...kv.data.keys()].filter(k => k.startsWith("lead:") || k.startsWith("stat:") || k.startsWith("leadnotify:"))
  const test = await onRequest(ctx(request({ action: "test", revision: input.revision }))); check(test.status, 200)
  const result = await test.json(); check(result.report.targets.length, 5); check(calls.length, beforeTest + 5)
  check(calls.slice(beforeTest).every(c => String(c.body.text).includes("پیام آزمایشی") && !String(c.body.text).includes(lead.phone)), true)
  check([...kv.data.keys()].filter(k => k.startsWith("lead:") || k.startsWith("stat:") || k.startsWith("leadnotify:")), beforeKeys)
  check((await onRequest(ctx(request({ action: "test", revision: input.revision })))).status, 409)
  check((await onRequest(ctx(request({ action: "test", revision: "stale" })))).status, 409)
  const untouched = calls.length, envelope = JSON.parse(kv.data.get(SETTINGS_KEY)!); envelope.data = envelope.data.slice(0, 10) + "AA" + envelope.data.slice(12); kv.data.set(SETTINGS_KEY, JSON.stringify(envelope))
  check((await onRequest(ctx(request()))).status, 503)
  const corrupt = await notifyLead({ ...env, RESEND_API_KEY: MAILKEY, LEAD_EMAIL_FROM: "old@example.test", LEAD_EMAIL_TO: "old-owner@example.test" }, { ...lead, id: "112233445566" }); check(corrupt.email.state, "misconfigured"); check(calls.length, untouched)
  kv.data.set(SETTINGS_KEY, savedCipher)
  check((await onRequest(ctx(request(), { ...env, LEAD_SETTINGS_KEY: btoa("X".repeat(32)) }))).status, 503)
  const restored = await settingsView(env)
  const off: NotificationSettingsInput = { revision: restored.revision, email: { enabled: false, from: "", recipients: [], clearApiKey: true }, telegram: [] }
  const cleared = await saveNotificationSettings(env, off); check(cleared.email.apiKeyConfigured, false); check(cleared.telegram.length, 0)
  const afterOff = await notifyLead({ ...env, RESEND_API_KEY: MAILKEY, LEAD_EMAIL_FROM: "old@example.test", LEAD_EMAIL_TO: "old-owner@example.test", TELEGRAM_BOT_TOKEN: TOKEN1, TELEGRAM_CHAT_ID: "123" }, { ...lead, id: "223344556677" }); check(afterOff.email.state, "disabled"); check(afterOff.telegram.state, "disabled"); check(calls.length, untouched)
  const noKeyEnv: Env = { PRICING_KV: new MockKV(), RESEND_API_KEY: MAILKEY, LEAD_EMAIL_FROM: "legacy@example.test", LEAD_EMAIL_TO: "legacy-owner@example.test", TELEGRAM_BOT_TOKEN: TOKEN1, TELEGRAM_CHAT_ID: "1234567" }
  const legacyView = await settingsView(noKeyEnv); check(legacyView.encryptionReady, false); check(legacyView.email.apiKeyConfigured, true); check(JSON.stringify(legacyView).includes(TOKEN1), false)
  check((await notifyLead(noKeyEnv, { ...lead, id: "334455667788" })).email.state, "accepted")
  const ui = readFileSync("components/admin/NotificationSettingsAdmin.tsx", "utf8")
  check(ui.includes('type="password"'), true); check(ui.includes("localStorage"), false); check(ui.includes("sessionStorage"), false)
  check(readFileSync("app/admin/notifications/page.tsx", "utf8").includes("index: false"), true)
  console.log(`PASS ${passed}; FAIL 0 — encryption, redaction, authorization, CSRF, bounds, multiple destinations, retries, test isolation and safe disable`)
} finally { globalThis.fetch = realFetch }
