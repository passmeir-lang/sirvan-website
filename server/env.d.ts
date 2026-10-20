/**
 * server/env.d.ts — تایپ‌های Cloudflare
 * ══════════════════════════════════
 * عمداً دستی نوشته شده تا پروژه برای کامپایل شدن به بسته‌ی
 * @cloudflare/workers-types وابسته نباشد (آن بسته تایپ‌های سراسری تعریف می‌کند
 * و با lib.dom که Next لازم دارد تداخل پیدا می‌کند).
 *
 * همه‌ی تایپ‌ها export می‌شوند — هیچ تایپ سراسری (global) تعریف نمی‌کنیم.
 */

export interface KVNamespaceGetOptions {
  type?: "text" | "json"
  /** کش لبه بر حسب ثانیه — حداقل مجاز Cloudflare ۶۰ است */
  cacheTtl?: number
}

export interface KVNamespacePutOptions {
  expiration?: number
  expirationTtl?: number
  metadata?: Record<string, unknown> | null
}

export interface KVNamespaceListKey {
  name: string
  expiration?: number
  metadata?: Record<string, unknown>
}

export interface KVNamespaceListResult {
  keys: KVNamespaceListKey[]
  list_complete: boolean
  cursor?: string
}

export interface KVNamespace {
  get(key: string, options?: KVNamespaceGetOptions): Promise<string | null>
  put(key: string, value: string, options?: KVNamespacePutOptions): Promise<void>
  delete(key: string): Promise<void>
  list(options?: {
    prefix?: string
    limit?: number
    cursor?: string
  }): Promise<KVNamespaceListResult>
}

/**
 * متغیرهای محیطی و بایندینگ‌ها.
 *
 * نکته‌ی مهم: PRICING_KV اختیاری تعریف شده است. اگر بایندینگ فراموش شود،
 * کد باید پیام کنترل‌شده بدهد، نه اینکه کرش کند.
 */
export interface Env {
  PRICING_KV?: KVNamespace
  /** Internal Service Binding to sirvan-lead-mailer. Not a URL or secret. */
  LEAD_MAILER?: { fetch(input: Request | string, init?: RequestInit): Promise<Response> }
  /** دامنه‌ی تیم Access، مثلاً sirvan.cloudflareaccess.com */
  ACCESS_TEAM_DOMAIN?: string
  /** Application Audience (AUD) Tag از پنل Cloudflare Access */
  ACCESS_AUD?: string
  /** production | preview | development */
  ENVIRONMENT?: string
  /** فقط روی دستگاه توسعه‌دهنده و فقط همراه ENVIRONMENT=development */
  ALLOW_INSECURE_LOCAL_ADMIN?: string
  /**
   * توکن ربات تلگرام برای اعلام فوری لید (اختیاری).
   * اگر تنظیم نشود، لید فقط در KV ذخیره می‌شود و پنل مدیریت آن را نشان می‌دهد.
   */
  TELEGRAM_BOT_TOKEN?: string
  /** شناسه‌ی گفتگو یا کانال تلگرام که اعلان لید به آن می‌رود */
  TELEGRAM_CHAT_ID?: string
  /** Email sending through Cloudflare or legacy Resend; server-only configuration. */
  /** Base64-encoded 32-byte AES key for encrypted panel notification settings. Server secret only. */
  LEAD_SETTINGS_KEY?: string
  LEAD_EMAIL_TRANSPORT?: "service" | "rest"
  LEAD_EMAIL_PROVIDER?: "cloudflare" | "resend"
  CLOUDFLARE_ACCOUNT_ID?: string
  CLOUDFLARE_EMAIL_TOKEN?: string
  RESEND_API_KEY?: string
  LEAD_EMAIL_FROM?: string
  LEAD_EMAIL_TO?: string
  /**
   * کلید وب‌سرویس نشان (platform.neshan.org) — فقط سمت سرور، در پراکسی ‎/api/geo/*‎.
   * دسترسی‌های لازم کلید: Search، Reverse Geocoding، Direction (no traffic).
   * اگر تعریف نشود، برآوردگر بی‌خطا به Photon / OSRM / برآورد آفلاین برمی‌گردد.
   */
  NESHAN_API_KEY?: string
}

export interface PagesContext {
  request: Request
  env: Env
  params: Record<string, string | string[]>
  data: Record<string, unknown>
  next: (input?: Request | string, init?: RequestInit) => Promise<Response>
  waitUntil: (promise: Promise<unknown>) => void
}

export type PagesFunction = (context: PagesContext) => Response | Promise<Response>
