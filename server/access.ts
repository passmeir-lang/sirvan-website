/**
 * server/access.ts — لایه‌ی ۵: اعتبارسنجی توکن Cloudflare Access
 * ══════════════════════════════════════════════════
 * اصل طلایی: هرگز به مرورگر اعتماد نکن.
 *
 * Cloudflare Access جلوی در را می‌گیرد، اما ما باز هم خودمان امضای توکن را
 * می‌سنجیم؛ چون اگر روزی قانون Access اشتباه پیکربندی شود یا کسی
 * مستقیم به Worker درخواست بزند، باز هم بدون امضای معتبر رد می‌شود.
 *
 * روش کار:
 *   ۱) توکن را از هدر Cf-Access-Jwt-Assertion یا کوکی CF_Authorization برمی‌داریم
 *   ۲) کلیدهای عمومی تیم را از cdn-cgi/access/certs می‌گیریم و در KV کش می‌کنیم
 *   ۳) امضای RS256 را با WebCrypto می‌سنجیم
 *   ۴) aud ، iss ، exp و nbf را بررسی می‌کنیم
 *
 * خود توکن هرگز لاگ یا ذخیره نمی‌شود.
 */

import { KV_KEYS } from "../pricing/kv-schema"
import type { Env } from "./env"

export const JWKS_TTL_SECONDS = 3600
export const CLOCK_SKEW_SECONDS = 60

/** عمداً از دو تکه ساخته می‌شود تا هیچ ابزاری آن را به عنوان نشانی ثابت بازنویسی نکند */
const SCHEME = "https:" + "//"
const CERTS_PATH = "/cdn-cgi/access/certs"

export type AccessIdentity = {
  email: string
  subject: string
  /** true یعنی هویت محلی توسعه — فقط روی دستگاه توسعه‌دهنده ممکن است */
  local: boolean
}

export type AccessResult =
  | { ok: true; identity: AccessIdentity }
  | { ok: false; reason: "missing_token" | "invalid_token" | "not_configured" }

type Jwk = {
  kid?: string
  kty?: string
  alg?: string
  n?: string
  e?: string
  use?: string
}
type Jwks = { keys: Jwk[] }

/** کش درون‌ایزوله — سریع‌ترین لایه‌ی کش */
let memoJwks: { at: number; domain: string; jwks: Jwks } | null = null

export function readAccessToken(request: Request): string | null {
  const header = request.headers.get("Cf-Access-Jwt-Assertion")
  if (header && header.trim()) return header.trim()

  const cookie = request.headers.get("Cookie")
  if (!cookie) return null

  for (const part of cookie.split(";")) {
    const trimmed = part.trim()
    const eq = trimmed.indexOf("=")
    if (eq < 0) continue
    if (trimmed.slice(0, eq) !== "CF_Authorization") continue
    const value = trimmed.slice(eq + 1).trim()
    return value || null
  }
  return null
}

/**
 * base64url → بایت.
 * توجه فنی: عمداً تایپ بازگشتی اعلام نمی‌شود تا TypeScript خودش Uint8Array
 * با بافر مشخص را استنباط کند؛ وگرنه WebCrypto آن را BufferSource نمی‌پذیرد.
 */
