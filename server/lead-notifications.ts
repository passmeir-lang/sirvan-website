/** Server-side alerts. Provider acceptance is NOT confirmation of inbox delivery. */
import type { Env } from "./env"
import type { LeadRecord } from "./leads"
import { loadNotificationSettings, type StoredSettings } from "./notification-settings"

export type AlertState = "disabled" | "misconfigured" | "pending" | "accepted" | "failed"
export type ChannelResult = { state: AlertState; providerId?: string; message?: string }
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
    if (report.targets !== undefined && (!Array.isArray(report.targets) || report.targets.length > 25 || report.targets.some(t => !t || typeof t.id !== "string" || typeof t.label !== "string" || !["email", "telegram"].includes(t.channel) || !states.has(t.state) || (t.message !== undefined && (typeof t.message !== "string" || t.message.length > 500))))) return undefined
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
/** Internal service path is authoritative: never retry through REST after an ambiguous failure. */
async function postMailer(env: Env, target: Target, subject: string, text: string): Promise<ChannelResult> {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await env.LEAD_MAILER!.fetch("https://sirvan-mailer.internal/send", {
      method: "POST", signal: controller.signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ from: target.from, to: target.recipient, subject, text }),
    })
    const data = await response.json() as { ok?: unknown; messageId?: unknown; code?: unknown } | null
    if (response.ok && data?.ok === true && typeof data.messageId === "string" && data.messageId.length > 0 && data.messageId.length <= 512) return { state: "accepted", providerId: data.messageId }
    const allowed = ["BINDING_MISSING", "INVALID_REQUEST", "BODY_TOO_LARGE", "UNCONFIRMED", "SEND_FAILED", "E_SENDER_NOT_VERIFIED", "E_RECIPIENT_NOT_VERIFIED", "E_SENDING_DISABLED", "E_RATE_LIMIT_EXCEEDED"]
    const code = typeof data?.code === "string" && allowed.includes(data.code) ? data.code : "UNCONFIRMED"
    console.warn("sirvan_mailer_service", JSON.stringify({ status: response.status, code }))
    return { state: "failed", message: "Worker داخلی ارسال را تأیید نکرد؛ پیش از تلاش دوباره وضعیت تحویل را بررسی کنید. [MAILER HTTP=" + response.status + " CODE=" + code + "]" }
  } catch {
    const code = controller.signal.aborted ? "TIMEOUT" : "CONNECTION_OR_RESPONSE"
    console.warn("sirvan_mailer_service", JSON.stringify({ code }))
    return { state: "failed", message: "پاسخ معتبر از Worker ایمیل دریافت نشد؛ ممکن است ایمیل ارسال شده باشد. پیش از تلاش دوباره وضعیت تحویل را بررسی کنید. [MAILER " + code + "]" }
  } finally { clearTimeout(timer) }
}
/** Native Cloudflare Email Service REST API: accepted only for an explicitly delivered/queued recipient. */
async function postCloudflare(target: Target, subject: string, text: string): Promise<ChannelResult> {
  if (!/^[a-fA-F0-9]{32}$/.test(target.accountId ?? "")) return { state: "misconfigured" }
  const controller = new AbortController(), started = Date.now()
  const timer = setTimeout(() => controller.abort(), 8000)
  let phase: "request" | "response_body" = "request"
  let httpStatus: number | undefined
  // Fixed fields only: never log credentials, addresses, message bodies or raw exceptions.
  const failure = (kind: string, message: string, code?: number, exception?: string): ChannelResult => {
    const diagnostic = ["CFMAIL_" + kind, httpStatus !== undefined ? "HTTP=" + httpStatus : "", code !== undefined ? "CODE=" + code : "", "PHASE=" + phase, exception ? "TYPE=" + exception : ""].filter(Boolean).join(" ")
    console.warn("sirvan_email_diagnostic", JSON.stringify({ kind, phase, httpStatus, code, exception, elapsedMs: Date.now() - started }))
    return { state: "failed", message: message + " [" + diagnostic + "]" }
  }
  try {
    const response = await fetch("https://api.cloudflare.com/client/v4/accounts/" + target.accountId + "/email/sending/send", {
      method: "POST", redirect: "error", signal: controller.signal,
      headers: { authorization: "Bearer " + target.credential, "content-type": "application/json" },
      body: JSON.stringify({ from: target.from, to: target.recipient, subject, text }),
    })
    httpStatus = response.status
    phase = "response_body"
    let data: { success?: unknown; errors?: { code?: number }[]; result?: { delivered?: unknown; queued?: unknown; permanent_bounces?: unknown } } | null
    try { data = await response.json() }
    catch (error) {
      if (controller.signal.aborted) throw error
      return failure("INVALID_JSON", "پاسخ Cloudflare دریافت شد اما JSON قابل‌خواندن نبود؛ پیش از ارسال دوباره وضعیت تحویل را بررسی کنید.")
    }
    const has = (values: unknown) => Array.isArray(values) && values.some(value => typeof value === "string" && value.toLowerCase() === target.recipient.toLowerCase())
    if (response.ok && data?.success === true && !has(data.result?.permanent_bounces) && (has(data.result?.delivered) || has(data.result?.queued))) return { state: "accepted" }
    const rawCode = Array.isArray(data?.errors) ? data.errors[0]?.code : undefined
    const code = typeof rawCode === "number" && Number.isSafeInteger(rawCode) ? rawCode : undefined
    const message = has(data?.result?.permanent_bounces) ? "مقصد ایمیل برگشت خورده است؛ صحت آدرس و وضعیت آن در Cloudflare را بررسی کنید." : code === 10105 ? "ارسال ایمیل برای این حساب Cloudflare در دسترس نیست؛ وضعیت Email Service حساب را بررسی کنید." : [10101, 10102, 10103].includes(code ?? 0) ? "توکن Cloudflare معتبر نیست یا دسترسی Email Sending: Edit ندارد." : code === 10203 ? "ارسال ایمیل برای دامنه یا حساب Cloudflare غیرفعال است." : response.status === 429 ? "محدودیت ارسال Cloudflare؛ کمی بعد دوباره تلاش کنید." : "Cloudflare ارسال را تأیید نکرد؛ وضعیت ارسال، مقصد و تنظیمات را بررسی کنید."
    return failure("API_RESPONSE", message, code)
  } catch (error) {
    const name = error instanceof Error && ["TypeError", "AbortError", "TimeoutError", "SyntaxError", "Error"].includes(error.name) ? error.name : "Other"
    return controller.signal.aborted
      ? failure("TIMEOUT", "مهلت ۸ ثانیه‌ای پاسخ Cloudflare تمام شد؛ ممکن است ایمیل ارسال شده باشد. پیش از تلاش دوباره وضعیت تحویل را بررسی کنید.", undefined, name)
      : failure("FETCH_EXCEPTION", "ارتباط با Cloudflare با خطا متوقف شد؛ ممکن است درخواست رسیده باشد. پیش از تلاش دوباره وضعیت تحویل را بررسی کنید.", undefined, name)
  }
  finally { clearTimeout(timer) }
}
type Target = { id: string; channel: "email" | "telegram"; label: string; recipient: string; credential: string; from?: string; provider?: "cloudflare" | "resend"; accountId?: string }
async function digest(text: string): Promise<string> { return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), b => b.toString(16).padStart(2, "0")).join("").slice(0, 24) }
function aggregate(results: TargetResult[], fallback: AlertState): ChannelResult {
  if (!results.length) return { state: fallback }
  if (results.every(r => r.state === "accepted")) return { state: "accepted", ...(results.length === 1 ? { providerId: results[0].providerId } : {}) }
  if (results.some(r => r.state === "failed")) return { state: "failed" }
  if (results.some(r => r.state === "misconfigured")) return { state: "misconfigured" }
  return { state: "pending" }
}
async function plan(settings: StoredSettings, env: Env): Promise<{ targets: Target[]; email: AlertState; telegram: AlertState }> {
  const targets: Target[] = []
  const e = settings.email
  let email: AlertState = "disabled", telegram: AlertState = "disabled"
  if (e.enabled) {
    const provider = e.provider ?? "resend"
    const configured = provider === "cloudflare" ? Boolean(env.LEAD_MAILER || (env.LEAD_EMAIL_TRANSPORT !== "service" && e.cloudflareToken && /^[a-fA-F0-9]{32}$/.test(e.accountId ?? ""))) : Boolean(e.apiKey)
    email = configured && EMAIL.test(e.from) && e.recipients.length && e.recipients.every(to => EMAIL.test(to)) ? "pending" : "misconfigured"
    if (email === "pending") for (const to of [...new Set(e.recipients)]) targets.push({ id: "email-" + await digest(to.toLowerCase()), channel: "email", label: to, recipient: to, credential: provider === "cloudflare" ? e.cloudflareToken ?? "" : e.apiKey, from: e.from, provider, accountId: e.accountId })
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
  const planned = await plan(settings, env)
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
      const outcome = target.channel === "email" && target.provider === "cloudflare" ? await (env.LEAD_MAILER ? postMailer(env, target, options.test ? "تست اعلان | خودروبر سیروان" : "درخواست تماس جدید | خودروبر سیروان", text) : postCloudflare(target, options.test ? "تست اعلان | خودروبر سیروان" : "درخواست تماس جدید | خودروبر سیروان", text)) : target.channel === "email" ? await post("https://api.resend.com/emails", { from: target.from, to: [target.recipient], subject: options.test ? "تست اعلان | خودروبر سیروان" : "درخواست تماس جدید | خودروبر سیروان", text }, { authorization: "Bearer " + target.credential, "Idempotency-Key": "sirvan-lead-" + lead.id + (settings.source === "environment" && settings.email.recipients.length === 1 ? "" : "-" + target.id) }, "email") : await post("https://api.telegram.org/bot" + target.credential + "/sendMessage", { chat_id: target.recipient, text, disable_web_page_preview: true }, {}, "telegram")
      report.targets![i] = { id: target.id, channel: target.channel, label: target.label, ...outcome }
    }
  }))
  summarize()
  if (!options.test) await save(env, lead.id, report)
  return report
}
