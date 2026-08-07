/**
 * pricing/migrate.ts — مهاجرت امن پیکربندی
 * ══════════════════════════════════════════
 * ترکیب یک پیکربندی ذخیره‌شده (از KV یا فایل پشتیبان) با پیش‌فرض‌ها.
 * اگر در نسخه جدید برنامه فیلدی اضافه شود، تنظیمات قدیمی مدیر خراب نمی‌شود:
 * فیلد تازه از پیش‌فرض پر می‌شود و مقادیر دستی مدیر دست‌نخورده می‌ماند.
 *
 * این فایل عمداً «خالص» است (بدون window/document) تا هم در مرورگر و هم
 * داخل Cloudflare Worker قابل استفاده باشد.
 */

import { SCHEMA_VERSION, createDefaultConfig } from "./defaults"
import type { PricingConfig } from "./types"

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
