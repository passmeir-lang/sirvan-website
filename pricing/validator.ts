/**
 * pricing/validator.ts — نگهبان سلامت پیکربندی
 * ═══════════════════════════════════════════════
 * تنها مسئولیت: پیدا کردن اشتباهات پیش از اینکه به مشتری قیمت غلط بدهیم.
 *
 * سه سطح:
 *   error   — حتماً باید درست شود؛ موتور ممکن است عدد بی‌معنی بدهد
 *   warning — مشکوک است، بهتر است بررسی شود
 *   info    — فقط یادآوری
 */

import { checkCoefficients } from "./coefficients"
import { checkBandCoverage } from "./distance"
import { checkInspection } from "./inspection"
import { checkDocumentFees } from "./document-fees"
import { checkInsuranceCoverage } from "./insurance"
import { checkRoadsideTariff } from "./roadside-tariff"
import { checkServices } from "./services"
import { cityKey } from "./cities"
import { checkYadakKesh } from "./yadak"
import { checkSpecialVehicles } from "./special-vehicles"
import type { PricingConfig } from "./types"

export type IssueLevel = "error" | "warning" | "info"

export type ValidationIssue = {
  level: IssueLevel
  /** بخش پنل که باید برای رفع مشکل باز شود */
  section: string
  message: string
}

export type ValidationReport = {
  ok: boolean
  errors: ValidationIssue[]
  warnings: ValidationIssue[]
  infos: ValidationIssue[]
  all: ValidationIssue[]
}

