/**
 * GET /api/admin/pricing/history — تاریخچه‌ی تغییرات
 * ═════════════════════════════════════════════
 * بدون پارامتر      → فهرست نسخه‌ها (حداکثر ۱۰۰ تای آخر)
 * با ?limit=20      → فقط ۲۰ تای آخر
 * با ?revision=12   → جزئیات و تفاوت‌های همان نسخه
 */

import { MAX_VERSIONS } from "../../../../pricing/kv-schema"
import type {
  HistoryResponse,
  VersionDetailResponse,
} from "../../../../pricing/kv-schema"
import type { PagesContext } from "../../../../server/env"
import { requireAdmin } from "../../../../server/guard-request"
import {
  guarded,
  jsonError,
  jsonResponse,
  methodNotAllowed,
} from "../../../../server/http"
import { readHistory, readVersion } from "../../../../server/repository"

export const onRequest = (context: PagesContext): Promise<Response> =>
  guarded(async () => {
    if (context.request.method.toUpperCase() !== "GET") return methodNotAllowed(["GET"])

    const guard = await requireAdmin(context.request, context.env)
    if (!guard.ok) return guard.response

    const params = new URL(context.request.url).searchParams

    const revisionParam = params.get("revision")
    if (revisionParam !== null) {
      const revision = Number(revisionParam)
      if (!Number.isFinite(revision) || revision <= 0) {
        return jsonError("not_found", "شماره‌ی نسخه معتبر نیست.")
      }

      const record = await readVersion(context.env, revision)
      if (!record) return jsonError("not_found")

      const body: VersionDetailResponse = {
        ok: true,
        version: {
          id: record.id,
          revision: record.revision,
          at: record.at,
          by: record.by,
          summary: record.summary,
          section: record.section,
          diffCount: record.diffCount,
          rollbackTarget: record.rollbackTarget,
        },
        diff: Array.isArray(record.diff) ? record.diff : [],
      }
      return jsonResponse(body)
    }

    const all = await readHistory(context.env)
    const limitParam = Number(params.get("limit") ?? "0")
    const limit =
      Number.isFinite(limitParam) && limitParam > 0
        ? Math.min(limitParam, MAX_VERSIONS)
        : 0

    const body: HistoryResponse = {
      ok: true,
      total: all.length,
      max: MAX_VERSIONS,
      versions: limit ? all.slice(0, limit) : all,
    }
    return jsonResponse(body)
  })
