/**
 * GET /api/geo/reverse?lat=…&lon=… — تبدیل مختصات به آدرس فارسی (نشان Reverse v5)
 * مستند: https://platform.neshan.org/docs/api/search-category/reverse-geocoding/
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

const TTL = 30 * 24 * 3600

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const blocked = precheck(context.request, context.env)
  if (blocked) return blocked

  const url = new URL(context.request.url)
  const p = parseLatLon(url.searchParams.get("lat"), url.searchParams.get("lon"))
  if (!p) return geoError("bad_request")

  // ~۱۱ متر — دقت کافی برای آدرس و کش مؤثر
  const lat = p.lat.toFixed(4)
  const lon = p.lon.toFixed(4)
  const cacheUrl = `${url.origin}/api/geo/reverse?lat=${lat}&lon=${lon}`

  try {
    return await withEdgeCache(cacheUrl, context.waitUntil, async () => {
      const res = await neshanFetch(context.env, `/v5/reverse?lat=${lat}&lng=${lon}`)
      if (!res.ok) return geoError(mapUpstreamStatus(res.status))
      const data = (await res.json()) as {
        status?: string
        formatted_address?: string
        route_name?: string
        neighbourhood?: string
        city?: string
        municipality_zone?: string
      }
      if (data.status && data.status !== "OK") return geoError("upstream")
      const address =
        data.formatted_address?.trim() ||
        [data.route_name, data.neighbourhood, data.city].filter(Boolean).join("، ")
      if (!address) return geoError("upstream")
      return geoJson(
        {
          ok: true,
          provider: "neshan",
          address,
          city: data.city ?? null,
          neighbourhood: data.neighbourhood ?? null,
          municipalityZone: data.municipality_zone ?? null,
        },
        200,
        TTL,
      )
    })
  } catch {
    return geoError("upstream")
  }
}
