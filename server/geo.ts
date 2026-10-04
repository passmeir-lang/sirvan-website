/**
 * server/geo.ts — پراکسی امن سرویس‌های نقشه نشان (Neshan)
 * ═══════════════════════════════════════════════════════════
 * چرا پراکسی؟
 *   کلید وب‌سرویس نشان (Api-Key) در هدر درخواست فرستاده می‌شود. اگر از مرورگر
 *   صدا زده شود، کلید در ابزار توسعه مرورگر دیده و سوءاستفاده می‌شود و هزینه
 *   «پرداخت به‌ازای مصرف» حساب مالک را می‌سوزاند. پس فقط این تابع سمت سرور
 *   (Cloudflare Pages Functions — در پلن رایگان موجود) کلید را می‌بیند.
 *
 * محافظت‌ها:
 *   • کلید فقط از env.NESHAN_API_KEY خوانده می‌شود؛ بدون آن ۵۰۳ (کلاینت به
 *     سرویس‌دهنده بعدی می‌رود و چیزی خراب نمی‌شود).
 *   • فقط GET، فقط درخواست هم‌مبدأ (Origin/Referer همین دامنه).
 *   • فقط مختصات داخل محدوده ایران؛ طول عبارت جست‌وجو محدود.
 *   • کش لبه Cloudflare (Cache API) — مسیر و آدرس تکراری دوباره هزینه ندارد.
 */

import type { Env } from "./env"

export const NESHAN_BASE = "https://api.neshan.org"

/** محدوده ایران با کمی حاشیه */
export const IRAN_BOUNDS = { minLat: 24.5, maxLat: 40.2, minLon: 43.5, maxLon: 63.8 }

export type GeoProxyError =
  "not_configured" | "forbidden" | "bad_request" | "upstream" | "rate_limited" | "method"

const STATUS: Record<GeoProxyError, number> = {
  not_configured: 503,
  forbidden: 403,
  bad_request: 400,
  upstream: 502,
  rate_limited: 429,
  method: 405,
}

export function geoJson(body: unknown, status = 200, maxAgeSeconds = 0): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
      "cache-control":
        status === 200 && maxAgeSeconds > 0
          ? `public, max-age=${Math.min(maxAgeSeconds, 3600)}, s-maxage=${maxAgeSeconds}`
          : "no-store",
    },
  })
}

export function geoError(code: GeoProxyError): Response {
  return geoJson({ ok: false, code }, STATUS[code])
}

/** درخواست از همین سایت آمده است؟ (مرورگرها Origin یا Referer را می‌فرستند) */
export function isSameOrigin(request: Request): boolean {
  const host = new URL(request.url).host
  const origin = request.headers.get("origin")
  const referer = request.headers.get("referer")
  const source = origin ?? referer
  if (!source) return false
  try {
    return new URL(source).host === host
  } catch {
    return false
  }
}

export function parseLatLon(
  lat: unknown,
  lon: unknown,
): { lat: number; lon: number } | null {
  const la = Number(lat)
  const lo = Number(lon)
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return null
  if (la < IRAN_BOUNDS.minLat || la > IRAN_BOUNDS.maxLat) return null
  if (lo < IRAN_BOUNDS.minLon || lo > IRAN_BOUNDS.maxLon) return null
  return { lat: Math.round(la * 1e6) / 1e6, lon: Math.round(lo * 1e6) / 1e6 }
}

/** «35.7,51.4» ← {lat, lon} */
export function parsePair(value: string | null): { lat: number; lon: number } | null {
  if (!value) return null
  const [lat, lon] = value.split(",")
  return parseLatLon(lat, lon)
}

/** پیش‌شرط‌های مشترک همه نقاط پراکسی */
export function precheck(request: Request, env: Env): Response | null {
  const method = request.method.toUpperCase()
  if (method !== "GET") return geoError("method")
  if (!env.NESHAN_API_KEY) return geoError("not_configured")
  if (!isSameOrigin(request)) return geoError("forbidden")
  return null
}

type EdgeCache = {
  match(request: Request): Promise<Response | undefined>
  put(request: Request, response: Response): Promise<void>
}

function edgeCache(): EdgeCache | null {
  const c = (globalThis as unknown as { caches?: { default?: EdgeCache } }).caches
  return c?.default ?? null
}

/**
 * اجرای یک درخواست با کش لبه. کلید کش فقط آدرس عمومی است (بدون کلید API).
 */
export async function withEdgeCache(
  cacheUrl: string,
  waitUntil: (p: Promise<unknown>) => void,
  produce: () => Promise<Response>,
): Promise<Response> {
  const cache = edgeCache()
  const key = new Request(cacheUrl, { method: "GET" })
  if (cache) {
    const hit = await cache.match(key)
    if (hit) return hit
  }
  const response = await produce()
  if (cache && response.status === 200) {
    waitUntil(cache.put(key, response.clone()))
  }
  return response
}

/** فراخوانی وب‌سرویس نشان با کلید سمت سرور */
export async function neshanFetch(env: Env, path: string): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)
  try {
    return await fetch(`${NESHAN_BASE}${path}`, {
      headers: { "Api-Key": env.NESHAN_API_KEY ?? "", accept: "application/json" },
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timer)
  }
}

/** نگاشت کد خطای نشان به خطای پراکسی */
export function mapUpstreamStatus(status: number): GeoProxyError {
  if (status === 481 || status === 482 || status === 429) return "rate_limited"
  if (status === 480 || status === 483 || status === 484 || status === 485)
    return "not_configured"
  if (status === 400 || status === 470) return "bad_request"
  return "upstream"
}

/**
 * رمزگشایی polyline کدشده (الگوریتم Google، دقت ۵ رقم) — خروجی [lon, lat] مطابق GeoJSON.
 */
export function decodePolyline(encoded: string, precision = 5): Array<[number, number]> {
  const factor = 10 ** precision
  const coords: Array<[number, number]> = []
  let index = 0
  let lat = 0
  let lon = 0
  while (index < encoded.length) {
    let result = 0
    let shift = 0
    let byte: number
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20 && index < encoded.length)
    lat += result & 1 ? ~(result >> 1) : result >> 1
    result = 0
    shift = 0
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20 && index < encoded.length)
    lon += result & 1 ? ~(result >> 1) : result >> 1
    coords.push([lon / factor, lat / factor])
  }
  return coords
}

/** کاهش نقاط مسیر برای پاسخ سبک‌تر (حداکثر ~۶۰۰ نقطه) */
export function thinGeometry(
  coords: Array<[number, number]>,
  max = 600,
): Array<[number, number]> {
  if (coords.length <= max) return coords
  const step = Math.ceil(coords.length / max)
  const out = coords.filter((_, i) => i % step === 0)
  const last = coords[coords.length - 1]
  if (out[out.length - 1] !== last) out.push(last)
  return out
}
