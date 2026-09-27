/**
 * pricing/remote.ts — تنها پل میان مرورگر و API قیمت
 * ═════════════════════════════════════════════════
 * قاعده: هیچ کامپوننتی مستقیماً fetch نمی‌زند. هر تماسی از اینجا رد می‌شود
 * تا مدیریت خطا و پیام‌های فارسی یکدست باشد.
 *
 * هیچ‌کدام از این توابع throw نمی‌کنند — همیشه RemoteResult برمی‌گردانند.
 * این همان چیزی است که «هرگز کرش نکند» را تضمین می‌کند.
 */

import type {
  AdminConfigResponse,
  ApiErrorCode,
  HistoryResponse,
  PublicConfigResponse,
  SaveResponse,
  VersionDetailResponse,
  WhoAmIResponse,
} from "./kv-schema"
import type { PricingConfig } from "./types"

/** آدرس همه‌ی نقاط API — در یک جا تا تغییرشان ساده باشد */
export const PRICING_API = {
  public: "/api/pricing",
  admin: "/api/admin/pricing",
  history: "/api/admin/pricing/history",
  restore: "/api/admin/pricing/restore",
  whoami: "/api/admin/whoami",
} as const

export type RemoteErrorCode = ApiErrorCode | "network"

export type RemoteError = {
  code: RemoteErrorCode
  message: string
  issues?: string[]
}

export type RemoteResult<T> = { ok: true; value: T } | { ok: false; error: RemoteError }

const NETWORK_MESSAGE = "ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید."
const SHAPE_MESSAGE = "پاسخ سرور قابل خواندن نبود."
const SESSION_MESSAGE = "نشست شما منقضی شده است. صفحه را تازه کنید."

function fail(
  code: RemoteErrorCode,
  message: string,
  issues?: string[],
): RemoteResult<never> {
  return { ok: false, error: { code, message, issues } }
}

/**
 * هسته‌ی مشترک همه‌ی درخواست‌ها.
 * نکته‌ی امنیتی: credentials: "same-origin" لازم است تا کوکی CF_Authorization
 * همراه درخواست برود؛ خود توکن هرگز در جاوااسکریپت خوانده نمی‌شود.
 */
async function request<T>(
  url: string,
  init?: { method?: string; body?: unknown; signal?: AbortSignal },
): Promise<RemoteResult<T>> {
  let response: Response
  try {
    response = await fetch(url, {
      method: init?.method ?? "GET",
      credentials: "same-origin",
      headers:
        init?.body === undefined ? undefined : { "content-type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init?.signal,
    })
  } catch {
    return fail("network", NETWORK_MESSAGE)
  }

  // Cloudflare Access هنگام انقضای نشست، به صفحه‌ی ورود هدایت می‌کند
  if (response.redirected || response.type === "opaqueredirect") {
    return fail("unauthorized", SESSION_MESSAGE)
  }

  if (response.status === 304) {
    return fail("not_found", SHAPE_MESSAGE)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    return response.ok
      ? fail("internal", SHAPE_MESSAGE)
      : fail("network", NETWORK_MESSAGE)
  }

  if (!payload || typeof payload !== "object") return fail("internal", SHAPE_MESSAGE)

  const body = payload as Record<string, unknown>

  if (response.ok && body.ok === true) return { ok: true, value: body as T }

  const code = typeof body.code === "string" ? (body.code as RemoteErrorCode) : "internal"
  const message = typeof body.error === "string" ? body.error : SHAPE_MESSAGE
  const issues = Array.isArray(body.issues) ? (body.issues as string[]) : undefined
  return fail(code, message, issues)
}

/* ═════ عمومی (بدون احراز هویت) ═════════════════════════════ */

/** قیمت زنده برای کل سایت */
export function fetchPublicConfig(
  signal?: AbortSignal,
): Promise<RemoteResult<PublicConfigResponse>> {
  return request<PublicConfigResponse>(PRICING_API.public, { signal })
}

/* ═════ مدیریتی (پشت Cloudflare Access) ════════════════════════ */

export function fetchWhoAmI(): Promise<RemoteResult<WhoAmIResponse>> {
  return request<WhoAmIResponse>(PRICING_API.whoami)
}

export function fetchAdminConfig(): Promise<RemoteResult<AdminConfigResponse>> {
  return request<AdminConfigResponse>(PRICING_API.admin)
}

export function saveRemoteConfig(input: {
  config: PricingConfig
  summary?: string
  section?: string
  baseRevision?: number
}): Promise<RemoteResult<SaveResponse>> {
  return request<SaveResponse>(PRICING_API.admin, { method: "PUT", body: input })
}

export function fetchHistory(limit?: number): Promise<RemoteResult<HistoryResponse>> {
  const url = limit ? `${PRICING_API.history}?limit=${limit}` : PRICING_API.history
  return request<HistoryResponse>(url)
}

export function fetchVersionDetail(
  revision: number,
): Promise<RemoteResult<VersionDetailResponse>> {
  return request<VersionDetailResponse>(`${PRICING_API.history}?revision=${revision}`)
}

export function restoreRemote(input: {
  revision?: number
  versionId?: string
}): Promise<RemoteResult<SaveResponse>> {
  return request<SaveResponse>(PRICING_API.restore, { method: "POST", body: input })
}
