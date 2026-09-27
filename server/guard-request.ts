/**
 * server/guard-request.ts — دروازه‌بان هر نقطه‌ی مدیریتی
 * ═════════════════════════════════════════════
 * لایه‌ی ۵ محافظت. هیچ نقطه‌ی مدیریتی حق ندارد بدون عبور از اینجا کار کند.
 */

import { verifyAccess } from "./access"
import type { AccessIdentity } from "./access"
import type { Env } from "./env"
import { jsonError } from "./http"

export type AdminGuard =
  { ok: true; identity: AccessIdentity } | { ok: false; response: Response }

export async function requireAdmin(request: Request, env: Env): Promise<AdminGuard> {
  const result = await verifyAccess(request, env)
  if (result.ok) return { ok: true, identity: result.identity }
  if (result.reason === "not_configured")
    return { ok: false, response: jsonError("not_configured") }
  return { ok: false, response: jsonError("unauthorized") }
}
