/**
 * pricing/kv-schema.ts — قرارداد مشترک مرورگر ↔ Worker ↔ Cloudflare KV
 * ═════════════════════════════════════════════════════════
 * این فایل تنها جایی است که شکل داده‌های ردوبدل‌شده تعریف می‌شود.
 * هم کد مرورگر و هم کد سرور از همین تعاریف استفاده می‌کنند، پس هرگز
 * از هم جدا نمی‌افتند.
 *
 * توجه: هیچ وابستگی به DOM یا Node ندارد — در Worker هم قابل اجراست.
 */

import type { PricingConfig } from "./types"

/* ═════ کلیدهای KV ════════════════════════════════════════
 * pricing:current        → پیکربندی فعلی (پاکت کامل)
 * pricing:meta           → فقط فراداده (بدون خود پیکربندی) برای خواندن سریع
 * pricing:history        → فهرست فراداده‌ی ۱۰۰ نسخه‌ی آخر
 * pricing:version:000000N → عکس کامل هر نسخه (برای بازگرداندن)
 * access:jwks            → کش کلیدهای عمومی Cloudflare Access
 * ══════════════════════════════════════════════════════ */
export const KV_KEYS = {
  current: "pricing:current",
  meta: "pricing:meta",
  history: "pricing:history",
  versionPrefix: "pricing:version:",
  jwks: "access:jwks",
} as const

/** حداکثر نسخه‌های نگهداری‌شده (خواسته‌ی صریح: ۱۰۰ نسخه‌ی آخر) */
export const MAX_VERSIONS = 100

/** نسخه‌ی قالب پاکت — برای مهاجرت‌های آینده */
export const ENVELOPE_VERSION = 1

/** سقف حجم پیکربندی (KV تا ۲۵MB می‌پذیرد؛ ما خیلی زودتر جلوی اشتباه را می‌گیریم) */
export const MAX_CONFIG_BYTES = 2_000_000

/** کش لبه برای خواندن عمومی — حداقل مجاز KV ۶۰ ثانیه است */
export const PUBLIC_CACHE_TTL = 60

/** کلید عکس یک نسخه — صفر‌پر تا ترتیب الفبایی همان ترتیب عددی باشد */
export function versionKey(revision: number): string {
  const safe = Number.isFinite(revision) && revision > 0 ? Math.floor(revision) : 0
  return KV_KEYS.versionPrefix + String(safe).padStart(10, "0")
}

/* ═════ تفاوت‌ها و نسخه‌ها ═════════════════════════════════ */

/** یک سطر از تفاوت دو پیکربندی — همه‌ی متن‌ها فارسی و خوانا */
export type DiffEntry = {
  /** مسیر فنی، مثلاً general.minimumCharge */
  path: string
  /** برچسب فارسی، مثلاً «کف قیمت» */
  label: string
  before: string
  after: string
}

/** فراداده‌ی یک نسخه — بدون خود پیکربندی، پس سبک است */
export type VersionMeta = {
  id: string
  revision: number
  /** زمان ISO */
  at: string
  /** ایمیل کاربری که ذخیره کرد */
  by: string
  summary: string
  section: string
  diffCount: number
  /** اگر این نسخه خود حاصل بازگرداندن بوده، شماره‌ی مقصد */
  rollbackTarget: number | null
}

/** رکورد کامل یک نسخه در KV */
export type VersionRecord = VersionMeta & {
  diff: DiffEntry[]
  config: PricingConfig
}

/* ═════ پاکت پیکربندی فعلی ═══════════════════════════════ */

export type ConfigEnvelope = {
  envelopeVersion: number
  /** شماره‌ی نسخه؛ ۰ یعنی هرگز ذخیره نشده (مقادیر کارخانه) */
  revision: number
  updatedAt: string
  updatedBy: string
  summary: string
  section: string
  config: PricingConfig
}

/** همان پاکت بدون پیکربندی — برای خواندن‌های سبک */
export type ConfigMeta = Omit<ConfigEnvelope, "config"> & { historyCount: number }

/* ═════ پاسخ‌های API ══════════════════════════════════════ */

export type ApiErrorCode =
  | "unauthorized"
  | "not_configured"
  | "invalid_json"
  | "validation_failed"
  | "conflict"
  | "not_found"
  | "kv_unavailable"
  | "method_not_allowed"
  | "payload_too_large"
  | "internal"

export type ApiFail = {
  ok: false
  code: ApiErrorCode
  /** پیام فارسی قابل نمایش به مالک */
  error: string
  /** فهرست ایرادهای اعتبارسنجی */
  issues?: string[]
}

/** خواندن عمومی — عمداً updatedBy ندارد (ایمیل مدیر نباید عمومی شود) */
export type PublicConfigResponse = {
  ok: true
  source: "kv" | "defaults"
  revision: number
  updatedAt: string
  config: PricingConfig
}

export type AdminConfigResponse = {
  ok: true
  source: "kv" | "defaults"
  revision: number
  updatedAt: string
  updatedBy: string
  summary: string
  section: string
  historyCount: number
  config: PricingConfig
}

export type SaveRequest = {
  config: unknown
  summary?: string
  section?: string
  /** نسخه‌ای که کاربر روی آن کار می‌کرد — برای تشخیص تداخل */
  baseRevision?: number
}

export type SaveResponse = {
  ok: true
  revision: number
  updatedAt: string
  updatedBy: string
  summary: string
  diff: DiffEntry[]
  config: PricingConfig
  /** هشدارهای غیرمسدودکننده — ذخیره انجام شده ولی بهتر است نگاهی بیندازید */
  warnings: string[]
}

/** جزئیات یک نسخه‌ی مشخص (دکمه‌ی «جزئیات» در تاریخچه) */
export type VersionDetailResponse = {
  ok: true
  version: VersionMeta
  diff: DiffEntry[]
}

export type HistoryResponse = {
  ok: true
  total: number
  max: number
  versions: VersionMeta[]
}

export type RestoreRequest = {
  versionId?: string
  revision?: number
}

export type WhoAmIResponse = {
  ok: true
  email: string
  /** access = احراز هویت واقعی Cloudflare · development = فقط روی دستگاه توسعه */
  mode: "access" | "development"
}
