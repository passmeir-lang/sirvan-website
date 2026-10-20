/** Server-only configuration. AES-GCM ciphertext is stored in KV; its key is a Cloudflare secret. */
import type { Env } from "./env"
import type { NotificationSettingsInput, NotificationSettingsView } from "../lib/notification-settings-types"
export const SETTINGS_KEY = "leadsettings:notifications:v1"
export const MAX_RECIPIENTS = 10
export const MAX_BOTS = 5
export const MAX_CHATS = 10
export const MAX_TARGETS = 25
const EMAIL = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/
const TOKEN = /^\d{5,16}:[A-Za-z0-9_-]{20,128}$/
const CHAT = /^(?:-?\d{1,20}|@[A-Za-z][A-Za-z0-9_]{4,31})$/
export type StoredSettings = {
  revision: string; source: "panel" | "environment"; updatedAt?: string
  email: { enabled: boolean; from: string; recipients: string[]; apiKey: string; provider?: "cloudflare" | "resend"; accountId?: string; cloudflareToken?: string }
  telegram: { id: string; label: string; enabled: boolean; chatIds: string[]; token: string }[]
}
export class SettingsError extends Error {
  constructor(public code: "validation_failed" | "not_configured" | "conflict" | "kv_unavailable", message: string) { super(message) }
}
const invalid = (message: string): never => { throw new SettingsError("validation_failed", message) }
const plain = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v)
function text(v: unknown, max: number, name: string): string {
  if (typeof v !== "string" || v.length > max || /[\x00-\x1f\x7f]/.test(v)) return invalid(name + " معتبر نیست.")
  return v.trim()
}
function list(v: unknown, max: number, test: RegExp, name: string, lower = false): string[] {
  if (!Array.isArray(v) || v.length > max) return invalid(name + " بیش از حد مجاز است.")
  const values = v.map(x => { const s = text(x, 254, name); if (!test.test(s)) return invalid(name + " معتبر نیست."); return lower ? s.toLowerCase() : s })
  return [...new Set(values)]
}
function base64(bytes: Uint8Array): string { return btoa(Array.from(bytes, b => String.fromCharCode(b)).join("")) }
function unbase64(s: string): Uint8Array { return Uint8Array.from(atob(s), c => c.charCodeAt(0)) }
async function cipherKey(env: Env): Promise<CryptoKey> {
  try {
    const bytes = unbase64(env.LEAD_SETTINGS_KEY?.trim() ?? "")
    if (bytes.byteLength !== 32) throw new Error()
    return await crypto.subtle.importKey("raw", bytes as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"])
  } catch { throw new SettingsError("not_configured", "کلید رمزگذاری LEAD_SETTINGS_KEY روی سرور تنظیم نشده یا معتبر نیست.") }
}
export async function encryptionReady(env: Env): Promise<boolean> { try { await cipherKey(env); return true } catch { return false } }
function environmentSettings(env: Env): StoredSettings {
  if (env.LEAD_EMAIL_PROVIDER && !["cloudflare", "resend"].includes(env.LEAD_EMAIL_PROVIDER)) throw new SettingsError("not_configured", "سرویس ارسال ایمیل سرور معتبر نیست.")
  const emailConfigured = Boolean(env.LEAD_MAILER || env.RESEND_API_KEY || env.CLOUDFLARE_EMAIL_TOKEN || env.CLOUDFLARE_ACCOUNT_ID || env.LEAD_EMAIL_FROM || env.LEAD_EMAIL_TO)
  const provider = env.LEAD_EMAIL_PROVIDER ?? (env.RESEND_API_KEY ? "resend" : env.LEAD_MAILER || env.CLOUDFLARE_EMAIL_TOKEN || !emailConfigured ? "cloudflare" : "resend")
  const telegramConfigured = Boolean(env.TELEGRAM_BOT_TOKEN || env.TELEGRAM_CHAT_ID)
  return { revision: "environment", source: "environment", email: { provider, accountId: env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? "", cloudflareToken: env.CLOUDFLARE_EMAIL_TOKEN?.trim() ?? "", enabled: emailConfigured, from: env.LEAD_EMAIL_FROM?.trim() ?? "", recipients: (env.LEAD_EMAIL_TO ?? "").split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, MAX_RECIPIENTS), apiKey: env.RESEND_API_KEY?.trim() ?? "" }, telegram: telegramConfigured ? [{ id: "legacy-telegram", label: "ربات قبلی سرور", enabled: true, chatIds: (env.TELEGRAM_CHAT_ID ?? "").split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, MAX_CHATS), token: env.TELEGRAM_BOT_TOKEN?.trim() ?? "" }] : [] }
}
export async function loadNotificationSettings(env: Env): Promise<StoredSettings> {
  if (!env.PRICING_KV) throw new SettingsError("kv_unavailable", "اتصال PRICING_KV برقرار نیست.")
  const raw = await env.PRICING_KV.get(SETTINGS_KEY)
  if (raw === null) return environmentSettings(env)
  const key = await cipherKey(env)
  try {
    const envelope = JSON.parse(raw)
    if (envelope.v !== 1 || typeof envelope.iv !== "string" || typeof envelope.data !== "string") throw new Error()
    const iv = unbase64(envelope.iv)
    if (iv.length !== 12) throw new Error()
    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv as BufferSource, additionalData: new TextEncoder().encode(SETTINGS_KEY) }, key, unbase64(envelope.data) as BufferSource)
    const stored = JSON.parse(new TextDecoder().decode(decrypted)) as StoredSettings
    if (stored.source !== "panel" || typeof stored.revision !== "string" || !stored.email || !Array.isArray(stored.telegram)) throw new Error()
    // Validate decrypted fields too. Corrupt settings never silently fall back to old destinations.
    const input: NotificationSettingsInput = { revision: stored.revision, email: { ...stored.email }, telegram: stored.telegram.map(bot => ({ ...bot })) }
    const checked = validateSettings(input, stored, Boolean(env.LEAD_MAILER))
    return { ...checked, revision: stored.revision, source: "panel", updatedAt: stored.updatedAt }
  } catch (error) {
    if (error instanceof SettingsError) throw error
    throw new SettingsError("not_configured", "تنظیمات اعلان باز نشد؛ کلید رمزگذاری و اتصال انبار را بررسی کنید. مقصد قبلی خودکار فعال نمی‌شود.")
  }
}
export async function settingsView(env: Env, stored?: StoredSettings): Promise<NotificationSettingsView> {
  const s = stored ?? await loadNotificationSettings(env)
  return { ok: true, revision: s.revision, source: s.source, encryptionReady: await encryptionReady(env), updatedAt: s.updatedAt, email: { provider: s.email.provider ?? "resend", accountId: s.email.accountId ?? "", cloudflareTokenConfigured: Boolean(s.email.cloudflareToken), serviceBindingConfigured: Boolean(env.LEAD_MAILER), enabled: s.email.enabled, from: s.email.from, recipients: s.email.recipients, apiKeyConfigured: Boolean(s.email.apiKey) }, telegram: s.telegram.map(bot => ({ id: bot.id, label: bot.label, enabled: bot.enabled, chatIds: bot.chatIds, tokenConfigured: Boolean(bot.token) })) }
}
function credential(raw: unknown, clear: unknown, previous: string, test: (s: string) => boolean, name: string): string {
  if (clear !== undefined && typeof clear !== "boolean") return invalid("درخواست حذف " + name + " معتبر نیست.")
  if (clear === true && typeof raw === "string" && raw.trim()) return invalid("حذف و جایگزینی " + name + " را همزمان انجام ندهید.")
  if (clear === true) return ""
  if (raw === undefined || raw === "") return previous
  const value = text(raw, 256, name)
  if (!value) return previous
  if (!test(value)) return invalid(name + " معتبر نیست.")
  return value
}
export function validateSettings(raw: unknown, previous: StoredSettings, internalMailer = false): StoredSettings {
  if (!plain(raw) || typeof raw.revision !== "string" || !plain(raw.email) || !Array.isArray(raw.telegram)) return invalid("ساختار تنظیمات اعلان معتبر نیست.")
  const e = raw.email
  if (typeof e.enabled !== "boolean" || raw.telegram.length > MAX_BOTS) return invalid("حداکثر پنج ربات مجاز است.")
  // Older versions submitted only Resend fields. Preserve that wire format.
  const provider = e.provider ?? "resend"
  if (provider !== "resend" && provider !== "cloudflare") return invalid("سرویس ارسال ایمیل معتبر نیست.")
  const accountId = text(e.accountId ?? previous.email.accountId ?? "", 32, "Account ID کلودفلر")
  if (accountId && !/^[a-fA-F0-9]{32}$/.test(accountId)) return invalid("Account ID کلودفلر باید ۳۲ کاراکتر هگز باشد.")
  const cloudflareToken = credential(e.cloudflareToken, e.clearCloudflareToken, previous.email.cloudflareToken ?? "", s => /^[A-Za-z0-9_-]{20,200}$/.test(s), "توکن ارسال Cloudflare")
  const from = text(e.from, 254, "ایمیل فرستنده")
  if (from && !EMAIL.test(from)) return invalid("ایمیل فرستنده معتبر نیست.")
  const recipients = list(e.recipients, MAX_RECIPIENTS, EMAIL, "ایمیل مقصد", true)
  const apiKey = credential(e.apiKey, e.clearApiKey, previous.email.apiKey, s => /^[A-Za-z0-9_-]{10,200}$/.test(s), "کلید Resend")
  if (e.enabled && (!from || !recipients.length)) return invalid("برای فعال‌کردن ایمیل، فرستنده و حداقل یک مقصد لازم است.")
  if (e.enabled && provider === "resend" && !apiKey) return invalid("کلید Resend لازم است؛ یا سرویس Cloudflare را انتخاب کنید.")
  if (e.enabled && provider === "cloudflare" && !internalMailer && (!cloudflareToken || !accountId)) return invalid("برای ارسال با Cloudflare، Account ID و توکن Email Sending لازم است.")
  const ids = new Set<string>(), pairs = new Set<string>()
  const telegram = raw.telegram.map((value): StoredSettings["telegram"][number] => {
    if (!plain(value) || typeof value.enabled !== "boolean") return invalid("تنظیمات ربات معتبر نیست.")
    const id = text(value.id, 48, "شناسه ربات"), label = text(value.label, 60, "نام ربات")
    if (!/^[a-zA-Z0-9_-]{4,48}$/.test(id) || ids.has(id)) return invalid("شناسه ربات تکراری یا معتبر نیست.")
    ids.add(id)
    const chatIds = list(value.chatIds, MAX_CHATS, CHAT, "شناسه گفتگوی تلگرام")
    const old = previous.telegram.find(bot => bot.id === id)
    const token = credential(value.token, value.clearToken, old?.token ?? "", s => TOKEN.test(s), "توکن تلگرام")
    if (value.enabled && (!label || !chatIds.length || !token)) return invalid("هر ربات فعال به نام، توکن و حداقل یک شناسه گفتگو نیاز دارد.")
    if (value.enabled) for (const chat of chatIds) { const pair = token + "\0" + chat.toLowerCase(); if (pairs.has(pair)) return invalid("یک مقصد برای یک ربات دوبار ثبت شده است."); pairs.add(pair) }
    return { id, label, enabled: value.enabled, chatIds, token }
  })
  if ((e.enabled ? recipients.length : 0) + telegram.filter(bot => bot.enabled).reduce((n, bot) => n + bot.chatIds.length, 0) > MAX_TARGETS) return invalid("حداکثر ۲۵ مقصد فعال برای هر اعلان مجاز است.")
  return { revision: previous.revision, source: "panel", email: { enabled: e.enabled, from, recipients, apiKey, provider, accountId, cloudflareToken }, telegram }
}
export async function saveNotificationSettings(env: Env, input: unknown): Promise<NotificationSettingsView> {
  const key = await cipherKey(env)
  const previous = await loadNotificationSettings(env)
  if (!plain(input) || input.revision !== previous.revision) throw new SettingsError("conflict", "تنظیمات تغییر کرده است؛ دوباره بارگذاری کنید. توکن واردشده هنوز ذخیره نشده است.")
  const next = validateSettings(input, previous, Boolean(env.LEAD_MAILER))
  next.revision = crypto.randomUUID(); next.updatedAt = new Date().toISOString()
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(SETTINGS_KEY) }, key, new TextEncoder().encode(JSON.stringify(next)))
  await env.PRICING_KV!.put(SETTINGS_KEY, JSON.stringify({ v: 1, iv: base64(iv), data: base64(new Uint8Array(ciphertext)) }))
  return settingsView(env, next)
}
