/**
 * server/repository.ts — تنها لایه‌ای که با Cloudflare KV حرف می‌زند
 * ═════════════════════════════════════════════════
 * دو تضمین اصلی:
 *   ۱) خواندن هرگز خطا پرتاب نمی‌کند. اگر KV نباشد یا داده خراب باشد،
 *      پیش‌فرض‌های defaults.ts برمی‌گردد. سایت هرگز نمی‌ایستد.
 *   ۲) نوشتن فقط پس از عبور از دروازه‌بان انجام می‌شود. حتی اگر تماس‌گیرنده
 *      فراموش کند، همین فایل دوباره اعتبارسنجی می‌کند.
 *
 * ترتیب نوشتن (مهم):
 *   ۱. عکس نسخه   → pricing:version:N
 *   ۲. پیکربندی فعلی → pricing:current      ◀ تا اینجا حیاتی، شکست = خطا
 *   ۳. تاریخچه و فراداده                    ◀ جانبی، شکست = فقط هشدار
 * یعنی هرگز نسخه‌ای در تاریخچه ثبت نمی‌شود که عکسش وجود نداشته باشد.
 */

import { createDefaultConfig } from "../pricing/defaults"
import { diffConfigs, summarizeDiff } from "../pricing/diff"
import {
  ENVELOPE_VERSION,
  KV_KEYS,
  MAX_CONFIG_BYTES,
  MAX_VERSIONS,
  versionKey,
} from "../pricing/kv-schema"
import type {
  ConfigEnvelope,
  ConfigMeta,
  DiffEntry,
  VersionMeta,
  VersionRecord,
} from "../pricing/kv-schema"
import { guardPricingConfig } from "../pricing/schema-guard"
import type { PricingConfig } from "../pricing/types"
import type { Env, KVNamespace } from "./env"

const SYSTEM_ACTOR = "سامانه"
const SEED_SUMMARY = "مقادیر پیش‌فرض کارخانه"
const WHOLE_CONFIG = "کل پیکربندی"
const HISTORY_SECTION = "تاریخچه"
const RESTORE_PREFIX = "بازگردانی به نسخه "
const TOO_LARGE = "حجم پیکربندی بیش از حد مجاز است."
const WRITE_FAILED = "نوشتن در انبار قیمت ناموفق بود."

export type RepoFailureCode =
  | "not_configured"
  | "kv_unavailable"
  | "validation_failed"
  | "payload_too_large"
  | "conflict"
  | "not_found"
  | "internal"

export type RepoOutcome<T> =
  | { ok: true; value: T }
  | { ok: false; code: RepoFailureCode; message?: string; issues?: string[] }

export type SaveOutcome = {
  envelope: ConfigEnvelope
  diff: DiffEntry[]
  warnings: string[]
  version: VersionMeta
}

function newId(): string {
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8)
}

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length
}

/** پاکت کارخانه — revision صفر یعنی هنوز هیچ ذخیره‌ای انجام نشده */
export function defaultEnvelope(): ConfigEnvelope {
  const config = createDefaultConfig()
  return {
    envelopeVersion: ENVELOPE_VERSION,
    revision: 0,
    updatedAt: config.updatedAt,
    updatedBy: SYSTEM_ACTOR,
    summary: SEED_SUMMARY,
    section: WHOLE_CONFIG,
    config,
  }
}

function isEnvelope(value: unknown): value is ConfigEnvelope {
  if (!value || typeof value !== "object") return false
  const candidate = value as Partial<ConfigEnvelope>
  return (
    typeof candidate.revision === "number" &&
    !!candidate.config &&
    typeof candidate.config === "object"
  )
}

