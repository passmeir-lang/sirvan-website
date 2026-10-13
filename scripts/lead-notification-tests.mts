import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { notifyLead, notificationKey, readNotificationReport } from "../server/lead-notifications"
import { leadKey, todayKey, statKey } from "../server/leads"
import { onRequest as publicLead } from "../functions/api/lead"
import { onRequest as adminList } from "../functions/api/admin/leads"
import { onRequest as adminRetry } from "../functions/api/admin/lead-notification"
import type { Env, PagesContext, KVNamespace } from "../server/env"
import type { LeadRecord } from "../server/leads"
let passed = 0
const check = (actual: unknown, expected: unknown) => { assert.deepEqual(actual, expected); passed++ }
class MockKV implements KVNamespace {
  data = new Map<string, string>(); ttl = new Map<string, number | undefined>()
  failStatus = false
  async get(key: string) { return this.data.get(key) ?? null }
  async put(key: string, value: string, options?: { expirationTtl?: number }) {
    if (this.failStatus && key.startsWith("leadnotify:")) throw new Error("status store failure")
    this.data.set(key, value); this.ttl.set(key, options?.expirationTtl)
  }
  async delete(key: string) { this.data.delete(key) }
  async list(options?: { prefix?: string }) {
    return { keys: [...this.data.keys()].filter((key) => key.startsWith(options?.prefix ?? "")).sort().map((name) => ({ name })), list_complete: true }
  }
}
const lead: LeadRecord = { id: "a1b2c3d4e5f6", createdAt: new Date().toISOString(), phone: "09100000000", name: "TEST OWNER", service: "کفی", city: "تهران", note: "<script>literal text</script>", source: "google", campaign: "test", path: "/contact/" }
const kv = new MockKV()
const env: Env = { PRICING_KV: kv, RESEND_API_KEY: "TEST-SECRET", LEAD_EMAIL_FROM: "leads@example.test", LEAD_EMAIL_TO: "owner@example.test", TELEGRAM_BOT_TOKEN: "TEST-TOKEN", TELEGRAM_CHAT_ID: "-100123" }
const realFetch = globalThis.fetch
const calls: Array<{ url: string; init?: RequestInit }> = []
let mode: "ok" | "http-fail" | "telegram-json-fail" | "network-fail" = "ok"
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), init })
  if (mode === "network-fail") throw new Error("NETWORK SECRET MUST NOT LEAK")
  if (mode === "http-fail" && String(url).includes("resend")) return Response.json({ message: "PRIVATE ERROR" }, { status: 500 })
  if (mode === "telegram-json-fail" && String(url).includes("telegram")) return Response.json({ ok: false }, { status: 200 })
  return String(url).includes("resend") ? Response.json({ id: "test-provider-id" }) : Response.json({ ok: true, result: { message_id: 123 } })
}
const context = (request: Request, e: Env, jobs: Promise<unknown>[] = []): PagesContext => ({ request, env: e, params: {}, data: {}, next: async () => new Response(), waitUntil: (job) => { jobs.push(job) } })
try {
  const disabled = await notifyLead({ PRICING_KV: kv }, lead)
  check(disabled.email.state, "disabled"); check(disabled.telegram.state, "disabled"); check(calls.length, 0)
  const partial = await notifyLead({ PRICING_KV: kv, RESEND_API_KEY: "KEY", TELEGRAM_CHAT_ID: "1" }, lead)
  check(partial.email.state, "misconfigured"); check(partial.telegram.state, "misconfigured"); check(calls.length, 0)
  const bad = await notifyLead({ ...env, LEAD_EMAIL_TO: "bad\r\naddress", TELEGRAM_BOT_TOKEN: undefined, TELEGRAM_CHAT_ID: undefined }, lead)
  check(bad.email.state, "misconfigured"); check(calls.length, 0)
  const accepted = await notifyLead(env, lead)
  check(accepted.email.state, "accepted"); check(accepted.telegram.state, "accepted"); check(calls.length, 2)
  const email = calls.find((c) => c.url.includes("resend"))!
  const envelope = JSON.parse(email.init!.body as string)
  check(envelope.from, env.LEAD_EMAIL_FROM); check(envelope.to, [env.LEAD_EMAIL_TO]); check(envelope.html, undefined)
  check(envelope.text.includes(lead.phone), true); check(envelope.text.includes(lead.note!), true)
  check(new Headers(email.init!.headers).get("authorization"), "Bearer TEST-SECRET")
  check(new Headers(email.init!.headers).get("idempotency-key"), "sirvan-lead-" + lead.id)
  check(Boolean(email.init!.signal), true)
  check(kv.ttl.get(notificationKey(lead.id)), 180 * 24 * 3600)
  const statusJson = kv.data.get(notificationKey(lead.id))!
  check(statusJson.includes(lead.phone), false); check(statusJson.includes("TEST-SECRET"), false)
  check((await readNotificationReport(env, lead.id))?.email.providerId, "test-provider-id")
  await notifyLead(env, lead); check(calls.length, 2) // Accepted channels are not resent.
  kv.data.delete(notificationKey(lead.id)); mode = "http-fail"
  const fail = await notifyLead(env, lead)
  check(fail.email.state, "failed"); check(fail.telegram.state, "accepted")
  check(JSON.stringify(fail).includes("PRIVATE ERROR"), false)
  mode = "ok"; const beforeRetry = calls.length
  const retried = await notifyLead(env, lead)
  check(retried.email.state, "accepted"); check(calls.length, beforeRetry + 1)
  kv.data.delete(notificationKey(lead.id)); mode = "telegram-json-fail"
  check((await notifyLead(env, lead)).telegram.state, "failed")
  kv.data.delete(notificationKey(lead.id)); mode = "network-fail"
  const net = await notifyLead(env, lead)
  check(net.email.state, "failed"); check(net.telegram.state, "failed"); check(JSON.stringify(net).includes("NETWORK SECRET"), false)
  kv.data.set(notificationKey("corrupt"), "not-json"); check(await readNotificationReport(env, "corrupt"), undefined)
  const failKV = new MockKV(); failKV.failStatus = true
  check((await notifyLead({ ...env, PRICING_KV: failKV }, lead)).email.state, "failed")
  // Public successful save remains successful despite notification failure.
  const publicKV = new MockKV(), jobs: Promise<unknown>[] = []
  const form = () => new Request("https://example.test/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: lead.phone, name: lead.name, source: "google" }) })
  const response = await publicLead(context(form(), { ...env, PRICING_KV: publicKV }, jobs))
  check(response.status, 200); const body = await response.json(); check(body.ok, true); check(body.notification, undefined)
  await Promise.all(jobs)
  check([...publicKV.data.keys()].filter((k) => k.startsWith("lead:")).length, 1)
  check(publicKV.data.get(statKey(todayKey(), "lead", "google")), "1")
  check((await readNotificationReport({ PRICING_KV: publicKV }, body.id))?.email.state, "failed")
  const priorCount = calls.length; const duplicateJobs: Promise<unknown>[] = []
  await publicLead(context(form(), { ...env, PRICING_KV: publicKV }, duplicateJobs))
  check(duplicateJobs.length, 0); check(calls.length, priorCount)
  const spamJobs: Promise<unknown>[] = []
  const spam = new Request("https://example.test/api/lead", { method: "POST", body: JSON.stringify({ phone: "09111111111", company: "bot" }) })
  await publicLead(context(spam, { ...env, PRICING_KV: publicKV }, spamJobs))
  check(spamJobs.length, 0)
  // Protected retry: authorization, same-origin, bounded body, exact saved lead lookup.
  kv.data.set(leadKey(Date.parse(lead.createdAt), lead.id), JSON.stringify(lead))
  const local: Env = { ...env, ENVIRONMENT: "development", ALLOW_INSECURE_LOCAL_ADMIN: "true" }
  const req = (origin = "http://localhost", payload: unknown = { id: lead.id, createdAt: lead.createdAt }) => new Request("http://localhost/api/admin/lead-notification", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(payload) })
  check((await adminRetry(context(req(), { ...env, ENVIRONMENT: "production", ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com", ACCESS_AUD: "x", ALLOW_INSECURE_LOCAL_ADMIN: "true" }))).status, 401)
  check((await adminRetry(context(req("https://attacker.test"), local))).status, 401)
  check((await adminRetry(context(new Request("http://localhost/api/admin/lead-notification"), local))).status, 405)
  check((await adminRetry(context(req("http://localhost", null), local))).status, 422)
  check((await adminRetry(context(req("http://localhost", { id: "bad", createdAt: lead.createdAt }), local))).status, 422)
  check((await adminRetry(context(req("http://localhost", { id: "000000000000", createdAt: lead.createdAt }), local))).status, 404)
  check((await adminRetry(context(req("http://localhost", { id: "x".repeat(600) }), local))).status, 413)
  check((await adminRetry(context(req(), local))).status, 409)
  const cooldownReport = await readNotificationReport(env, lead.id)
  kv.data.set(notificationKey(lead.id), JSON.stringify({ ...cooldownReport, attemptedAt: new Date(Date.now() - 60_000).toISOString() }))
  mode = "ok"
  const noStats = kv.data.get(statKey(todayKey(), "lead", "google"))
  const result = await adminRetry(context(req(), local))
  check(result.status, 200); check((await result.json()).notification.email.state, "accepted")
  check(kv.data.get(statKey(todayKey(), "lead", "google")), noStats)
  check([...kv.data.keys()].filter((k) => k.startsWith("lead:")).length, 1)
  const listed = await adminList(context(new Request("http://localhost/api/admin/leads"), local))
  check((await listed.json()).leads[0].notification.email.state, "accepted")
  const source = readFileSync("components/shared/LeadForm.tsx", "utf8")
  check(source.includes("ارسال یک نسخه در واتساپ"), true)
  check(source.includes("درخواست شما برای تیم پاسخگویی فرستاده شد"), false)
  check(source.includes("whatsapp-click-lead-success"), true)
  check(readFileSync("components/shared/Header.tsx", "utf8").includes("lg:inline-flex"), true)
  console.log(`PASS ${passed}; FAIL 0 — alert delivery, failure isolation, authentication, retry, dedupe and privacy`)
} finally { globalThis.fetch = realFetch }
