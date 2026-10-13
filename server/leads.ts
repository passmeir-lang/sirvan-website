/**
 * server/leads.ts — درخواست تماس (لید) و شمارشگر رویدادها
 * ═══════════════════════════════════════════
 * قرارداد مشترک مرورگر ↔ Worker. مانند pricing/kv-schema.ts هیچ وابستگی به DOM یا Node ندارد.
 *
 * قاعده‌ی حریم خصوصی: فقط چیزی که مشتری خودش در فرم می‌نویسد ذخیره می‌شود.
 * IP ، انگشت‌نگاری مرورگر و کوکی رهگیری ذخیره نمی‌شود.
 */

import type { Env, KVNamespace } from "./env"

/* ═════ کلیدهای KV ════════════════════════════════
 * lead:<مهرزمان معکوس>:<شناسه>  → یک درخواست تماس
 * stat:<YYYY-MM-DD>:<رویداد>:<منبع> → شمارشگر روزانه
 *
 * مهرزمان معکوس باعث می‌شود فهرست KV (که الفبایی است) خودبه‌خود
 * تازه‌ترین لید را اول بدهد — بدون مرتب‌سازی دوباره.
 * ═════════════════════════════════════════════ */
export const LEAD_PREFIX = "lead:"
export const STAT_PREFIX = "stat:"

/** سقف حجم بدنه‌ی درخواست — فرم کوتاه است، پس سختگیرانه */
export const MAX_LEAD_BYTES = 4_000
export const MAX_EVENT_BYTES = 1_000

/** لیدها ۱۸۰ روز نگه داشته می‌شوند؛ شمارشگرها ۴۰۰ روز */
export const LEAD_TTL_SECONDS = 180 * 24 * 3600
export const STAT_TTL_SECONDS = 400 * 24 * 3600

export type LeadPayload = {
  name?: string
  phone: string
  service?: string
  city?: string
  note?: string
  /** منبع ورود که در مرورگر ثبت شده بود (divar / instagram / google / …) */
  source?: string
  campaign?: string
  path?: string
}

export type LeadRecord = LeadPayload & {
  id: string
  createdAt: string
  /** کد کشور لبه‌ی Cloudflare — فقط برای تشخیص ترافیک غیرمرتبط */
  country?: string
}

export type LeadCreateResponse = { ok: true; id: string }
export type LeadListResponse = { ok: true; leads: LeadRecord[]; cursor?: string }
export type StatsResponse = {
  ok: true
  timeZone?: string
  days: Array<{
    day: string
    events: Array<{ event: string; source: string; count: number }>
  }>
}

/* ═════ پاکسازی و اعتبارسنجی ═══════════════════════ */

const FA_DIGITS = "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9"
const AR_DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669"

/** مشتری ممکن است شماره را با ارقام فارسی بنویسد — نباید فرم را رد کنیم */
export function toEnglishDigits(value: string): string {
  let out = ""
  for (const char of value) {
    const fa = FA_DIGITS.indexOf(char)
    if (fa >= 0) {
      out += String(fa)
      continue
    }
    const ar = AR_DIGITS.indexOf(char)
    if (ar >= 0) {
      out += String(ar)
      continue
    }
    out += char
  }
  return out
}

function text(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined
  const trimmed = value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, max)
  return trimmed || undefined
}

/** خروجی استاندارد: 09xxxxxxxxx — ورودی +98 و ۰۰۹۸ و فاصله و خط تیره هم پذیرفته می‌شود */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null
  let digits = toEnglishDigits(raw).replace(/[^0-9+]/g, "")
  if (digits.startsWith("+98")) digits = "0" + digits.slice(3)
  else if (digits.startsWith("0098")) digits = "0" + digits.slice(4)
  else if (digits.startsWith("98") && digits.length === 12) digits = "0" + digits.slice(2)
  else if (digits.startsWith("9") && digits.length === 10) digits = "0" + digits
  digits = digits.replace(/\+/g, "")
  return /^09\d{9}$/.test(digits) ? digits : null
}