async function readJson<T>(
  kv: KVNamespace,
  key: string,
  cacheTtl?: number,
): Promise<T | null> {
  try {
    const raw = await kv.get(key, cacheTtl ? { cacheTtl } : undefined)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

/* ═════ خواندن — هرگز خطا پرتاب نمی‌کند ════════════════════ */

export type EnvelopeRead = { envelope: ConfigEnvelope; source: "kv" | "defaults" }

/** زنجیره‌ی اطمینان: KV ← اگر نبود یا خراب بود ← defaults.ts */
export async function readEnvelope(env: Env, cacheTtl?: number): Promise<EnvelopeRead> {
  if (!env.PRICING_KV) return { envelope: defaultEnvelope(), source: "defaults" }

  const stored = await readJson<unknown>(env.PRICING_KV, KV_KEYS.current, cacheTtl)
  if (!isEnvelope(stored)) return { envelope: defaultEnvelope(), source: "defaults" }

  // داده‌ی ذخیره‌شده هم باید اعتبارسنجی شود — ممکن است دستی دستکاری شده باشد
  const guard = guardPricingConfig(stored.config)
  if (!guard.ok) return { envelope: defaultEnvelope(), source: "defaults" }

  return {
    envelope: {
      envelopeVersion:
        typeof stored.envelopeVersion === "number"
          ? stored.envelopeVersion
          : ENVELOPE_VERSION,
      revision: stored.revision,
      updatedAt:
        typeof stored.updatedAt === "string" ? stored.updatedAt : guard.config.updatedAt,
      updatedBy: typeof stored.updatedBy === "string" ? stored.updatedBy : SYSTEM_ACTOR,
      summary: typeof stored.summary === "string" ? stored.summary : "",
      section: typeof stored.section === "string" ? stored.section : WHOLE_CONFIG,
      config: guard.config,
    },
    source: "kv",
  }
}

/** میانبر راحت برای نقاط فقط‌خواندنی */
export async function loadConfig(env: Env, cacheTtl?: number): Promise<EnvelopeRead> {
  return readEnvelope(env, cacheTtl)
}

export async function readHistory(env: Env, limit?: number): Promise<VersionMeta[]> {
  if (!env.PRICING_KV) return []
  const stored = await readJson<VersionMeta[]>(env.PRICING_KV, KV_KEYS.history)
  if (!Array.isArray(stored)) return []
  const clean = stored.filter((item) => item && typeof item.revision === "number")
  return typeof limit === "number" && limit > 0 ? clean.slice(0, limit) : clean
}

export async function readVersion(
  env: Env,
  revision: number,
): Promise<VersionRecord | null> {
  if (!env.PRICING_KV) return null
  const stored = await readJson<VersionRecord>(env.PRICING_KV, versionKey(revision))
  if (!stored || typeof stored.revision !== "number") return null
  return stored
}

export async function readMeta(env: Env): Promise<ConfigMeta> {
  const { envelope } = await readEnvelope(env)
  const history = await readHistory(env)
  return {
    envelopeVersion: envelope.envelopeVersion,
    revision: envelope.revision,
    updatedAt: envelope.updatedAt,
    updatedBy: envelope.updatedBy,
    summary: envelope.summary,
    section: envelope.section,
    historyCount: history.length,
  }
}

/* ═════ نوشتن ══════════════════════════════════════════ */

type CommitInput = {
  kv: KVNamespace
  previous: ConfigEnvelope
  nextConfig: PricingConfig
  actor: string
  summary: string
  section: string
  warnings: string[]
  rollbackTarget: number | null
}

/** هسته‌ی مشترک ذخیره و بازگرداندن — هر دو رو‌به‌جلو نسخه می‌سازند */
async function commit(input: CommitInput): Promise<RepoOutcome<SaveOutcome>> {
  const { kv, previous, nextConfig, actor, section, warnings, rollbackTarget } = input

  const at = new Date().toISOString()
  const revision = previous.revision + 1
  const config: PricingConfig = { ...nextConfig, updatedAt: at }
  const diff = diffConfigs(previous.config, config)
  const summary = input.summary.trim() || summarizeDiff(diff)

  const envelope: ConfigEnvelope = {
    envelopeVersion: ENVELOPE_VERSION,
    revision,
    updatedAt: at,
    updatedBy: actor,
    summary,
    section,
    config,
  }

  const meta: VersionMeta = {
    id: newId(),
    revision,
    at,
    by: actor,
    summary,
    section,
    diffCount: diff.length,
    rollbackTarget,
  }

  const record: VersionRecord = { ...meta, diff, config }

  const envelopeText = JSON.stringify(envelope)
  const recordText = JSON.stringify(record)
  if (
    byteLength(envelopeText) > MAX_CONFIG_BYTES ||
    byteLength(recordText) > MAX_CONFIG_BYTES
  ) {
    return { ok: false, code: "payload_too_large", message: TOO_LARGE }
  }

  // ══ مرحله‌ی حیاتی: اول عکس، بعد پیکربندی فعلی ══
  try {
    await kv.put(versionKey(revision), recordText)
    await kv.put(KV_KEYS.current, envelopeText)
  } catch {
    return { ok: false, code: "kv_unavailable", message: WRITE_FAILED }
  }

  // ══ مرحله‌ی جانبی: تاریخچه و فراداده — شکستشان قیمت را خراب نمی‌کند ══
  const sideWarnings = [...warnings]
  let pruned: number[] = []

  try {
    const previousHistory = await readJson<VersionMeta[]>(kv, KV_KEYS.history)
    const list = Array.isArray(previousHistory) ? previousHistory : []
    const nextHistory = [meta, ...list].slice(0, MAX_VERSIONS)
    pruned = [meta, ...list].slice(MAX_VERSIONS).map((item) => item.revision)

    await kv.put(KV_KEYS.history, JSON.stringify(nextHistory))

    const nextMeta: ConfigMeta = {
      envelopeVersion: ENVELOPE_VERSION,
      revision,
      updatedAt: at,
      updatedBy: actor,
      summary,
      section,
      historyCount: nextHistory.length,
    }
    await kv.put(KV_KEYS.meta, JSON.stringify(nextMeta))
  } catch {
    sideWarnings.push("قیمت‌ها ذخیره شد، اما ثبت در تاریخچه کامل نشد.")
  }

  // پاک‌سازی عکس‌های خارج از ۱۰۰ نسخه‌ی آخر — کاملاً اختیاری
  for (const old of pruned) {
    try {
      await kv.delete(versionKey(old))
    } catch {
      /* مهم نیست — کلید اضافی ضرری ندارد */
    }
  }

  return { ok: true, value: { envelope, diff, warnings: sideWarnings, version: meta } }
}

export type SaveInput = {
  config: unknown
  summary?: string
  section?: string
  baseRevision?: number
  actor: string
}

export async function saveConfig(
  env: Env,
  input: SaveInput,
): Promise<RepoOutcome<SaveOutcome>> {
  if (!env.PRICING_KV) return { ok: false, code: "not_configured" }

  // دروازه‌بان سرور — هیچ پیکربندی نامعتبری از اینجا رد نمی‌شود
  const guard = guardPricingConfig(input.config)
  if (!guard.ok) return { ok: false, code: "validation_failed", issues: guard.errors }

  const current = await readEnvelope(env)

  // تشخیص تداخل: کاربر روی نسخه‌ی قدیمی کار می‌کرده
  if (
    typeof input.baseRevision === "number" &&
    input.baseRevision !== current.envelope.revision
  ) {
    return { ok: false, code: "conflict" }
  }

  return commit({
    kv: env.PRICING_KV,
    previous: current.envelope,
    nextConfig: guard.config,
    actor: input.actor,
    summary: input.summary ?? "",
    section: input.section ?? WHOLE_CONFIG,
    warnings: guard.warnings,
    rollbackTarget: null,
  })
}

export type RestoreInput = {
  revision?: number
  versionId?: string
  actor: string
}

/**
 * بازگرداندن رو‌به‌جلو است: نسخه‌ی قدیمی حذف نمی‌شود، بلکه محتوای آن
 * به عنوان یک نسخه‌ی جدید ثبت می‌شود. پس خود «بازگرداندن» هم قابل بازگرداندن است.
 */
export async function restoreVersion(
  env: Env,
  input: RestoreInput,
): Promise<RepoOutcome<SaveOutcome>> {
  if (!env.PRICING_KV) return { ok: false, code: "not_configured" }

  let targetRevision = typeof input.revision === "number" ? input.revision : null

  if (targetRevision === null && input.versionId) {
    const history = await readHistory(env)
    const match = history.find((item) => item.id === input.versionId)
    if (!match) return { ok: false, code: "not_found" }
    targetRevision = match.revision
  }

  if (targetRevision === null) return { ok: false, code: "not_found" }

  const record = await readVersion(env, targetRevision)
  if (!record) return { ok: false, code: "not_found" }

  // حتی محتوای نسخه‌ی قدیمی هم دوباره اعتبارسنجی می‌شود
  const guard = guardPricingConfig(record.config)
  if (!guard.ok) return { ok: false, code: "validation_failed", issues: guard.errors }

  const current = await readEnvelope(env)

  return commit({
    kv: env.PRICING_KV,
    previous: current.envelope,
    nextConfig: guard.config,
    actor: input.actor,
    summary: RESTORE_PREFIX + targetRevision,
    section: HISTORY_SECTION,
    warnings: guard.warnings,
    rollbackTarget: targetRevision,
  })
}
