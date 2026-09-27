/**
 * server/http.ts — پاسخ‌های یکدست HTTP
 * ═════════════════════════════════════
 * هر خطایی که از API بیرون می‌رود از همین جا می‌گذرد تا:
 *   • کد خطای ماشین‌خوان داشته باشد (code)
 *   • پیام فارسی قابل نمایش به مالک داشته باشد (error)
 *   • هرگز جزئیات داخلی (stack trace) لو نرود
 */

import type { ApiErrorCode, ApiFail } from "../pricing/kv-schema"

export const ERROR_STATUS: Record<ApiErrorCode, number> = {
  unauthorized: 401,
  not_configured: 503,
  invalid_json: 400,
  validation_failed: 422,
  conflict: 409,
  not_found: 404,
  kv_unavailable: 503,
  method_not_allowed: 405,
  payload_too_large: 413,
  internal: 500,
}

export const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  unauthorized: "دسترسی مجاز نیست. لطفاً دوباره وارد شوید.",
  not_configured: "سامانه‌ی قیمت هنوز پیکربندی نشده است. با توسعه‌دهنده تماس بگیرید.",
  invalid_json: "داده‌ی ارسالی خوانا نبود.",
  validation_failed: "پیکربندی ایراد دارد و ذخیره نشد.",
  conflict: "این تنظیمات را کاربر دیگری تغییر داده است. نسخه‌ی تازه را بارگذاری کنید.",
  not_found: "مورد درخواستی پیدا نشد.",
  kv_unavailable: "انبار قیمت در دسترس نیست. چند لحظه بعد دوباره تلاش کنید.",
  method_not_allowed: "این روش درخواست پشتیبانی نمی‌شود.",
  payload_too_large: "حجم داده‌ی ارسالی بیش از حد مجاز است.",
  internal: "خطای غیرمنتظره در سرور. دوباره تلاش کنید.",
}

/**
 * هدرهای هر پاسخ خصوصی.
 * لایه‌ی ۲ محافظت: موتورهای جستجو نباید هیچ پاسخ مدیریتی را فهرست کنند.
 * همچنین هیچ کشی نباید داده‌ی مدیریتی را نگه دارد.
 */
export const PRIVATE_HEADERS: Record<string, string> = {
  "cache-control": "no-store, no-cache, must-revalidate, max-age=0",
  "x-robots-tag": "noindex, nofollow, noarchive, nosnippet",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  vary: "Cookie, Cf-Access-Jwt-Assertion",
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...PRIVATE_HEADERS,
      ...(extraHeaders ?? {}),
    },
  })
}

/** خطای استاندارد — detail جایگزین پیام پیش‌فرض می‌شود */
export function jsonError(
  code: ApiErrorCode,
  detail?: string,
  issues?: string[],
  extraHeaders?: Record<string, string>,
): Response {
  const body: ApiFail = {
    ok: false,
    code,
    error: detail ?? ERROR_MESSAGES[code],
    ...(issues && issues.length ? { issues } : {}),
  }
  return jsonResponse(body, ERROR_STATUS[code], extraHeaders)
}

export function methodNotAllowed(allowed: string[]): Response {
  return jsonError("method_not_allowed", undefined, undefined, {
    allow: allowed.join(", "),
  })
}

/**
 * خواندن بدنه‌ی JSON با سقف حجم.
 * اول Content-Length را نگاه می‌کنیم (ارزان) و بعد خود متن را (مطمئن).
 */
export async function readJsonBody<T>(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; value: T } | { ok: false; response: Response }> {
  const declared = Number(request.headers.get("content-length") ?? "0")
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, response: jsonError("payload_too_large") }
  }

  let text: string
  try {
    text = await request.text()
  } catch {
    return { ok: false, response: jsonError("invalid_json") }
  }

  if (text.length > maxBytes) {
    return { ok: false, response: jsonError("payload_too_large") }
  }

  try {
    return { ok: true, value: JSON.parse(text) as T }
  } catch {
    return { ok: false, response: jsonError("invalid_json") }
  }
}

/**
 * لایه‌ی آخر محافظت: هر خطای پیش‌بینی‌نشده‌ای را به پاسخ ۵۰۰ تمیز تبدیل می‌کند.
 * هیچ نقطه‌ی API اجازه‌ی کرش کردن ندارد.
 */
export async function guarded(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run()
  } catch {
    return jsonError("internal")
  }
}
