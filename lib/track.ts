/**
 * lib/track.ts — رهگیری منبع مشتری و رویدادهای تبدیل (سمت مرورگر)
 * ════════════════════════════════════════════════
 * چرا خودمان می‌نویسیم و از گوگل آنالیتیکس استفاده نمی‌کنیم:
 * حساب گوگل آنالیتیکس برای کسب‌وکار ایرانی قابل اتکا نیست (تحریم و بسته‌شدن حساب).
 * پس شمارشگر را درون همین دامنه (first-party) نگه می‌داریم: بدون کوکی،
 * بدون ارسال داده به خارج، بدون شناسه‌ی کاربری — فقط شمارش رویداد به تفکیک منبع و روز.
 *
 * منبع بازدید یک‌بار در sessionStorage نگه داشته می‌شود تا اگر کاربر از دیوار یا اینستاگرام
 * آمد، همان منبع روی فرم درخواست تماس هم ثبت شود.
 */

export type VisitSource = {
  /** utm_source یا دامنه‌ی ارجاع‌دهنده یا direct */
  source: string
  /** utm_campaign — نام کمپین */
  campaign?: string
  /** utm_medium — مثلاً sms یا story */
  medium?: string
  /** نخستین صفحه‌ی ورود */
  landing: string
}

const STORAGE_KEY = "sirvan.src"
const EVENT_ENDPOINT = "/api/event"

/** دامنه‌های مرجع شناخته‌شده — نام خوانا به جای دامنه‌ی خام */
const REFERRER_MAP: Array<{ match: string; name: string }> = [
  { match: "divar.ir", name: "divar" },
  { match: "sheypoor.com", name: "sheypoor" },
  { match: "instagram.com", name: "instagram" },
  { match: "t.me", name: "telegram" },
  { match: "telegram", name: "telegram" },
  { match: "whatsapp", name: "whatsapp" },
  { match: "neshan.org", name: "neshan" },
  { match: "balad.ir", name: "balad" },
  { match: "google.", name: "google" },
  { match: "bing.com", name: "bing" },
  { match: "yandex", name: "yandex" },
  { match: "aparat.com", name: "aparat" },
  { match: "rubika", name: "rubika" },
  { match: "eitaa", name: "eitaa" },
]

function sanitize(value: string | null | undefined, max = 40): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim().slice(0, max)
  // فقط حروف مجاز — جلوی تزریق متن به شمارشگر را می‌گیرد
  const safe = trimmed.replace(/[^a-zA-Z0-9_\-.\u0600-\u06FF ]/g, "")
  return safe || undefined
}

function referrerName(): string {
  try {
    if (!document.referrer) return "direct"
    const host = new URL(document.referrer).hostname
    if (host === window.location.hostname) return "internal"
    const hit = REFERRER_MAP.find((item) => host.includes(item.match))
    return hit ? hit.name : host.replace(/^www\./, "").slice(0, 40)
  } catch {
    return "direct"
  }
}

/**
 * منبع را فقط یک‌بار در هر نشست می‌نویسد — تا پیمایش درون‌سایتی منبع اولیه را پاک نکند.
 */
export function captureSource(): VisitSource | null {
  if (typeof window === "undefined") return null
  const existing = readSource()
  const params = new URLSearchParams(window.location.search)
  const utmSource = sanitize(params.get("utm_source"))

  // منبع قبلی فقط وقتی بازنویسی می‌شود که لینک تازه utm داشته باشد
  if (existing && !utmSource) return existing

  const next: VisitSource = {
    source: utmSource ?? referrerName(),
    campaign: sanitize(params.get("utm_campaign")),
    medium: sanitize(params.get("utm_medium")),
    landing: window.location.pathname.slice(0, 120),
  }

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* حالت مرور خصوصی — بی‌سروصدا رد می‌شویم */
  }
  return next
}

export function readSource(): VisitSource | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as VisitSource
    return parsed && typeof parsed.source === "string" ? parsed : null
  } catch {
    return null
  }
}

/**
 * ارسال یک رویداد. هرگز خطا پرتاب نمی‌کند و هرگز جلوی کلیک کاربر را نمی‌گیرد.
 * روی کلیک تماس مهم است که از sendBeacon استفاده شود؛ چون مرورگر بلافاصله به اپ تماس می‌رود.
 */
export function track(event: string, detail?: string): void {
  if (typeof window === "undefined") return
  const src = readSource() ?? captureSource()
  const payload = JSON.stringify({
    event: sanitize(event) ?? "unknown",
    detail: sanitize(detail, 60),
    source: src?.source ?? "direct",
    campaign: src?.campaign,
    path: window.location.pathname.slice(0, 120),
  })

  try {
    if (typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" })
      if (navigator.sendBeacon(EVENT_ENDPOINT, blob)) return
    }
    void fetch(EVENT_ENDPOINT, {
      method: "POST",
      body: payload,
      headers: { "content-type": "application/json" },
      keepalive: true,
    }).catch(() => undefined)
  } catch {
    /* شمارشگر نباید هیچ‌وقت باعث خطای صفحه شود */
  }
}
