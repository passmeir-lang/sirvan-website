/**
 * /api/admin/pricing — قلب پنل مدیریت
 * ═════════════════════════════════
 * GET → پیکربندی فعلی همراه فراداده
 * PUT → ذخیره‌ی پیکربندی جدید (یک نسخه‌ی تازه می‌سازد)
 *
 * هر دو از دروازه‌بان احراز هویت می‌گذرند (لایه‌ی ۵).
 */

import { MAX_CONFIG_BYTES } from "../../../../pricing/kv-schema"
import type {
  AdminConfigResponse,
  SaveRequest,
  SaveResponse,
} from "../../../../pricing/kv-schema"
import type { PagesContext } from "../../../../server/env"
import { requireAdmin } from "../../../../server/guard-request"
import {
  guarded,
  jsonError,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from "../../../../server/http"
import { readEnvelope, readHistory, saveConfig } from "../../../../server/repository"

export const onRequest = (context: PagesContext): Promise<Response> =>
  guarded(async () => {
    const method = context.request.method.toUpperCase()
    if (method !== "GET" && method !== "PUT") return methodNotAllowed(["GET", "PUT"])

    const guard = await requireAdmin(context.request, context.env)
    if (!guard.ok) return guard.response

    if (method === "GET") {
      const { envelope, source } = await readEnvelope(context.env)
      const history = await readHistory(context.env)
      const body: AdminConfigResponse = {
        ok: true,
        source,
        revision: envelope.revision,
        updatedAt: envelope.updatedAt,
        updatedBy: envelope.updatedBy,
        summary: envelope.summary,
        section: envelope.section,
        historyCount: history.length,
        config: envelope.config,
      }
      return jsonResponse(body)
    }

    const parsed = await readJsonBody<SaveRequest>(context.request, MAX_CONFIG_BYTES)
    if (!parsed.ok) return parsed.response

    const payload = parsed.value
    if (!payload || typeof payload !== "object" || payload.config === undefined) {
      return jsonError("invalid_json", "پیکربندی در درخواست وجود ندارد.")
    }

    const outcome = await saveConfig(context.env, {
      config: payload.config,
      summary: typeof payload.summary === "string" ? payload.summary : undefined,
      section: typeof payload.section === "string" ? payload.section : undefined,
      baseRevision:
        typeof payload.baseRevision === "number" ? payload.baseRevision : undefined,
      actor: guard.identity.email,
    })

    if (!outcome.ok) return jsonError(outcome.code, outcome.message, outcome.issues)

    const body: SaveResponse = {
      ok: true,
      revision: outcome.value.envelope.revision,
      updatedAt: outcome.value.envelope.updatedAt,
      updatedBy: outcome.value.envelope.updatedBy,
      summary: outcome.value.envelope.summary,
      diff: outcome.value.diff,
      config: outcome.value.envelope.config,
      warnings: outcome.value.warnings,
    }
    return jsonResponse(body)
  })
