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
import { cloneVehicleCatalog } from "./vehicle-catalog"
import {
  YADAK_TARIFF_DOCUMENT,
  YADAK_TARIFF_EDITION,
  cloneSpecialConditions,
  cloneTariffGroups,
} from "./yadak-tariff"
import { normalizeInspectionRules } from "./inspection"
import { guardedServices } from "./services"

export function migrateConfig(raw: unknown): PricingConfig {
  const base = createDefaultConfig()
  if (!raw || typeof raw !== "object") return base

  const stored = raw as Partial<PricingConfig>

  return {
    ...base,
    ...stored,
    schemaVersion: SCHEMA_VERSION,
    flatbedPricingVersion: 3,
    general: { ...base.general, ...(stored.general ?? {}) },
    insurance: {
      ...base.insurance,
      ...(stored.insurance ?? {}),
      brackets: stored.insurance?.brackets?.length
        ? stored.insurance.brackets
        : base.insurance.brackets,
    },
    waybill: { ...base.waybill, ...(stored.waybill ?? {}) },
    documentFees: { ...base.documentFees, ...(stored.documentFees ?? {}) },
    /*
     * کارشناسی خودرو نرخ ثابت دارد (۳٬۵۰۰٬۰۰۰ تومان در هر مسافت و هر شرایطی).
     * متن‌های ویرایش‌شدهی مالک (نام انواع، توضیح‌ها، برچسب پله‌ها) حفظ می‌شود،
     * ولی همه‌ی اعداد از normalizeInspectionRules رد می‌شوند. پس یک بلوب قدیمی در KV
     * یا یک ویرایش اشتباهی در پنل، هرگز نمی‌تواند کارمزد کارشناسی را بالاتر ببرد.
     */
    inspection: normalizeInspectionRules({
      ...base.inspection,
      ...(stored.inspection ?? {}),
      types: stored.inspection?.types?.length
        ? stored.inspection.types
        : base.inspection.types,
      valueBrackets: stored.inspection?.valueBrackets?.length
        ? stored.inspection.valueBrackets
        : base.inspection.valueBrackets,
      vehicleClassCoefficients: stored.inspection?.vehicleClassCoefficients?.length
        ? stored.inspection.vehicleClassCoefficients
        : base.inspection.vehicleClassCoefficients,
    }),
    // قواعد یدک‌کش در نسخه‌های قبلی وجود نداشت. اگر مدیر تنطیماتی دارد مقدم است،
    // ولی جدول‌های خالی باید از پیش‌فرض پر شوند وگرنه موتور یدک‌کش بی‌اثر می‌شود.
    yadakKesh: migrateYadakKesh(base, stored),
    coefficients: {
      // پاک‌سازی گزینه‌ی بازنشسته از پیکربندی‌های قدیمی ذخیره‌شده در KV.
      vehicle: (stored.coefficients?.vehicle?.length
        ? stored.coefficients.vehicle
        : base.coefficients.vehicle
      ).filter((item) => item.id !== "motorcycle"),
      condition: stored.coefficients?.condition?.length
        ? stored.coefficients.condition
        : base.coefficients.condition,
      timing: stored.coefficients?.timing?.length
        ? stored.coefficients.timing
        : base.coefficients.timing,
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
    /*
     * قفل نرخ‌نامه پس از ادغام ویرایش‌های مدیر:
     *   ۱) تعمیر در محل (عیب‌یابی، باتری، تعمیر) = ایاب و ذهاب ۶۰۰٬۰۰۰ تومان سند
     *      با اجرت «توافقی» که خودکار به فاکتور اضافه نمی‌شود.
     * ویرایش مدیر روی بقیه میدان‌ها محترم است، ولی این قاعده از پنل
     * قابل شکستن نیست؛ هر بلوب قدیمی KV هم همین‌جا اصلاح می‌شود.
     */
    services: guardedServices(mergeServices(base, stored)),
    cities: stored.cities?.length ? stored.cities.map((c) => ({ ...c })) : base.cities,
    distanceBands: stored.distanceBands?.length
      ? stored.distanceBands
      : base.distanceBands,
    fallbackChain: stored.fallbackChain?.length
      ? stored.fallbackChain
      : base.fallbackChain,
    regionalEstimates: stored.regionalEstimates?.length
      ? stored.regionalEstimates
      : base.regionalEstimates,
  }
}

/**
 * مهاجرت قواعد یدک‌کش به مدل پنج‌گروهی نرخ‌نامه.
 * ═════════════════════════════════════════════════════════
 *
 * یک بلوب قدیمی KV هیچ‌کدام از فیلدهای نرخ‌نامه را ندارد: نه `groups`،
 * نه `vehicles`، نه `specialConditions`، نه `document`. اگر فقط spread کنیم،
 * موتور با آرایه خالی روبه‌رو می‌شود و همه سفارش‌ها به استعلام می‌روند.
 *
 * دو قاعده مهم:
 *   ۱) ویرایش مالک مقدم است — اگر مالک ورودی گروه ۲ را عوض کرده، نگه می‌داریم.
 *   ۲) ریشه‌های بازنشسته صفر می‌شوند — اضافه‌بهای نوع خودرو و نرخ کیلومتری
 *      عمومی در مدل تازه وظیفه‌ای ندارند و اگر زنده بمانند دو بار پول می‌گیرند.
 */
function migrateYadakKesh(
  base: PricingConfig,
  stored: Partial<PricingConfig>,
): PricingConfig["yadakKesh"] {
  const old = stored.yadakKesh
  const merged: PricingConfig["yadakKesh"] = {
    ...base.yadakKesh,
    ...(old ?? {}),

    // حتی KV ویرایش ۲ نباید کفی را دوباره به موتور گروه‌بندی متصل کند.
    flatbedServiceIds: [],

    /* ── ساختار نرخ‌نامه — اگر نبود، از سند مرجع پر می‌شود ── */
    groups: old?.groups?.length ? old.groups : cloneTariffGroups(),
    vehicles: old?.vehicles?.length ? old.vehicles : cloneVehicleCatalog(),
    specialConditions: old?.specialConditions?.length
      ? old.specialConditions
      : cloneSpecialConditions(),
    document: old?.document ?? YADAK_TARIFF_DOCUMENT,
    distanceRounding: old?.distanceRounding ?? base.yadakKesh.distanceRounding,
    priceRoundTo:
      typeof old?.priceRoundTo === "number"
        ? old.priceRoundTo
        : base.yadakKesh.priceRoundTo,
    modifierStacking: old?.modifierStacking ?? base.yadakKesh.modifierStacking,
    modifierBase: old?.modifierBase ?? base.yadakKesh.modifierBase,
    maxRangeSpreadPercent:
      old?.maxRangeSpreadPercent ?? base.yadakKesh.maxRangeSpreadPercent,

    /* ── جدول‌های قدیمی ── */
    vehicleSurcharges: old?.vehicleSurcharges?.length
      ? old.vehicleSurcharges
      : base.yadakKesh.vehicleSurcharges,
    conditionSurcharges: old?.conditionSurcharges?.length
      ? old.conditionSurcharges
      : base.yadakKesh.conditionSurcharges,
    modifiers: old?.modifiers?.length ? old.modifiers : base.yadakKesh.modifiers,
    addOns: old?.addOns?.length ? old.addOns : base.yadakKesh.addOns,
    // لیست پله‌ها عمداً می‌تواند خالی باشد (یعنی نرخ یکنواخت)، پس بدون شرط طول کپی می‌شود.
    distanceBands: old?.distanceBands ?? base.yadakKesh.distanceBands,
  }

  /* ─── نرخ‌نامه تازه — جایگزینی اعداد کهنه ذخیره‌شده ───
   *
   * اگر بلوب KV با نرخ‌نامه قدیمی‌تری ذخیره شده باشد، «ویرایش مالک مقدم است»
   * اینجا یعنی فقط روشن/خاموش بودن گروه‌ها و شرایط و خودروهای اضافه‌شده توسط
   * مالک حفظ می‌شود؛ خود اعداد و نگاشت خودروها از نرخ‌نامه جدید می‌آیند.
   * بدون این گام، سایت پس از استقرار همچنان اعداد نرخ‌نامه قبلی را نشان می‌داد.
   */
  if (old && (old.document?.edition ?? 1) < YADAK_TARIFF_EDITION) {
    const enabledGroup = new Map((old.groups ?? []).map((g) => [g.id, g.enabled]))
    merged.groups = cloneTariffGroups().map((group) => ({
      ...group,
      enabled: enabledGroup.get(group.id) ?? group.enabled,
    }))
    const fresh = cloneVehicleCatalog()
    const freshIds = new Set(fresh.map((v) => v.id))
    const custom = (old.vehicles ?? []).filter(
      (v) =>
        !freshIds.has(v.id) && v.id !== "group1-unreadable-token" && Boolean(v.updatedAt),
    )
    merged.vehicles = [...fresh, ...custom]
    merged.specialConditions = cloneSpecialConditions()
    merged.modifiers = base.yadakKesh.modifiers
    merged.document = YADAK_TARIFF_DOCUMENT
    merged.tariffSource = base.yadakKesh.tariffSource
    merged.tariffEffectiveDate = base.yadakKesh.tariffEffectiveDate
    merged.flatbedServiceIds = base.yadakKesh.flatbedServiceIds
  }

  /* ─── بازنشسته‌کردن لایه‌های دوباره‌شمار ───
   *
   * این یک مهاجرت یک‌طرفه است و عمدی: در مدل پنج‌گروهی، تفاوت پراید و لکسوس
   * قبلاً در گروه دیده شده است. اگر اضافه‌بهای نوع خودروی قدیمی را زنده
   * نگه داریم، مشتری دو بار بابت یک چیز پول می‌دهد (قانون ۱۰ کارفرما).
   */
  merged.vehicleSurcharges = merged.vehicleSurcharges.map((row) => ({
    ...row,
    amount: 0,
    enabled: false,
  }))
  merged.maxVehicleSurcharge = 0
  merged.perKm = 0
  merged.baseFee = 0
  merged.includedKm = 0
  merged.minTransportCharge = 0
  merged.distanceBands = merged.distanceBands.map((band) => ({ ...band, enabled: false }))

  /* مالیات، بیمه، بارنامه، تعرفه شهری — هیچ‌کدام ردیفی در نرخ‌نامه یدک‌کش ندارند. */
  merged.vatApplies = false
  merged.insuranceApplies = false
  merged.waybillApplies = false
  merged.loadingFeeApplies = false
  merged.useCityTariff = false

  /* بازه پهن تاریخی (±۱۲٪) دیگر قابل دفاع نیست — گروه و مسافت قطعی‌اند. */
  if (merged.rangeSpreadPercent > merged.maxRangeSpreadPercent) {
    merged.rangeSpreadPercent = base.yadakKesh.rangeSpreadPercent
  }

  return merged
}

/**
 * ترکیب سرویس‌های ذخیره‌شده با سرویس‌های پیش‌فرض.
 *
 * قانون: ویرایش‌های مدیر مقدم است، ولی سرویسی که در نسخه جدید برنامه
 * اضافه شده و مدیر هرگز آن را ندیده، باید اضافه شود — وگرنه سرویس
 * تازه هرگز در سایت ظاهر نمی‌شود.
 */
function mergeServices(
  base: PricingConfig,
  stored: Partial<PricingConfig>,
): PricingConfig["services"] {
  if (!stored.services?.length) return base.services

  const merged = stored.services.map((s) => ({ ...s }))
  const known = new Set(merged.map((s) => s.id))

  for (const fresh of base.services) {
    if (!known.has(fresh.id)) merged.push({ ...fresh })
  }

  // فقط میدان‌های قیمت کفی و بخش حمل همراه با کارشناس، یک بار برگردانده می‌شوند.
  // نام، توضیح، نمایش، سایر خدمات و ویرایش‌های بعدی مالک محفوظ می‌مانند.
  // v2 (owner-confirmed 2026-12): kafi/expert 55k per km, intercity 45k per km,
  // yadak union rate 1.6M + 60k.
  // v3 (owner-confirmed 2026-12, updated reference sheet): kafi/expert-flatbed
  // base 4.5M + 100k per km, independent of the 5 yadak tow-truck groups.
  // intercity/yadak values unchanged from v2. Applied once to stored services; after the next
  // admin save (which persists flatbedPricingVersion 3) owner edits are left alone.
  if ((stored.flatbedPricingVersion ?? 0) < 3) {
    for (const service of merged) {
      if (!["kafi", "expert-flatbed", "intercity", "yadak"].includes(service.id)) continue
      const reference = base.services.find((s) => s.id === service.id)
      if (!reference) continue
      service.basePrice = reference.basePrice
      service.perKm = reference.perKm
      service.minPrice = reference.minPrice
    }
  }

  if ((stored.flatbedPricingVersion ?? 0) < 1) {
    return merged.map((service) => {
      if (!["kafi", "expert-flatbed"].includes(service.id)) return service
      const reference = base.services.find((s) => s.id === service.id)!
      return {
        ...service,
        basePrice: reference.basePrice,
        perKm: reference.perKm,
        minPrice: reference.minPrice,
        maxPrice: reference.maxPrice,
        coefficient: reference.coefficient,
        useCityTariff: reference.useCityTariff,
        waybillApplies: reference.waybillApplies,
        insuranceApplies: reference.insuranceApplies,
      }
    })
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
