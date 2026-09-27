/**
 * POST /api/admin/pricing/restore — بازگرداندن یک نسخه‌ی قبلی
 * ═════════════════════════════════════════════════
 * بدنه: { revision: 12 }  یا  { versionId: "..." }
 *
 * بازگرداندن حذف نیست: محتوای نسخه‌ی قدیمی به عنوان نسخه‌ی جدید ثبت
 * می‌شود، پس خود بازگرداندن هم قابل بازگرداندن است.
 */

import type { RestoreRequest, SaveResponse } from "../../../../pricing/kv-schema"
import type { PagesContext } from "../../../../server/env"
import { requireAdmin } from "../../../../server/guard-request"
import {
  guarded,
  jsonError,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from "../../../../server/http"
import { restoreVersion } from "../../../../server/repository"

const MAX_RESTORE_BODY = 4_096

export const onRequest = (context: PagesContext): Promise<Response> =>
  guarded(async () => {
    if (context.request.method.toUpperCase() !== "POST") return methodNotAllowed(["POST"])

    const guard = await requireAdmin(context.request, context.env)
    if (!guard.ok) return guard.response

    const parsed = await readJsonBody<RestoreRequest>(context.request, MAX_RESTORE_BODY)
    if (!parsed.ok) return parsed.response

    const payload = parsed.value
    const revision = typeof payload?.revision === "number" ? payload.revision : undefined
    const versionId =
      typeof payload?.versionId === "string" ? payload.versionId : undefined

    if (revision === undefined && versionId === undefined) {
      return jsonError("invalid_json", "نسخه‌ی مقصد مشخص نشده است.")
    }

    const outcome = await restoreVersion(context.env, {
      revision,
      versionId,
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
