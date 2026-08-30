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
import { normalizeSpecialVehicles } from "./special-vehicles"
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
    inspection: {
      ...base.inspection,
      ...(stored.inspection ?? {}),
      types: stored.inspection?.types?.length ? stored.inspection.types : base.inspection.types,
      valueBrackets: stored.inspection?.valueBrackets?.length
        ? stored.inspection.valueBrackets
        : base.inspection.valueBrackets,
      vehicleClassCoefficients: stored.inspection?.vehicleClassCoefficients?.length
        ? stored.inspection.vehicleClassCoefficients
        : base.inspection.vehicleClassCoefficients,
    },
    // قواعد یدک‌کش در نسخه‌های قبلی وجود نداشت. اگر مدیر تنطیماتی دارد مقدم است،
    // ولی جدول‌های خالی باید از پیش‌فرض پر شوند وگرنه موتور یدک‌کش بی‌اثر می‌شود.
    yadakKesh: {
      ...base.yadakKesh,
      ...(stored.yadakKesh ?? {}),
      vehicleSurcharges: stored.yadakKesh?.vehicleSurcharges?.length
        ? stored.yadakKesh.vehicleSurcharges
        : base.yadakKesh.vehicleSurcharges,
      conditionSurcharges: stored.yadakKesh?.conditionSurcharges?.length
        ? stored.yadakKesh.conditionSurcharges
        : base.yadakKesh.conditionSurcharges,
      modifiers: stored.yadakKesh?.modifiers?.length ? stored.yadakKesh.modifiers : base.yadakKesh.modifiers,
      addOns: stored.yadakKesh?.addOns?.length ? stored.yadakKesh.addOns : base.yadakKesh.addOns,
      // لیست پله‌ها عمداً می‌تواند خالی باشد (یعنی نرخ یکنواخت)، پس بدون شرط طول کپی می‌شود.
      distanceBands: stored.yadakKesh?.distanceBands ?? base.yadakKesh.distanceBands,
    },
    coefficients: {
      vehicle: stored.coefficients?.vehicle?.length ? stored.coefficients.vehicle : base.coefficients.vehicle,
      condition: stored.coefficients?.condition?.length ? stored.coefficients.condition : base.coefficients.condition,
      timing: stored.coefficients?.timing?.length ? stored.coefficients.timing : base.coefficients.timing,
    },
    // پیکربندی‌های ذخیره‌شده پیش از سرویس «همراه با کارشناس»، این سرویس را ندارند.
    // به جای کنار گذاشتن ویرایش‌های مدیر، فقط سرویس‌های تازه را اضافه می‌کنیم.
    /*
     * دسته‌های حمل ویژه در نسخه‌های قبلی وجود نداشتند. ویرایش‌های مدیر
     * مقدم است، ولی دستهٔ تازه‌ای که در نسخهٔ جدید برنامه اضافه شده باید
     * اضافه شود. normalize تضمین می‌کند هیچ دسته‌ای از حالت توافقی خارج نشود.
     */
    specialVehicles: normalizeSpecialVehicles(
      mergeSpecialVehicles(base.specialVehicles, stored.specialVehicles),
    ),
    services: mergeServices(base, stored),
    cities: stored.cities?.length ? stored.cities.map((c) => ({ ...c })) : base.cities,
    distanceBands: stored.distanceBands?.length ? stored.distanceBands : base.distanceBands,
    fallbackChain: stored.fallbackChain?.length ? stored.fallbackChain : base.fallbackChain,
    regionalEstimates: stored.regionalEstimates?.length ? stored.regionalEstimates : base.regionalEstimates,
  }
}

/**
 * ترکیب سرویس‌های ذخیره‌شده با سرویس‌های پیش‌فرض.
 *
 * قانون: ویرایش‌های مدیر مقدم است، ولی سرویسی که در نسخه جدید برنامه
 * اضافه شده و مدیر هرگز آن را ندیده، باید اضافه شود — وگرنه سرویس
 * تازه هرگز در سایت ظاهر نمی‌شود.
 */
function mergeServices(base: PricingConfig, stored: Partial<PricingConfig>): PricingConfig["services"] {
  if (!stored.services?.length) return base.services

  const merged = stored.services.map((s) => ({ ...s }))
  const known = new Set(merged.map((s) => s.id))

  for (const fresh of base.services) {
    if (!known.has(fresh.id)) merged.push({ ...fresh })
  }

  return merged
}

/**
 * ترکیب دسته‌های حمل ویژهٔ ذخیره‌شده با پیش‌فرض‌ها.
 * قاعده: متن و وضعیت مدیر مقدم است؛ دستهٔ تازه اضافه می‌شود.
 */
function mergeSpecialVehicles(
  base: PricingConfig["specialVehicles"],
  stored: PricingConfig["specialVehicles"] | undefined,
): PricingConfig["specialVehicles"] {
  if (!stored) return base

  const merged = (stored.categories ?? []).map((c) => ({ ...c }))
  const known = new Set(merged.map((c) => c.id))

  for (const fresh of base.categories) {
    if (!known.has(fresh.id)) merged.push({ ...fresh })
  }

  return {
    ...base,
    ...stored,
    categories: merged.length ? merged : base.categories,
  }
}
