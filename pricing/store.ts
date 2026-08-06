/**
 * pricing/store.ts — ذخیره، تاریخچه، واگرد و ورود/خروجی (فاز ۱۴)
 * ════════════════════════════════════════════════════════════
 * این سایت به صورت استاتیک منتشر می‌شود (بدون سرور)؛ پس تنظیمات در
 * مرورگر خود مدیر ذخیره می‌شود و با خروجی JSON قابل پشتیبان‌گیری و انتقال است.
 *
 * فایل defaults.ts همیشه «نسخه کارخانه‌ای» است و با دکمه «بازگردانی» قابل بازیابی است.
 */

import { SCHEMA_VERSION, createDefaultConfig } from "./defaults"
import type { ChangeLogEntry, ConfigVersion, PricingConfig } from "./types"

const CONFIG_KEY = "sirvan.pricing.config"
const VERSIONS_KEY = "sirvan.pricing.versions"
const CHANGELOG_KEY = "sirvan.pricing.changelog"

/** حداکثر نسخه‌های نگه‌داشته‌شده — بیشتر از این حافظه مرورگر را پر می‌کند */
const MAX_VERSIONS = 25
const MAX_CHANGELOG = 300

const hasWindow = () => typeof window !== "undefined" && typeof window.localStorage !== "undefined"

function readJson<T>(key: string, fallback: T): T {
  if (!hasWindow()) return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  if (!hasWindow()) return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* حافظه پر است یا حالت ناشناس — بی‌صدا رد می‌شویم */
  }
}

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/* ═════ مهاجرت ════════════════════════════════════════════════ */

/**
 * ترکیب تنظیمات ذخیره‌شده با پیش‌فرض‌ها.
 * اگر در نسخه جدید فیلدی اضافه شود، تنظیمات قدیمی مدیر خراب نمی‌شود:
 * فیلد جدید از پیش‌فرض پر می‌شود و مقادیر دستی مدیر حفظ می‌شوند.
 */
export function migrateConfig(raw: unknown): PricingConfig {
  const base = createDefaultConfig()
  if (!raw || typeof raw !== "object") return base

  const stored = raw as Partial<PricingConfig>

  return {
    ...base,
    ...stored,
    schemaVersion: SCHEMA_VERSION,
    general: { ...base.general, ...(stored.general ?? {}) },
    insurance: {
      ...base.insurance,
      ...(stored.insurance ?? {}),
      brackets: stored.insurance?.brackets?.length ? stored.insurance.brackets : base.insurance.brackets,
    },
    waybill: { ...base.waybill, ...(stored.waybill ?? {}) },
    coefficients: {
      vehicle: stored.coefficients?.vehicle?.length ? stored.coefficients.vehicle : base.coefficients.vehicle,
      condition: stored.coefficients?.condition?.length ? stored.coefficients.condition : base.coefficients.condition,
      timing: stored.coefficients?.timing?.length ? stored.coefficients.timing : base.coefficients.timing,
    },
    services: stored.services?.length ? stored.services.map((s) => ({ ...s })) : base.services,
    cities: stored.cities?.length ? stored.cities.map((c) => ({ ...c })) : base.cities,
    distanceBands: stored.distanceBands?.length ? stored.distanceBands : base.distanceBands,
    fallbackChain: stored.fallbackChain?.length ? stored.fallbackChain : base.fallbackChain,
    regionalEstimates: stored.regionalEstimates?.length ? stored.regionalEstimates : base.regionalEstimates,
  }
}

/* ═════ خواندن و نوشتن ═══════════════════════════════════════ */

export function loadConfig(): PricingConfig {
  if (!hasWindow()) return createDefaultConfig()
  return migrateConfig(readJson<unknown>(CONFIG_KEY, null))
}

export function loadVersions(): ConfigVersion[] {
  return readJson<ConfigVersion[]>(VERSIONS_KEY, [])
}

export function loadChangeLog(): ChangeLogEntry[] {
  return readJson<ChangeLogEntry[]>(CHANGELOG_KEY, [])
}

export type SaveOptions = {
  /** بخشی که تغییر کرده — برای تاریخچه */
  section: string
  /** خلاصه فارسی تغییر */
  summary: string
  before?: string
  after?: string
  /** اگر true باشد، نسخه قبلی در تاریخچه ذخیره می‌شود (پیش‌فرض) */
  snapshot?: boolean
}