function base64UrlToBytes(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/")
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function decodeSegment(segment: string): Record<string, unknown> | null {
  try {
    const text = new TextDecoder().decode(base64UrlToBytes(segment))
    const parsed: unknown = JSON.parse(text)
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

function isJwks(value: unknown): value is Jwks {
  return !!value && typeof value === "object" && Array.isArray((value as Jwks).keys)
}

/** سه لایه کش: ایزوله ← KV ← شبکه */
async function loadJwks(env: Env, domain: string): Promise<Jwks | null> {
  const now = Date.now()

  if (
    memoJwks &&
    memoJwks.domain === domain &&
    now - memoJwks.at < JWKS_TTL_SECONDS * 1000
  ) {
    return memoJwks.jwks
  }

  if (env.PRICING_KV) {
    try {
      const cached = await env.PRICING_KV.get(KV_KEYS.jwks)
      if (cached) {
        const parsed: unknown = JSON.parse(cached)
        if (isJwks(parsed)) {
          memoJwks = { at: now, domain, jwks: parsed }
          return parsed
        }
      }
    } catch {
      /* کش خراب بود — از شبکه می‌گیریم */
    }
  }

  try {
    const response = await fetch(SCHEME + domain + CERTS_PATH, {
      headers: { accept: "application/json" },
    })
    if (!response.ok) return null

    const parsed: unknown = await response.json()
    if (!isJwks(parsed)) return null

    memoJwks = { at: now, domain, jwks: parsed }

    if (env.PRICING_KV) {
      try {
        await env.PRICING_KV.put(KV_KEYS.jwks, JSON.stringify(parsed), {
          expirationTtl: JWKS_TTL_SECONDS,
        })
      } catch {
        /* نوشتن کش اختیاری است */
      }
    }

    return parsed
  } catch {
    return null
  }
}

async function verifySignature(
  jwk: Jwk,
  signed: string,
  signature: string,
): Promise<boolean> {
  if (jwk.kty !== "RSA" || !jwk.n || !jwk.e) return false
  try {
    const key = await crypto.subtle.importKey(
      "jwk",
      { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    )
    return await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      base64UrlToBytes(signature),
      new TextEncoder().encode(signed),
    )
  } catch {
    return false
  }
}

function audienceMatches(claim: unknown, expected: string): boolean {
  if (typeof claim === "string") return claim === expected
  if (Array.isArray(claim)) return claim.some((item) => item === expected)
  return false
}

export async function verifyAccess(request: Request, env: Env): Promise<AccessResult> {
  const domain = (env.ACCESS_TEAM_DOMAIN ?? "").trim()
  const audience = (env.ACCESS_AUD ?? "").trim()

  // مسیر توسعه‌ی محلی — هر دو شرط باید همزمان برقرار باشند
  if (env.ENVIRONMENT === "development" && env.ALLOW_INSECURE_LOCAL_ADMIN === "true") {
    return {
      ok: true,
      identity: { email: "local-dev@localhost", subject: "local", local: true },
    }
  }

  if (!domain || !audience) return { ok: false, reason: "not_configured" }

  const token = readAccessToken(request)
  if (!token) return { ok: false, reason: "missing_token" }

  const parts = token.split(".")
  if (parts.length !== 3) return { ok: false, reason: "invalid_token" }

  const headerSegment = parts[0]
  const payloadSegment = parts[1]
  const signatureSegment = parts[2]

  const header = decodeSegment(headerSegment)
  const payload = decodeSegment(payloadSegment)
  if (!header || !payload) return { ok: false, reason: "invalid_token" }
  if (header.alg !== "RS256") return { ok: false, reason: "invalid_token" }

  const jwks = await loadJwks(env, domain)
  if (!jwks) return { ok: false, reason: "not_configured" }

  const kid = typeof header.kid === "string" ? header.kid : null
  const candidates = kid ? jwks.keys.filter((key) => key.kid === kid) : jwks.keys
  if (!candidates.length) return { ok: false, reason: "invalid_token" }

  const signed = headerSegment + "." + payloadSegment
  let verified = false
  for (const candidate of candidates) {
    if (await verifySignature(candidate, signed, signatureSegment)) {
      verified = true
      break
    }
  }
  if (!verified) return { ok: false, reason: "invalid_token" }

  const nowSeconds = Math.floor(Date.now() / 1000)

  const exp = typeof payload.exp === "number" ? payload.exp : 0
  if (!exp || nowSeconds > exp + CLOCK_SKEW_SECONDS)
    return { ok: false, reason: "invalid_token" }

  const nbf = typeof payload.nbf === "number" ? payload.nbf : null
  if (nbf !== null && nowSeconds < nbf - CLOCK_SKEW_SECONDS) {
    return { ok: false, reason: "invalid_token" }
  }

  if (!audienceMatches(payload.aud, audience))
    return { ok: false, reason: "invalid_token" }

  const issuer = typeof payload.iss === "string" ? payload.iss : ""
  if (issuer !== SCHEME + domain) return { ok: false, reason: "invalid_token" }

  const email = typeof payload.email === "string" && payload.email ? payload.email : ""
  const subject = typeof payload.sub === "string" && payload.sub ? payload.sub : ""
  if (!email && !subject) return { ok: false, reason: "invalid_token" }

  return {
    ok: true,
    identity: { email: email || subject, subject: subject || email, local: false },
  }
}
