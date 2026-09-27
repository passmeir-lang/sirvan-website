/**
 * functions/_middleware.ts — لایه‌های ۲ و ۳ محافظت
 * ═════════════════════════════════════════
 * این فایل روی هر درخواستی اجرا می‌شود.
 *
 * لایه‌ی ۲: هدر X-Robots-Tag روی هر پاسخ مدیریتی
 * لایه‌ی ۳: کاربر ناشناس را به صفحه‌ی اول می‌فرستد
 *
 * نکته‌ی طراحی: به کاربر ناشناس ۴۰۱ نمی‌دهیم، چون ۴۰۱ خودش اعتراف است
 * که «اینجا چیزی هست». یک ریدایرکت ساده به صفحه‌ی اول می‌دهیم؛
 * بازدیدکننده‌ی عادی هرگز نمی‌فهمد پنلی وجود دارد.
 */

import { verifyAccess } from "../server/access"
import type { PagesContext } from "../server/env"

const PROTECTED_PAGE_PREFIXES = ["/admin", "/pricing-admin", "/dashboard/pricing"]
const ADMIN_API_PREFIX = "/api/admin"
const NOINDEX = "noindex, nofollow, noarchive, nosnippet"

function matchesPrefix(path: string, prefix: string): boolean {
  return path === prefix || path === prefix + "/" || path.startsWith(prefix + "/")
}

function withPrivateHeaders(response: Response): Response {
  const headers = new Headers(response.headers)
  headers.set("x-robots-tag", NOINDEX)
  headers.set("cache-control", "no-store, no-cache, must-revalidate, max-age=0")
  headers.set("referrer-policy", "no-referrer")
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const path = new URL(context.request.url).pathname

  const isAdminApi = matchesPrefix(path, ADMIN_API_PREFIX)
  const isAdminPage = PROTECTED_PAGE_PREFIXES.some((prefix) =>
    matchesPrefix(path, prefix),
  )

  // مسیرهای عمومی دست‌نخورده رد می‌شوند
  if (!isAdminApi && !isAdminPage) return context.next()

  // نقاط API خودشان احراز هویت می‌کنند (لایه‌ی ۵) — اینجا فقط هدر اضافه می‌کنیم
  if (isAdminApi) {
    return withPrivateHeaders(await context.next())
  }

  // لایه‌ی ۳ — صفحه‌ی مدیریت
  const access = await verifyAccess(context.request, context.env)
  if (!access.ok) {
    return new Response(null, {
      status: 302,
      headers: {
        location: "/",
        "x-robots-tag": NOINDEX,
        "cache-control": "no-store, no-cache, must-revalidate, max-age=0",
        "referrer-policy": "no-referrer",
      },
    })
  }

  return withPrivateHeaders(await context.next())
}