export function validateConfig(config: PricingConfig): ValidationReport {
  const all: ValidationIssue[] = []
  const push = (level: IssueLevel, section: string, message: string) =>
    all.push({ level, section, message })

  const g = config.general

  /* ── تنظیمات عمومی ────────────────────────────────── */

  if (!g.currency?.trim()) push("error", "تنظیمات عمومی", "واحد پول خالی است.")
  if (g.cityPerKm <= 0)
    push("error", "تنظیمات عمومی", "نرخ هر کیلومتر داخل شهر باید بزرگ‌تر از صفر باشد.")
  if (g.intercityPerKm <= 0)
    push("error", "تنظیمات عمومی", "نرخ هر کیلومتر بین‌شهری باید بزرگ‌تر از صفر باشد.")
  if (g.minimumCharge < 0)
    push("error", "تنظیمات عمومی", "حداقل مبلغ نمی‌تواند منفی باشد.")
  if (g.maxDistanceKm <= 0)
    push(
      "warning",
      "تنظیمات عمومی",
      "بیشترین مسافت صفر است؛ هیچ هشدار مسافتی نمایش داده نمی‌شود.",
    )

  for (const [label, value] of [
    ["ضریب شب", g.nightCoefficient],
    ["ضریب تعطیل", g.holidayCoefficient],
    ["ضریب ترافیک", g.trafficCoefficient],
  ] as const) {
    if (value <= 0)
      push("error", "تنظیمات عمومی", `${label} باید بزرگ‌تر از صفر باشد. (۱ یعنی بی‌اثر)`)
    else if (value > 2)
      push(
        "warning",
        "تنظیمات عمومی",
        `${label} برابر ${value} است — یعنی بیش از دو برابر شدن قیمت. مطمئنید؟`,
      )
  }

  if (
    g.nightFromHour < 0 ||
    g.nightFromHour > 23 ||
    g.nightToHour < 0 ||
    g.nightToHour > 23
  ) {
    push("error", "تنظیمات عمومی", "ساعت شروع یا پایان شب باید بین ۰ تا ۲۳ باشد.")
  }
  if (g.roundingEnabled && g.roundTo <= 0) {
    push("error", "تنظیمات عمومی", "گرد کردن روشن است ولی مضرب گرد کردن صفر است.")
  }
  if (g.vatEnabled && g.vatPercent <= 0) {
    push("warning", "تنظیمات عمومی", "مالیات روشن است ولی درصد آن صفر است.")
  }
  if (g.rangeSpreadPercent < 0 || g.rangeSpreadPercent > 50) {
    push("warning", "تنظیمات عمومی", "پهنای بازه اعلامی باید بین ۰ تا ۵۰ درصد باشد.")
  }
  if (Math.abs(g.globalAdjustmentPercent) > 50) {
    push(
      "warning",
      "تنظیمات عمومی",
      `تعدیل کلی ${g.globalAdjustmentPercent}٪ است — تأثیر بسیار بزرگی روی همه قیمت‌ها دارد.`,
    )
  }
  if (g.avgSpeedCityKmh <= 0 || g.avgSpeedIntercityKmh <= 0) {
    push(
      "warning",
      "تنظیمات عمومی",
      "سرعت متوسط صفر است؛ زمان تقریبی سفر محاسبه نمی‌شود.",
    )
  }

  /* ── سرویس‌ها، مسافت، بیمه، ضرایب ───────────────────── */

  for (const m of checkSpecialVehicles(config.specialVehicles))
    push("warning", "حمل ویژه", m)
  for (const m of checkServices(config.services)) push("warning", "سرویس‌ها", m)
  for (const m of checkBandCoverage(config.distanceBands))
    push("warning", "پله‌های مسافت", m)
  for (const m of checkInsuranceCoverage(config.insurance)) push("warning", "بیمه", m)
  for (const m of checkCoefficients(config.coefficients)) push("warning", "ضرایب", m)
  for (const m of checkInspection(config.inspection)) push("warning", "کارشناسی", m)

  /*
   * دو قاعده‌ای که از پنل قابل شکستن نیست. انحراف از این‌ها «خطا» است نه هشدار،
   * چون مستقیم روی عددی که به مشتری اعلام می‌شود اثر می‌گذارد:
   *   ۱) تعمیر در محل = ایاب و ذهاب ۵۰۰٬۰۰۰ تومان نرخ‌نامه (اجرت توافقی)
   */
  for (const m of checkRoadsideTariff(config.services)) push("error", "سرویس‌ها", m)

  /* ── یدک‌کش ──────────────────────────────── */

  const yadak = config.yadakKesh
  if (!yadak) {
    push(
      "error",
      "یدک‌کش",
      "تنطیمات یدک‌کش وجود ندارد؛ موتور به مقادیر پیش‌فرض کارخانه برمی‌گردد.",
    )
  } else {
    for (const m of checkYadakKesh(yadak)) push("warning", "یدک‌کش", m)

    if (!config.services.some((s) => s.id === yadak.serviceId)) {
      push(
        "error",
        "یدک‌کش",
        `سرویسی با شناسه «${yadak.serviceId}» در فهرست سرویس‌ها نیست؛ مدل اختصاصی یدک‌کش هرگز اجرا نمی‌شود.`,
      )
    }

    if (yadak.rangeSpreadPercent > yadak.maxRangeSpreadPercent) {
      push(
        "error",
        "یدک‌کش",
        `پهنای بازه اعلامی (${yadak.rangeSpreadPercent}٪) از سقف مجاز خودش (${yadak.maxRangeSpreadPercent}٪) بیشتر است؛ عملاً سقف حاکم می‌شود.`,
      )
    }

    const overVehicle = yadak.vehicleSurcharges.filter(
      (v) => v.enabled && v.amount > yadak.maxVehicleSurcharge,
    )
    if (overVehicle.length > 0) {
      push(
        "warning",
        "یدک‌کش",
        `${overVehicle.length} نوع خودرو اضافه‌بهایی بیش از سقف ایمنی دارد؛ موتور آن‌ها را روی سقف محدود می‌کند، پس عدد جدول گمراه‌کننده است.`,
      )
    }

    const overCondition = yadak.conditionSurcharges.filter(
      (c) => c.enabled && c.amount > yadak.maxConditionSurcharge,
    )
    if (overCondition.length > 0) {
      push(
        "warning",
        "یدک‌کش",
        `${overCondition.length} وضعیت خودرو اضافه‌بهایی بیش از سقف ایمنی دارد و محدود خواهد شد.`,
      )
    }

    const activePercent = yadak.modifiers
      .filter((m) => m.applies)
      .reduce((sum, m) => sum + m.percent, 0)
    if (activePercent > yadak.maxCombinedModifierPercent) {
      push(
        "info",
        "یدک‌کش",
        `جمع درصدهای مجاز ${activePercent}٪ است؛ در بدترین حالت به ${yadak.maxCombinedModifierPercent}٪ محدود می‌شود — همین سوپاپ جلوی انفجار قیمت را می‌گیرد.`,
      )
    }
    if (yadak.maxCombinedModifierPercent > 100) {
      push(
        "warning",
        "یدک‌کش",
        `سقف جمع درصدها ${yadak.maxCombinedModifierPercent}٪ است؛ یعنی قیمت حمل می‌تواند بیش از دو برابر شود. پیشنهاد می‌شود ۵۰٪ بماند.`,
      )
    }

    const addOnIds = new Map<string, number>()
    for (const addOn of yadak.addOns)
      addOnIds.set(addOn.id, (addOnIds.get(addOn.id) ?? 0) + 1)
    for (const [id, count] of addOnIds) {
      if (count > 1) {
        push(
          "error",
          "یدک‌کش",
          `افزودنی با شناسه «${id}» ${count} بار تکرار شده است؛ ممکن است دو بار به فاکتور اضافه شود.`,
        )
      }
    }

    const yadakInspection = yadak.addOns.find((a) => a.id === "expert-inspection")
    if (!yadakInspection) {
      push(
        "warning",
        "یدک‌کش",
        "افزودنی «کارشناسی خودرو» تعریف نشده است؛ مشتری نمی‌تواند آن را انتخاب کند.",
      )
    } else if (!yadakInspection.enabled) {
      push(
        "info",
        "یدک‌کش",
        "افزودنی «کارشناسی خودرو» خاموش است و در فرم برآورد دیده نمی‌شود.",
      )
    } else if (yadakInspection.amount <= 0) {
      push("error", "یدک‌کش", "مبلغ «کارشناسی خودرو» صفر است ولی افزودنی روشن است.")
    }

    if (yadak.confidence !== "high") {
      push(
        "info",
        "یدک‌کش",
        `سطح اطمینان تعرفه یدک‌کش «${yadak.confidence}» است. پس از تأیید اعداد با برگه تعرفه، آن را روی «بالا» بگذارید.`,
      )
    }
  }

  /* ── بارنامه ───────────────────────────────────────── */

  const w = config.waybill
  if (w.enabled) {
    if (w.mode === "fixed" && w.fixedAmount <= 0) {
      push("warning", "بارنامه", "روش بارنامه «مبلغ ثابت» است ولی مبلغ صفر است.")
    }
    if (w.mode === "percentage" && w.percent <= 0) {
      push("warning", "بارنامه", "روش بارنامه «درصدی» است ولی درصد صفر است.")
    }
    if (w.mode === "per_km" && w.perKm <= 0) {
      push("warning", "بارنامه", "روش بارنامه «کیلومتری» است ولی نرخ هر کیلومتر صفر است.")
    }
    if (w.minAmount > 0 && w.maxAmount > 0 && w.minAmount > w.maxAmount) {
      push("error", "بارنامه", "حداقل بارنامه از سقف آن بیشتر است.")
    }
  }

  /* ── بارنامه و بیمه‌نامه بر پایه ارزش خودرو ─────── */

  const docs = config.documentFees
  if (docs) {
    for (const message of checkDocumentFees(docs)) {
      push("warning", "بارنامه و بیمه‌نامه", message)
    }

    /*
     * خطر دوباره‌شماری: اگر قاعده ارزش خودرو فعال باشد ولی جایگزین
     * دو ردیف قدیمی نشود، مشتری هم بیمه می‌دهد هم بارنامه و هم این ردیف.
     */
    if (
      docs.enabled &&
      !docs.replacesInsuranceAndWaybill &&
      (config.insurance.enabled || w.enabled)
    ) {
      push(
        "warning",
        "بارنامه و بیمه‌نامه",
        "قاعده ارزش خودرو فعال است ولی جایگزین ردیف‌های قدیمی بیمه و بارنامه نشده؛ مشتری ممکن است دو بار بابت اسناد حمل پرداخت کند.",
      )
    }
  }

  /* ── زنجیره جایگزین ───────────────────────────────── */

  const insp = config.inspection
  const inspectionServiceCount = config.services.filter(
    (s) => s.visible && s.inspectionApplies,
  ).length
  if (insp.enabled) {
    if (inspectionServiceCount === 0) {
      push(
        "warning",
        "کارشناسی",
        "کارشناسی روشن است ولی هیچ سرویس قابل نمایشی تیک «شامل کارشناسی» ندارد؛ مشتری هرگز آن را نمی‌بیند.",
      )
    }
  } else if (inspectionServiceCount > 0) {
    push(
      "warning",
      "کارشناسی",
      `کارشناسی در تنظیمات خاموش است، ولی ${inspectionServiceCount} سرویس هنوز آن را تبلیغ می‌کند. مشتری کارشناسی می‌خواهد ولی مبلغی حساب نمی‌شود.`,
    )
  }

  if (config.fallbackChain.filter((s) => s.enabled).length === 0) {
    push(
      "error",
      "زنجیره جایگزین",
      "هر سه روش قیمت‌گذاری خاموش‌اند. حداقل یکی باید روشن باشد.",
    )
  }
  if (!config.fallbackChain.find((s) => s.source === "distance-engine")?.enabled) {
    push(
      "warning",
      "زنجیره جایگزین",
      "محاسبه کیلومتری خاموش است؛ مقاصدی که در جدول نیستند قیمت درستی نمی‌گیرند.",
    )
  }

  /* ── شهرها ─────────────────────────────────────────── */

  if (config.cities.length === 0) {
    push("warning", "شهرها", "جدول شهرها خالی است؛ همه مسیرها کیلومتری حساب می‌شوند.")
  }

  const seen = new Map<string, number>()
  let lowConfidence = 0
  let zeroPrice = 0
  for (const c of config.cities) {
    const key = cityKey(c)
    seen.set(key, (seen.get(key) ?? 0) + 1)
    if (c.confidence === "low") lowConfidence++
    if (c.enabled && c.basePrice <= 0) zeroPrice++
  }
  for (const [key, count] of seen) {
    if (count > 1) {
      push(
        "warning",
        "شهرها",
        `شهر «${key.split("|")[0]}» ${count} بار تکرار شده است. یکی را حذف کنید.`,
      )
    }
  }
  if (zeroPrice > 0) {
    push("error", "شهرها", `${zeroPrice} شهر فعال است ولی قیمت پایه صفر دارد.`)
  }
  if (lowConfidence > 0) {
    push(
      "info",
      "شهرها",
      `${lowConfidence} شهر با اطمینان پایین از عکس تعرفه خوانده شده‌اند. با فیلتر «اطمینان پایین» ببینید و اصلاح کنید.`,
    )
  }

  const errors = all.filter((i) => i.level === "error")
  const warnings = all.filter((i) => i.level === "warning")
  const infos = all.filter((i) => i.level === "info")

  return { ok: errors.length === 0, errors, warnings, infos, all }
}