/**
 * ذخیره تنظیمات جدید.
 * پیش از نوشتن، نسخه قبلی در تاریخچه ذخیره می‌شود تا همیشه راه برگشت باز باشد.
 */
export function saveConfig(next: PricingConfig, options: SaveOptions): PricingConfig {
  const previous = loadConfig()
  const stamped: PricingConfig = { ...next, schemaVersion: SCHEMA_VERSION, updatedAt: new Date().toISOString() }

  if (options.snapshot !== false) {
    const versions = loadVersions()
    versions.unshift({
      id: newId(),
      at: previous.updatedAt || new Date().toISOString(),
      label: options.summary,
      config: previous,
    })
    writeJson(VERSIONS_KEY, versions.slice(0, MAX_VERSIONS))
  }

  const log = loadChangeLog()
  log.unshift({
    id: newId(),
    at: new Date().toISOString(),
    section: options.section,
    summary: options.summary,
    before: options.before,
    after: options.after,
  })
  writeJson(CHANGELOG_KEY, log.slice(0, MAX_CHANGELOG))

  writeJson(CONFIG_KEY, stamped)
  notify(stamped)
  return stamped
}

/** بازگشت به آخرین نسخه (دکمه واگرد) */
export function undoLastChange(): PricingConfig | null {
  const versions = loadVersions()
  const last = versions.shift()
  if (!last) return null

  writeJson(VERSIONS_KEY, versions)
  const restored = migrateConfig(last.config)
  writeJson(CONFIG_KEY, { ...restored, updatedAt: new Date().toISOString() })

  const log = loadChangeLog()
  log.unshift({
    id: newId(),
    at: new Date().toISOString(),
    section: "واگرد",
    summary: `بازگشت به نسخه قبلی: ${last.label}`,
  })
  writeJson(CHANGELOG_KEY, log.slice(0, MAX_CHANGELOG))

  notify(restored)
  return restored
}

/** بازگرداندن یک نسخه مشخص از تاریخچه */
export function restoreVersion(versionId: string): PricingConfig | null {
  const version = loadVersions().find((v) => v.id === versionId)
  if (!version) return null
  return saveConfig(migrateConfig(version.config), {
    section: "تاریخچه نسخه‌ها",
    summary: `بازگرداندن نسخه مورخ ${new Date(version.at).toLocaleString("fa-IR")}`,
  })
}

/** بازگرداندن همه چیز به نسخه کارخانه‌ای */
export function resetToDefaults(): PricingConfig {
  return saveConfig(createDefaultConfig(), {
    section: "عمومی",
    summary: "بازگرداندن همه تنظیمات به حالت پیش‌فرض",
  })
}

/* ═════ ورودی / خروجی ════════════════════════════════════════ */

export function exportConfigJson(config: PricingConfig): string {
  return JSON.stringify(config, null, 2)
}

export type ImportResult = { ok: true; config: PricingConfig } | { ok: false; error: string }

export function importConfigJson(text: string): ImportResult {
  try {
    const parsed = JSON.parse(text)
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "فایل معتبر نیست." }
    }
    if (!("general" in parsed) || !("services" in parsed)) {
      return { ok: false, error: "این فایل تنظیمات قیمت‌گذاری نیست. فایلی را انتخاب کنید که از همین پنل خروجی گرفته‌اید." }
    }
    return { ok: true, config: migrateConfig(parsed) }
  } catch {
    return { ok: false, error: "فایل JSON خراب است یا کامل خوانده نشد." }
  }
}

/** دانلود یک فایل متنی در مرورگر */
export function downloadTextFile(filename: string, content: string, mime = "application/json;charset=utf-8"): void {
  if (!hasWindow()) return
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/* ═════ اشتراک تغییرات ═══════════════════════════════════════ */

type Listener = (config: PricingConfig) => void
const listeners = new Set<Listener>()

function notify(config: PricingConfig): void {
  listeners.forEach((fn) => fn(config))
}

/** اشتراک در تغییرات تنظیمات — مخصوص کامپوننت‌های React */
export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const storageKeys = { CONFIG_KEY, VERSIONS_KEY, CHANGELOG_KEY } as const
