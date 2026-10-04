/**
 * GET /api/geo/search?q=…&lat=…&lon=… — جست‌وجوی آدرس فارسی (نشان Search v3)
 * مستند: https://platform.neshan.org/docs/api/search-category/search/
 */

import type { PagesContext } from "../../../server/env"
import {
  geoError,
  geoJson,
  mapUpstreamStatus,
  neshanFetch,
  parseLatLon,
  precheck,
  withEdgeCache,
} from "../../../server/geo"

const TTL = 24 * 3600
const MAX_TERM = 120

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const blocked = precheck(context.request, context.env)
  if (blocked) return blocked

  const url = new URL(context.request.url)
  const term = (url.searchParams.get("q") ?? "").trim().slice(0, MAX_TERM)
  if (term.length < 2) return geoError("bad_request")
  const center = parseLatLon(
    url.searchParams.get("lat"),
    url.searchParams.get("lon"),
  ) ?? {
    lat: 35.6892,
    lon: 51.389,
  }

  // مرکز تا ~۱ کیلومتر گرد می‌شود تا کش لبه مؤثر باشد
  const cLat = center.lat.toFixed(2)
  const cLon = center.lon.toFixed(2)
  const cacheUrl = `${url.origin}/api/geo/search?q=${encodeURIComponent(term)}&lat=${cLat}&lon=${cLon}`

  try {
    return await withEdgeCache(cacheUrl, context.waitUntil, async () => {
      const q = JSON.stringify({
        term,
        center: { latitude: Number(cLat), longitude: Number(cLon) },
      })
      const res = await neshanFetch(context.env, `/v3/search?q=${encodeURIComponent(q)}`)
      if (!res.ok) return geoError(mapUpstreamStatus(res.status))
      const data = (await res.json()) as {
        items?: Array<{
          title?: string
          address?: string
          neighbourhood?: string
          region?: string
          type?: string
          location?: { x?: number; y?: number }
        }>
      }
      const items = (data.items ?? [])
        .filter(
          (it) =>
            it.title &&
            Number.isFinite(it.location?.x) &&
            Number.isFinite(it.location?.y),
        )
        .slice(0, 8)
        .map((it, i) => ({
          id: `ns-${i}-${it.location!.y!.toFixed(5)},${it.location!.x!.toFixed(5)}`,
          name: it.title!,
          detail: [it.address, it.region].filter(Boolean).join(" — ") || undefined,
          lat: it.location!.y!,
          lon: it.location!.x!,
        }))
      return geoJson({ ok: true, provider: "neshan", items }, 200, TTL)
    })
  } catch {
    return geoError("upstream")
  }
}
