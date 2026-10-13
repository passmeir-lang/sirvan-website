/** Server-side alerts. Provider acceptance is NOT confirmation of inbox delivery. */
import type { Env } from "./env"
import type { LeadRecord } from "./leads"
import { loadNotificationSettings, type StoredSettings } from "./notification-settings"

export type AlertState = "disabled" | "misconfigured" | "pending" | "accepted" | "failed"
export type ChannelResult = { state: AlertState; providerId?: string }
export type TargetResult = ChannelResult & { id: string; channel: "email" | "telegram"; label: string }
export type NotificationReport = {
  targets?: TargetResult[]
  attemptedAt: string
  email: ChannelResult
  telegram: ChannelResult
}
const TTL = 180 * 24 * 3600
const EMAIL = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/
export const notificationKey = (id: string) => "leadnotify:" + id
const states = new Set<AlertState>(["disabled", "misconfigured", "pending", "accepted", "failed"])
export async function readNotificationReport(env: Env, id: string): Promise<NotificationReport | undefined> {
  try {
    const raw = await env.PRICING_KV?.get(notificationKey(id))
    if (!raw) return undefined
    const report = JSON.parse(raw) as NotificationReport
    if (!Number.isFinite(Date.parse(report.attemptedAt)) || !states.has(report.email.state) || !states.has(report.telegram.state)) return undefined
    if (report.targets !== undefined && (!Array.isArray(report.targets) || report.targets.length > 25 || report.targets.some(t => !t || typeof t.id !== "string" || typeof t.label !== "string" || !["email", "telegram"].includes(t.channel) || !states.has(t.state)))) return undefined
    return report
  } catch { return undefined }
}
async function save(env: Env, id: string, report: NotificationReport) {
  try {
    await env.PRICING_KV?.put(notificationKey(id), JSON.stringify(report), { expirationTtl: TTL })
  } catch { /* Lead has already been saved. Reporting must never invalidate it. */ }
}
export function notificationText(lead: LeadRecord): string {
  return [
    "درخواست تماس تازه — خودروبر سیروان",
    "شناسه: " + lead.id,
    "ثبت: " + lead.createdAt,
    "شماره: " + lead.phone,
    lead.name ? "نام: " + lead.name : "",
    lead.service ? "سرویس: " + lead.service : "",
    lead.city ? "منطقه: " + lead.city : "",
    lead.note ? "توضیح: " + lead.note : "",
    "منبع: " + (lead.source ?? "direct") + (lead.campaign ? " / " + lead.campaign : ""),
    lead.path ? "صفحه: " + lead.path : "",
  ].filter(Boolean).join("\n")
}
async function post(url: string, body: unknown, headers: Record<string, string>, channel: "email" | "telegram"): Promise<ChannelResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(url, {
      method: "POST", headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body), signal: controller.signal,
    })
    const data = await response.json().catch(() => null) as { id?: unknown; ok?: unknown; result?: { message_id?: unknown } } | null
    const accepted = response.ok && (channel === "email" ? typeof data?.id === "string" : data?.ok === true && typeof data.result?.message_id === "number")
    if (!accepted) return { state: "failed" }
    return { state: "accepted", providerId: channel === "email" ? String(data!.id) : String(data!.result!.message_id) }
  } catch { return { state: "failed" } }
  finally { clearTimeout(timer) }
}
type Target = { id: string; channel: "email" | "telegram"; label: string; recipient: string; credential: string; from?: string }
async function digest(text: string): Promise<string> { return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), b => b.toString(16).padStart(2, "0")).join("").slice(0, 24) }
function aggregate(results: TargetResult[], fallback: AlertState): ChannelResult {
  if (!results.length) return { state: fallback }
  if (results.every(r => r.state === "accepted")) return { state: "accepted", ...(results.length === 1 ? { providerId: results[0].providerId } : {}) }
  if (results.some(r => r.state === "failed")) return { state: "failed" }
  if (results.some(r => r.state === "misconfigured")) return { state: "misconfigured" }
  return { state: "pending" }
}
async function plan(settings: StoredSettings): Promise<{ targets: Target[]; email: AlertState; telegram: AlertState }> {
  const targets: Target[] = []
  const e = settings.email
  let email: AlertState = "disabled", telegram: AlertState = "disabled"
  if (e.enabled) {
    email = e.apiKey && EMAIL.test(e.from) && e.recipients.length && e.recipients.every(to => EMAIL.test(to)) ? "pending" : "misconfigured"
    if (email === "pending") for (const to of [...new Set(e.recipients)]) targets.push({ id: "email-" + await digest(to.toLowerCase()), channel: "email", label: to, recipient: to, credential: e.apiKey, from: e.from })
  }
  for (const bot of settings.telegram) {
    if (!bot.enabled) continue
    if (!bot.token || !bot.chatIds.length) { telegram = "misconfigured"; continue }
    if (telegram !== "misconfigured") telegram = "pending"
    for (const chat of [...new Set(bot.chatIds)]) targets.push({ id: "telegram-" + await digest(bot.token + "\0" + chat), channel: "telegram", label: bot.label + " / " + chat, recipient: chat, credential: bot.token })
  }
  return { targets, email, telegram }
}
export async function notifyLead(env: Env, lead: LeadRecord, options: { test?: boolean } = {}): Promise<NotificationReport> {
  const previous = options.test ? undefined : await readNotificationReport(env, lead.id)
  let settings: StoredSettings
  try { settings = await loadNotificationSettings(env) }
  catch {
    const report: NotificationReport = { attemptedAt: new Date().toISOString(), email: { state: "misconfigured" }, telegram: { state: "misconfigured" }, targets: [] }
    if (!options.test) await save(env, lead.id, report)
    return report
  }
  const planned = await plan(settings)
  const report: NotificationReport = { attemptedAt: new Date().toISOString(), email: { state: planned.email }, telegram: { state: planned.telegram }, targets: planned.targets.map(target => {
    const accepted = previous?.targets?.find(result => result.id === target.id && result.state === "accepted")
    const oldChannel = !previous?.targets && settings.source === "environment" && planned.targets.filter(t => t.channel === target.channel).length === 1 && previous?.[target.channel].state === "accepted" ? previous[target.channel] : undefined
    return { id: target.id, channel: target.channel, label: target.label, ...(accepted ?? oldChannel ?? { state: "pending" as const }) }
  }) }
  const summarize = () => {
    report.email = aggregate(report.targets!.filter(t => t.channel === "email"), planned.email)
    report.telegram = aggregate(report.targets!.filter(t => t.channel === "telegram"), planned.telegram)
    if (planned.telegram === "misconfigured") report.telegram = { state: "misconfigured" }
  }
  summarize()
  if (!options.test) await save(env, lead.id, report)
  const text = options.test ? "پیام آزمایشی اعلان — خودروبر سیروان\nاین پیام درخواست مشتری نیست و در آمار فرم‌ها ثبت نمی‌شود.\nزمان: " + new Date().toISOString() : notificationText(lead)
  // Bounded concurrency: a failure at one destination does not block the others.
  let index = 0
  await Promise.all(Array.from({ length: Math.min(4, planned.targets.length) }, async () => {
    while (index < planned.targets.length) {
      const i = index++, target = planned.targets[i], result = report.targets![i]
      if (result.state === "accepted") continue
      const outcome = target.channel === "email" ? await post("https://api.resend.com/emails", { from: target.from, to: [target.recipient], subject: options.test ? "تست اعلان | خودروبر سیروان" : "درخواست تماس جدید | خودروبر سیروان", text }, { authorization: "Bearer " + target.credential, "Idempotency-Key": "sirvan-lead-" + lead.id + (settings.source === "environment" && settings.email.recipients.length === 1 ? "" : "-" + target.id) }, "email") : await post("https://api.telegram.org/bot" + target.credential + "/sendMessage", { chat_id: target.recipient, text, disable_web_page_preview: true }, {}, "telegram")
      report.targets![i] = { id: target.id, channel: target.channel, label: target.label, ...outcome }
    }
  }))
  summarize()
  if (!options.test) await save(env, lead.id, report)
  return report
}
