/**
 * GET /api/geo/route?o=lat,lon&d=lat,lon — مسیر واقعی رانندگی (نشان، بدون ترافیک)
 * ═══════════════════════════════════════════════════════════════════
 * نسخه «بدون ترافیک» عمداً انتخاب شده: مسافت قیمت‌گذاری باید برای یک مسیر
 * ثابت، ثابت بماند و با ترافیک لحظه‌ای بالا و پایین نرود.
 * مستند: https://platform.neshan.org/docs/api/routing-category/noTraffic-routing-api/
 */

import type { PagesContext } from "../../../server/env"
import {
  decodePolyline,
  geoError,
  geoJson,
  mapUpstreamStatus,
  neshanFetch,
  parsePair,
  precheck,
  thinGeometry,
  withEdgeCache,
} from "../../../server/geo"

const TTL = 7 * 24 * 3600

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const blocked = precheck(context.request, context.env)
  if (blocked) return blocked

  const url = new URL(context.request.url)
  const o = parsePair(url.searchParams.get("o"))
  const d = parsePair(url.searchParams.get("d"))
  if (!o || !d) return geoError("bad_request")

  const cacheUrl = `${url.origin}/api/geo/route?o=${o.lat.toFixed(5)},${o.lon.toFixed(5)}&d=${d.lat.toFixed(5)},${d.lon.toFixed(5)}`

  try {
    return await withEdgeCache(cacheUrl, context.waitUntil, async () => {
      const res = await neshanFetch(
        context.env,
        `/v2/direction/no-traffic?type=car&origin=${o.lat},${o.lon}&destination=${d.lat},${d.lon}`,
      )
      if (!res.ok) return geoError(mapUpstreamStatus(res.status))
      const data = (await res.json()) as {
        routes?: Array<{
          legs?: Array<{ distance?: { value?: number }; duration?: { value?: number } }>
          overview_polyline?: { points?: string }
        }>
      }
      const route = data.routes?.[0]
      const legs = route?.legs ?? []
      const distanceMeters = legs.reduce((s, l) => s + (l.distance?.value ?? 0), 0)
      const durationSeconds = legs.reduce((s, l) => s + (l.duration?.value ?? 0), 0)
      if (!distanceMeters) return geoError("upstream")
      const points = route?.overview_polyline?.points
      const geometry = points ? thinGeometry(decodePolyline(points)) : null
      return geoJson(
        { ok: true, provider: "neshan", distanceMeters, durationSeconds, geometry },
        200,
        TTL,
      )
    })
  } catch {
    return geoError("upstream")
  }
}
