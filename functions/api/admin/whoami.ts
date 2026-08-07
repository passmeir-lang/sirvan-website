/**
 * GET /api/admin/whoami — این کاربر کیست؟
 * پنل از این برای نمایش نام کاربر و تشخیص حالت توسعه استفاده می‌کند.
 */

import type { WhoAmIResponse } from "../../../pricing/kv-schema"
import type { PagesContext } from "../../../server/env"
import { requireAdmin } from "../../../server/guard-request"
import { guarded, jsonResponse, methodNotAllowed } from "../../../server/http"

export const onRequest = (context: PagesContext): Promise<Response> =>
  guarded(async () => {
    if (context.request.method.toUpperCase() !== "GET") return methodNotAllowed(["GET"])

    const guard = await requireAdmin(context.request, context.env)
    if (!guard.ok) return guard.response

    const body: WhoAmIResponse = {
      ok: true,
      email: guard.identity.email,
      mode: guard.identity.local ? "development" : "access",
    }
    return jsonResponse(body)
  })