export function validateLead(
  raw: unknown,
): { ok: true; value: LeadPayload; spam?: boolean } | { ok: false; issues: string[] } {
  if (!raw || typeof raw !== "object")
    return { ok: false, issues: ["داده‌ی فرم خوانا نبود."] }
  const input = raw as Record<string, unknown>
  /*
   * تله‌ی ربات (honeypot): فیلد «company» در فرم برای انسان نامرئی است و از ترتیب
   * Tab بیرون است. ربات‌های فرم‌پرکن معمولاً همه‌ی فیلدها را پر می‌کنند. چنین درخواستی
   * پاسخ موفق می‌گیرد (تا ربات چیزی یاد نگیرد) ولی هیچ نوشتنی در KV انجام نمی‌شود —
   * سهمیه‌ی رایگان نوشتن KV (۱۰۰۰ در روز) با سیلاب ربات تمام نمی‌شود.
   */
  const spam = typeof input.company === "string" && input.company.trim().length > 0

  const phone = normalizePhone(input.phone)
  if (!phone) {
    return {
      ok: false,
      issues: ["شماره‌ی موبایل معتبر نیست. مانند ۰۹۱۲۳۴۵۶۷۸۹ وارد کنید."],
    }
  }

  return {
    ok: true,
    ...(spam ? { spam: true } : {}),
    value: {
      phone,
      name: text(input.name, 60),
      service: text(input.service, 60),
      city: text(input.city, 60),
      note: text(input.note, 400),
      source: text(input.source, 40),
      campaign: text(input.campaign, 40),
      path: text(input.path, 120),
    },
  }
}

/* ═════ کلیدسازی ═══════════════════════════════════ */

/** پایان تاریخ مرجع برای معکوس‌سازی (حدود سال ۵۱۳۸ میلادی) */
const INVERT_BASE = 99_999_999_999_999

export function leadKey(createdAtMs: number, id: string): string {
  const inverted = INVERT_BASE - Math.max(0, Math.floor(createdAtMs))
  return LEAD_PREFIX + String(inverted).padStart(14, "0") + ":" + id
}

export function statKey(day: string, event: string, source: string): string {
  return STAT_PREFIX + day + ":" + event + ":" + source
}

export const STATS_TIME_ZONE = "Asia/Tehran"

/** روز گزارش با ساعت تهران؛ نه مرز نیمه‌شب UTC. */
export function todayKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: STATS_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now)
  const value = (type: string) => parts.find((p) => p.type === type)!.value
  return `${value("year")}-${value("month")}-${value("day")}`
}

/** شناسه‌ی کوتاه و یکتا — نه حاوی داده‌ی شخصی، نه قابل حدس زدن */
export function newLeadId(): string {
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

/* ═════ شمارشگر ════════════════════════════════════ */

/**
 * افزایش شمارشگر. توجه: KV اتمیک نیست؛ اگر دو کلیک در همان میلی‌ثانیه بیاید
 * ممکن است یکی گم شود. برای تصمیم بازاریابی (کدام کانال بهتر است) دقت ۱۰۰٪ لازم نیست؛
 * در مقابل، هزینه‌ی این روش صفر است و هیچ سرویس خارجی لازم ندارد.
 */
export async function bumpStat(kv: KVNamespace, key: string): Promise<void> {
  const current = Number((await kv.get(key)) ?? "0")
  const next = Number.isFinite(current) ? current + 1 : 1
  await kv.put(key, String(next), { expirationTtl: STAT_TTL_SECONDS })
}

/* ═════ اعلان فوری ══════════════════════════════════ */

/**
 * اگر ربات تلگرام تنطیم شده باشد، لید فوری برای مالک فرستاده می‌شود.
 * در این کسب‌وکار سرعت پاسخ = فروش؛ پس اعلان بلافاصله مهم‌تر از گزارش روزانه است.
 * خطای اعلان هرگز باعث شکست ثبت لید نمی‌شود.
 */
export async function notifyLead(env: Env, lead: LeadRecord): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN
  const chat = env.TELEGRAM_CHAT_ID
  if (!token || !chat) return

  const lines = [
    "\u{1F535} درخواست تماس تازه",
    "شماره: " + lead.phone,
    lead.name ? "نام: " + lead.name : "",
    lead.service ? "سرویس: " + lead.service : "",
    lead.city ? "منطقه: " + lead.city : "",
    lead.note ? "توضیح: " + lead.note : "",
    "منبع: " + (lead.source ?? "direct") + (lead.campaign ? " / " + lead.campaign : ""),
    lead.path ? "صفحه: " + lead.path : "",
  ].filter(Boolean)

  try {
    await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text: lines.join("\n"),
        disable_web_page_preview: true,
      }),
    })
  } catch {
    /* اعلان بهتر است انجام شود، ولی ثبت لید حیاتی است */
  }
}
