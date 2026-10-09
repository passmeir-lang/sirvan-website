/**
 * pricing/schema-guard.ts — دروازهبان سمت سرور
 * ════════════════════════════════════════
 * هیچ پیکربندی‌ای بدون عبور از این فایل وارد KV نمی‌شود.
 *
 * تفاوت این فایل با validator.ts:
 *   validator.ts   → مشاور مهربان برای مدیر (هشدار می‌دهد)
 *   schema-guard.ts → نگهبان سرسخت سرور (جلوی ذخیره را می‌گیرد)
 *
 * قاعده طلایی امنیت: هرگز به مرورگر اعتماد نکن. هر چیزی که از شبکه
 * می‌آید unknown است تا خلافش ثابت شود.
 */

import { cityKey } from "./cities"
import { migrateConfig } from "./migrate"
import type { PricingConfig } from "./types"
import { validateConfig } from "./validator"

export type GuardResult =
  | { ok: true; config: PricingConfig; warnings: string[] }
  | { ok: false; errors: string[] }

const MAX_REPORTED = 40
const MAX_MULTIPLIER = 10

const isNum = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value)
const isStr = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0
const isBool = (value: unknown): value is boolean => typeof value === "boolean"

type Range = { from: number; to: number | null; label: string }

/** پله‌ها باید از صفر شروع شوند، هم‌پوشانی نداشته باشند و فقط آخری باز بماند */
function checkRanges(
  ranges: Range[],
  section: string,
  pushError: (message: string) => void,
  pushWarning: (message: string) => void,
): void {
  if (ranges.length === 0) return

  const sorted = [...ranges].sort((a, b) => a.from - b.from)
  const first = sorted[0]
  if (first.from !== 0) {
    pushWarning(
      section +
        ": پله‌ها از صفر شروع نمی‌شوند؛ مقادیر کوچک‌تر از " +
        first.from +
        " پوشش داده نمی‌شود.",
    )
  }

  const openEnded = sorted.filter((range) => range.to === null)
  if (openEnded.length > 1) {
    pushError(
      section +
        ": بیش از یک پله بدون سقف تعریف شده است. فقط آخرین پله می‌تواند باز باشد.",
    )
  }
  const lastRange = sorted[sorted.length - 1]
  if (openEnded.length === 1 && lastRange.to !== null) {
    pushError(section + ": پله بدون سقف باید آخرین پله باشد.")
  }

  for (let index = 0; index < sorted.length; index++) {
    const range = sorted[index]
    if (range.to !== null && range.to <= range.from) {
      pushError(
        section + " «" + range.label + "»: مقدار پایان باید بزرگ‌تر از مقدار شروع باشد.",
      )
    }
    const next = sorted[index + 1]
    if (!next) continue
    if (range.to === null) continue
    if (next.from < range.to) {
      pushError(
        section +
          ": پله‌های «" +
          range.label +
          "» و «" +
          next.label +
          "» روی هم افتاده‌اند.",
      )
    } else if (next.from > range.to) {
      pushWarning(
        section +
          ": بین «" +
          range.label +
          "» و «" +
          next.label +
          "» فاصله پوشش‌داده‌نشده وجود دارد.",
      )
    }
  }
}

export function guardPricingConfig(raw: unknown): GuardResult {
  const errors: string[] = []
  const warnings: string[] = []

  const pushError = (message: string) => {
    if (errors.length < MAX_REPORTED && !errors.includes(message)) errors.push(message)
  }
  const pushWarning = (message: string) => {
    if (warnings.length < MAX_REPORTED && !warnings.includes(message))
      warnings.push(message)
  }

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: ["پیکربندی ارسالی یک شیء معتبر نیست."] }
  }

  let config: PricingConfig
  try {
    config = migrateConfig(raw)
  } catch {
    return {
      ok: false,
      errors: ["پیکربندی قابل خواندن نیست. فایل یا داده ارسالی خراب است."],
    }
  }

  /* ══ ۱) تنظیمات عمومی ═════════════════════════════════ */

  const g = config.general
  if (!isStr(g.currency)) pushError("تنظیمات عمومی: واحد پول خالی است.")

  const moneyFields: Array<[unknown, string]> = [
    [g.cityPerKm, "نرخ هر کیلومتر داخل شهر"],
    [g.intercityPerKm, "نرخ هر کیلومتر بین‌شهری"],
    [g.minimumCharge, "حداقل مبلغ"],
    [g.waitingPerMinute, "نرخ معطلی هر دقیقه"],
    [g.parkingFee, "هزینه پارکینگ"],
    [g.loadingFee, "هزینه بارگیری"],
    [g.extraStopFee, "هزینه توقف اضافه"],
    [g.cityEntryFee, "ورودیه شهر"],
    [g.roundTo, "مضرب گرد کردن"],
    [g.freeWaitingMinutes, "دقایق معطلی رایگان"],
    [g.maxDistanceKm, "بیشترین مسافت"],
    [g.avgSpeedCityKmh, "سرعت متوسط داخل شهر"],
    [g.avgSpeedIntercityKmh, "سرعت متوسط بین‌شهری"],
  ]
  for (const [value, label] of moneyFields) {
    if (!isNum(value)) pushError("تنظیمات عمومی — " + label + ": مقدار عددی معتبر نیست.")
    else if (value < 0) pushError("تنظیمات عمومی — " + label + ": مقدار منفی مجاز نیست.")
  }

  const multiplierFields: Array<[unknown, string]> = [
    [g.nightCoefficient, "ضریب شب"],
    [g.holidayCoefficient, "ضریب تعطیل"],
    [g.trafficCoefficient, "ضریب ترافیک"],
  ]
  for (const [value, label] of multiplierFields) {
    if (!isNum(value)) pushError("تنظیمات عمومی — " + label + ": مقدار عددی معتبر نیست.")
    else if (value <= 0)
      pushError(
        "تنظیمات عمومی — " + label + ": ضریب باید بزرگ‌تر از صفر باشد (۱ یعنی بی‌اثر).",
      )
    else if (value > MAX_MULTIPLIER)
      pushError(
        "تنظیمات عمومی — " +
          label +
          ": ضریب غیرمنطقی است (بیش از " +
          MAX_MULTIPLIER +
          ").",
      )
  }

  for (const [value, label] of [
    [g.nightFromHour, "شروع ساعت شب"],
    [g.nightToHour, "پایان ساعت شب"],
  ] as Array<[unknown, string]>) {
    if (!isNum(value) || !Number.isInteger(value) || value < 0 || value > 23) {
      pushError("تنظیمات عمومی — " + label + ": باید عدد صحیح بین ۰ تا ۲۳ باشد.")
    }
  }

  if (!isNum(g.vatPercent) || g.vatPercent < 0 || g.vatPercent > 100) {
    pushError("تنظیمات عمومی — درصد مالیات: باید بین ۰ تا ۱۰۰ باشد.")
  }
  if (
    !isNum(g.rangeSpreadPercent) ||
    g.rangeSpreadPercent < 0 ||
    g.rangeSpreadPercent > 100
  ) {
    pushError("تنظیمات عمومی — پهنای بازه اعلامی: باید بین ۰ تا ۱۰۰ باشد.")
  }
  if (
    !isNum(g.globalAdjustmentPercent) ||
    g.globalAdjustmentPercent < -100 ||
    g.globalAdjustmentPercent > 100
  ) {
    pushError("تنظیمات عمومی — تعدیل کلی: باید بین منفی ۱۰۰ تا ۱۰۰ درصد باشد.")
  }
  if (!isNum(g.tariffVsDistanceWarnPercent) || g.tariffVsDistanceWarnPercent < 0) {
    pushError("تنظیمات عمومی — آستانه هشدار اختلاف تعرفه: مقدار معتبر نیست.")
  }
  if (!["nearest", "up", "down"].includes(String(g.roundingMode))) {
    pushError("تنظیمات عمومی — روش گرد کردن نامعتبر است.")
  }
  if (!isBool(g.roundingEnabled) || !isBool(g.vatEnabled)) {
    pushError("تنظیمات عمومی: کلیدهای روشن/خاموش مقدار معتبر ندارند.")
  }
  if (g.roundingEnabled && isNum(g.roundTo) && g.roundTo <= 0) {
    pushError("تنظیمات عمومی: گرد کردن روشن است ولی مضرب گرد کردن صفر است.")
  }

  /* ══ ۲) سرویس‌ها ════════════════════════════════════════ */

  if (!Array.isArray(config.services) || config.services.length === 0) {
    pushError("سرویس‌ها: حداقل یک سرویس باید تعریف شده باشد.")
  } else {
    const seenIds = new Set<string>()
    for (const service of config.services) {
      const name = isStr(service?.title)
        ? service.title
        : isStr(service?.id)
          ? service.id
          : "بدون نام"
      if (!isStr(service?.id)) {
        pushError("سرویس «" + name + "»: شناسه خالی است.")
        continue
      }
      if (seenIds.has(service.id))
        pushError("سرویس تکراری: شناسه «" + service.id + "» دو بار آمده است.")
      seenIds.add(service.id)

      if (!isStr(service.title)) pushError("سرویس «" + service.id + "»: عنوان خالی است.")

      for (const [value, label] of [
        [service.basePrice, "قیمت پایه"],
        [service.minPrice, "حداقل قیمت"],
        [service.maxPrice, "سقف قیمت"],
        [service.etaMinutes, "زمان رسیدن"],
      ] as Array<[unknown, string]>) {
        if (!isNum(value))
          pushError("سرویس «" + name + "» — " + label + ": مقدار عددی معتبر نیست.")
        else if (value < 0)
          pushError("سرویس «" + name + "» — " + label + ": مقدار منفی مجاز نیست.")
      }

      if (service.perKm !== null && (!isNum(service.perKm) || service.perKm < 0)) {
        pushError("سرویس «" + name + "» — نرخ هر کیلومتر: باید خالی یا عددی نامنفی باشد.")
      }
      if (!isNum(service.coefficient) || service.coefficient <= 0) {
        pushError("سرویس «" + name + "» — ضریب: باید بزرگ‌تر از صفر باشد.")
      } else if (service.coefficient > MAX_MULTIPLIER) {
        pushError(
          "سرویس «" + name + "» — ضریب غیرمنطقی است (بیش از " + MAX_MULTIPLIER + ").",
        )
      }
      if (
        isNum(service.maxPrice) &&
        service.maxPrice > 0 &&
        isNum(service.minPrice) &&
        service.minPrice > service.maxPrice
      ) {
        pushError("سرویس «" + name + "»: حداقل قیمت از سقف قیمت بیشتر است.")
      }
      if (!Array.isArray(service.supportedVehicles)) {
        pushError("سرویس «" + name + "»: فهرست خودروهای پشتیبانی‌شده معتبر نیست.")
      }
    }
  }

  /* ══ ۳) شهرها ══════════════════════════════════════════ */

  if (!Array.isArray(config.cities) || config.cities.length === 0) {
    pushError("شهرها: جدول شهرها خالی است. حداقل یک شهر لازم است.")
  } else {
    const seenCities = new Map<string, number>()
    for (const city of config.cities) {
      if (!isStr(city?.city)) {
        pushError("شهرها: یک ردیف بدون نام شهر وجود دارد.")
        continue
      }
      if (!isStr(city.province)) pushError("شهر «" + city.city + "»: استان خالی است.")

      const key = cityKey(city)
      seenCities.set(key, (seenCities.get(key) ?? 0) + 1)

      if (!isNum(city.basePrice))
        pushError("شهر «" + city.city + "»: قیمت پایه عدد معتبر نیست.")
      else if (city.basePrice < 0)
        pushError("شهر «" + city.city + "»: قیمت پایه منفی مجاز نیست.")
      else if (city.enabled && city.basePrice === 0)
        pushError("شهر «" + city.city + "»: فعال است ولی قیمت پایه صفر دارد.")

      if (city.priceMax !== undefined && city.priceMax !== null) {
        if (!isNum(city.priceMax) || city.priceMax < 0) {
          pushError("شهر «" + city.city + "»: سقف قیمت معتبر نیست.")
        } else if (
          isNum(city.basePrice) &&
          city.priceMax > 0 &&
          city.priceMax < city.basePrice
        ) {
          pushError("شهر «" + city.city + "»: سقف قیمت کمتر از قیمت پایه است.")
        }
      }

      for (const [value, label] of [
        [city.coefficient, "ضریب عادی"],
        [city.remoteCoefficient, "ضریب دورافتادگی"],
        [city.mountainCoefficient, "ضریب کوهستانی"],
        [city.islandCoefficient, "ضریب جزیره"],
      ] as Array<[unknown, string]>) {
        if (value === undefined || value === null) continue
        if (!isNum(value) || value <= 0) {
          pushError("شهر «" + city.city + "» — " + label + ": باید بزرگ‌تر از صفر باشد.")
        } else if (value > MAX_MULTIPLIER) {
          pushError("شهر «" + city.city + "» — " + label + ": ضریب غیرمنطقی است.")
        }
      }

      if (city.zone !== "tehran-province" && city.zone !== "intercity") {
        pushError("شهر «" + city.city + "»: منطقه نامعتبر است.")
      }
      if (!["high", "medium", "low"].includes(String(city.confidence))) {
        pushError("شهر «" + city.city + "»: سطح اطمینان نامعتبر است.")
      }
    }

    for (const [key, count] of seenCities) {
      if (count > 1) {
        pushError(
          "شهر تکراری: «" + key.split("|")[0] + "» " + count + " بار در جدول آمده است.",
        )
      }
    }
  }

  /* ══ ۴) پله‌های مسافت ══════════════════════════════════ */

  if (!Array.isArray(config.distanceBands) || config.distanceBands.length === 0) {
    pushError("پله‌های مسافت: حداقل یک پله لازم است.")
  } else {
    const ranges: Range[] = []
    for (const band of config.distanceBands) {
      const label = isStr(band?.label)
        ? band.label
        : isStr(band?.id)
          ? band.id
          : "بدون نام"
      if (!isNum(band.fromKm) || band.fromKm < 0) {
        pushError("پله مسافت «" + label + "»: مقدار شروع معتبر نیست.")
        continue
      }
      if (band.toKm !== null && (!isNum(band.toKm) || band.toKm < 0)) {
        pushError("پله مسافت «" + label + "»: مقدار پایان معتبر نیست.")
        continue
      }
      if (!isNum(band.perKm) || band.perKm < 0) {
        pushError("پله مسافت «" + label + "»: نرخ هر کیلومتر منفی یا نامعتبر است.")
      }
      if (band.enabled) ranges.push({ from: band.fromKm, to: band.toKm, label })
    }
    checkRanges(ranges, "پله‌های مسافت", pushError, pushWarning)
  }

  /* ══ ۵) بیمه ═══════════════════════════════════════════ */

  const insurance = config.insurance
  if (!isNum(insurance.defaultFee) || insurance.defaultFee < 0) {
    pushError("بیمه: مبلغ پیش‌فرض منفی یا نامعتبر است.")
  }
  if (!Array.isArray(insurance.brackets) || insurance.brackets.length === 0) {
    pushError("بیمه: حداقل یک پله ارزش لازم است.")
  } else {
    const ranges: Range[] = []
    for (const bracket of insurance.brackets) {
      const label = isStr(bracket?.label)
        ? bracket.label
        : isStr(bracket?.id)
          ? bracket.id
          : "بدون نام"
      if (!isNum(bracket.percent) || bracket.percent < 0 || bracket.percent > 100) {
        pushError("بیمه «" + label + "»: درصد بیمه باید بین ۰ تا ۱۰۰ باشد.")
      }
      for (const [value, fieldLabel] of [
        [bracket.minFee, "حداقل مبلغ"],
        [bracket.maxFee, "سقف مبلغ"],
        [bracket.fromValue, "از ارزش"],
      ] as Array<[unknown, string]>) {
        if (!isNum(value))
          pushError("بیمه «" + label + "» — " + fieldLabel + ": مقدار عددی معتبر نیست.")
        else if (value < 0)
          pushError("بیمه «" + label + "» — " + fieldLabel + ": مقدار منفی مجاز نیست.")
      }
      if (bracket.toValue !== null && (!isNum(bracket.toValue) || bracket.toValue < 0)) {
        pushError("بیمه «" + label + "» — تا ارزش: مقدار معتبر نیست.")
      }
      if (
        isNum(bracket.maxFee) &&
        bracket.maxFee > 0 &&
        isNum(bracket.minFee) &&
        bracket.minFee > bracket.maxFee
      ) {
        pushError("بیمه «" + label + "»: حداقل مبلغ از سقف آن بیشتر است.")
      }
      if (bracket.enabled && isNum(bracket.fromValue)) {
        ranges.push({ from: bracket.fromValue, to: bracket.toValue, label })
      }
    }
    checkRanges(ranges, "پله‌های ارزش بیمه", pushError, pushWarning)
  }

  /* ══ ۶) بارنامه ════════════════════════════════════════ */

  const waybill = config.waybill
  if (!["fixed", "percentage", "per_km"].includes(String(waybill.mode))) {
    pushError("بارنامه: روش محاسبه نامعتبر است.")
  }
  for (const [value, label] of [
    [waybill.fixedAmount, "مبلغ ثابت"],
    [waybill.perKm, "نرخ هر کیلومتر"],
    [waybill.minAmount, "حداقل مبلغ"],
    [waybill.maxAmount, "سقف مبلغ"],
  ] as Array<[unknown, string]>) {
    if (!isNum(value)) pushError("بارنامه — " + label + ": مقدار عددی معتبر نیست.")
    else if (value < 0) pushError("بارنامه — " + label + ": مقدار منفی مجاز نیست.")
  }
  if (!isNum(waybill.percent) || waybill.percent < 0 || waybill.percent > 100) {
    pushError("بارنامه — درصد: باید بین ۰ تا ۱۰۰ باشد.")
  }
  if (
    isNum(waybill.maxAmount) &&
    waybill.maxAmount > 0 &&
    isNum(waybill.minAmount) &&
    waybill.minAmount > waybill.maxAmount
  ) {
    pushError("بارنامه: حداقل مبلغ از سقف آن بیشتر است.")
  }

  /* ══ ۶.۵) بارنامه و بیمه‌نامه بر پایه ارزش خودرو ══════ */

  const docs = config.documentFees
  if (!docs || typeof docs !== "object") {
    pushError("بارنامه و بیمه‌نامه: این بخش در پیکربندی وجود ندارد.")
  } else {
    if (!["ceil", "proportional"].includes(String(docs.stepRounding))) {
      pushError("بارنامه و بیمه‌نامه: روش شمارش پله نامعتبر است.")
    }
    for (const [value, label] of [
      [docs.feePerStep, "مبلغ هر پله"],
      [docs.minAmount, "حداقل مبلغ"],
      [docs.maxAmount, "سقف مبلغ"],
      [docs.defaultVehicleValue, "ارزش پیش‌فرض خودرو"],
    ] as Array<[unknown, string]>) {
      if (!isNum(value))
        pushError("بارنامه و بیمه‌نامه — " + label + ": مقدار عددی معتبر نیست.")
      else if (value < 0)
        pushError("بارنامه و بیمه‌نامه — " + label + ": مقدار منفی مجاز نیست.")
    }
    if (!isNum(docs.valueStep) || docs.valueStep <= 0) {
      pushError(
        "بارنامه و بیمه‌نامه — پله ارزش خودرو: باید بزرگ‌تر از صفر باشد (تقسیم بر صفر می‌شود).",
      )
    }
    if (
      isNum(docs.maxAmount) &&
      docs.maxAmount > 0 &&
      isNum(docs.minAmount) &&
      docs.minAmount > docs.maxAmount
    ) {
      pushError("بارنامه و بیمه‌نامه: حداقل مبلغ از سقف آن بیشتر است.")
    }
  }

  /* ══ ۷) ضرایب ═════════════════════════════════════════ */

  const tables: Array<[string, unknown]> = [
    ["ضریب نوع خودرو", config.coefficients.vehicle],
    ["ضریب وضعیت خودرو", config.coefficients.condition],
    ["ضریب زمان‌بندی", config.coefficients.timing],
  ]
  for (const [tableLabel, table] of tables) {
    if (!Array.isArray(table) || table.length === 0) {
      pushError(tableLabel + ": جدول خالی است.")
      continue
    }
    const seen = new Set<string>()
    for (const entry of table) {
      const label = isStr(entry?.label)
        ? entry.label
        : isStr(entry?.id)
          ? entry.id
          : "بدون نام"
      if (!isStr(entry?.id)) {
        pushError(tableLabel + " «" + label + "»: شناسه خالی است.")
        continue
      }
      if (seen.has(entry.id)) pushError(tableLabel + ": شناسه تکراری «" + entry.id + "».")
      seen.add(entry.id)

      if (!isNum(entry.value) || entry.value <= 0) {
        pushError(
          tableLabel + " «" + label + "»: ضریب باید بزرگ‌تر از صفر باشد (۱ یعنی بی‌اثر).",
        )
      } else if (entry.value > MAX_MULTIPLIER) {
        pushError(
          tableLabel +
            " «" +
            label +
            "»: ضریب غیرمنطقی است (بیش از " +
            MAX_MULTIPLIER +
            ").",
        )
      }
    }
  }

  /* ══ ۸) زنجیره جایگزین و برآورد استانی ═══════════════════ */

  const allowedSources = ["city-tariff", "distance-engine", "regional-estimate"]
  if (!Array.isArray(config.fallbackChain) || config.fallbackChain.length === 0) {
    pushError("زنجیره جایگزین: حداقل یک روش لازم است.")
  } else {
    for (const step of config.fallbackChain) {
      if (!allowedSources.includes(String(step.source))) {
        pushError("زنجیره جایگزین: روش ناشناخته «" + String(step.source) + "».")
      }
    }
    if (!config.fallbackChain.some((step) => step.enabled)) {
      pushError("زنجیره جایگزین: هر سه روش خاموش‌اند؛ موتور قیمتی نخواهد داد.")
    }
  }

  /* ══ ۸ـ۵) یدک‌کش — ساختار و محدوده‌ها ═══════════════ */

  const yk = config.yadakKesh
  if (!yk || typeof yk !== "object") {
    pushError("یدک‌کش: بخش قواعد یدک‌کش وجود ندارد یا شیء معتبری نیست.")
  } else {
    if (!isBool(yk.enabled)) pushError("یدک‌کش: کلید فعال/غیرفعال مقدار معتبر ندارد.")
    if (!isStr(yk.serviceId)) pushError("یدک‌کش: شناسه سرویس خالی است.")

    const yadakMoney: Array<[unknown, string]> = [
      [yk.baseFee, "هزینه پایه"],
      [yk.perKm, "نرخ هر کیلومتر"],
      [yk.minTransportCharge, "حداقل هزینه حمل"],
      [yk.maxTransportCharge, "سقف هزینه حمل"],
      [yk.maxVehicleSurcharge, "سقف اضافه‌بهای نوع خودرو"],
      [yk.maxConditionSurcharge, "سقف اضافه‌بهای وضعیت خودرو"],
      [yk.parkingFee, "هزینه خروج از پارکینگ"],
      [yk.waitingPerMinute, "نرخ هر دقیقه انتظار"],
      [yk.extraStopFee, "هزینه توقف اضافه"],
      [yk.maxScheduledDiscount, "سقف تخفیف رزرو"],
    ]
    for (const [value, label] of yadakMoney) {
      if (!isNum(value)) pushError("یدک‌کش — " + label + ": مقدار عددی معتبر نیست.")
      else if (value < 0) pushError("یدک‌کش — " + label + ": مقدار منفی مجاز نیست.")
    }

    const yadakPercents: Array<[unknown, string]> = [
      [yk.maxCombinedModifierPercent, "سقف جمع درصدهای شرایط خاص"],
      [yk.scheduledDiscountPercent, "درصد تخفیف رزرو"],
      [yk.rangeSpreadPercent, "پهنای بازه اعلامی"],
      [yk.maxRangeSpreadPercent, "سقف پهنای بازه"],
    ]
    for (const [value, label] of yadakPercents) {
      if (!isNum(value) || value < 0 || value > 100) {
        pushError("یدک‌کش — " + label + ": باید بین ۰ تا ۱۰۰ باشد.")
      }
    }

    for (const [value, label] of [
      [yk.nightFromHour, "شروع ساعت شب یدک‌کش"],
      [yk.nightToHour, "پایان ساعت شب یدک‌کش"],
    ] as Array<[unknown, string]>) {
      if (!isNum(value) || !Number.isInteger(value) || value < 0 || value > 23) {
        pushError("یدک‌کش — " + label + ": باید عدد صحیح بین ۰ تا ۲۳ باشد.")
      }
    }

    /* ══ ۸ـ۵ـا) ساختار پنج‌گروهی نرخ‌نامه ═════════════
     *
     * این بخش قلب قیمت یدک‌کش است. اگر یک بلوب خراب از KV بیاید و اینجا
     * متوقف نشود، موتور یا قیمت جعلی تولید می‌کند یا همه سفارش‌ها را به
     * استعلام می‌فرستد — هر دو برای کسب‌وکار مخرب‌اند.
     */

    if (!Array.isArray(yk.groups)) {
      pushError("یدک‌کش — گروه‌های نرخ‌نامه: فهرست گروه‌ها وجود ندارد.")
    } else {
      const seenGroups = new Set<number>()
      for (const raw of yk.groups) {
        const group = raw as Record<string, unknown>
        const id = group?.id
        if (!isNum(id) || ![1, 2, 3, 4, 5].includes(id)) {
          pushError("یدک‌کش — گروه نرخ‌نامه: شناسه گروه باید یکی از ۱ تا ۵ باشد.")
          continue
        }
        if (seenGroups.has(id)) pushError(`یدک‌کش — گروه ${id} دو بار تعریف شده است.`)
        seenGroups.add(id)

        const mode = group?.pricingMode
        if (mode !== "formula" && mode !== "quote") {
          pushError(`یدک‌کش — گروه ${id}: روش قیمت‌گذاری باید «formula» یا «quote» باشد.`)
        }
        for (const [value, label] of [
          [group?.entryFee, "ورودی"],
          [group?.perKm, "نرخ کیلومتری"],
        ] as Array<[unknown, string]>) {
          if (!isNum(value) || value < 0) {
            pushError(`یدک‌کش — گروه ${id} — ${label}: مقدار عددی معتبر نیست.`)
          }
        }
        if (
          mode === "quote" &&
          (isNum(group?.entryFee) ? (group.entryFee as number) : 0) > 0
        ) {
          pushError(`یدک‌کش — گروه ${id} توافقی است و نباید ورودی عددی داشته باشد.`)
        }
        const flatbed = group?.flatbed as
          { entryFee?: unknown; perKm?: unknown } | undefined
        if (flatbed != null) {
          for (const [value, label] of [
            [flatbed.entryFee, "ورودی کفی"],
            [flatbed.perKm, "کیلومتری کفی"],
          ] as Array<[unknown, string]>) {
            if (!isNum(value) || value < 0) {
              pushError(`یدک‌کش — گروه ${id} — ${label}: مقدار عددی معتبر نیست.`)
            } else if (mode === "formula" && group?.enabled === true && value <= 0) {
              pushError(
                `یدک‌کش — گروه ${id} — ${label}: گروه فعال باید عدد مثبت داشته باشد.`,
              )
            }
          }
        }
        if (mode === "formula" && group?.enabled === true) {
          if (!isNum(group?.entryFee) || (group.entryFee as number) <= 0) {
            pushError(`یدک‌کش — گروه ${id}: گروه فعال باید ورودی مثبت داشته باشد.`)
          }
          if (!isNum(group?.perKm) || (group.perKm as number) <= 0) {
            pushError(`یدک‌کش — گروه ${id}: گروه فعال باید نرخ کیلومتری مثبت داشته باشد.`)
          }
        }
      }
      for (const required of [1, 2, 3, 4, 5]) {
        if (!seenGroups.has(required)) {
          pushError(`یدک‌کش — گروه ${required} نرخ‌نامه حذف شده است.`)
        }
      }
    }

    if (!Array.isArray(yk.vehicles)) {
      pushError("یدک‌کش — کاتالوگ خودرو: فهرست خودروها وجود ندارد.")
    } else {
      if (yk.vehicles.length === 0) {
        pushWarning(
          "یدک‌کش — کاتالوگ خودرو خالی است؛ همه سفارش‌ها به استعلام خواهند رفت.",
        )
      }
      const seenVehicleIds = new Set<string>()
      for (const raw of yk.vehicles) {
        const vehicle = raw as Record<string, unknown>
        if (!isStr(vehicle?.id)) {
          pushError("یدک‌کش — کاتالوگ خودرو: ردیفی بدون شناسه وجود دارد.")
          continue
        }
        if (seenVehicleIds.has(vehicle.id)) {
          pushError(`یدک‌کش — کاتالوگ خودرو: شناسه تکراری «${vehicle.id}».`)
        }
        seenVehicleIds.add(vehicle.id)

        const tg = vehicle?.tariffGroup
        if (tg !== null && (!isNum(tg) || ![1, 2, 3, 4, 5].includes(tg))) {
          pushError(`یدک‌کش — خودروی «${vehicle.id}»: گروه تعرفه نامعتبر است.`)
        }
        if (tg === null && vehicle?.needsReview !== true) {
          pushError(
            `یدک‌کش — خودروی «${vehicle.id}»: بدون گروه است ولی برای بررسی علامت‌گذاری نشده.`,
          )
        }
        if (!Array.isArray(vehicle?.aliases)) {
          pushError(`یدک‌کش — خودروی «${vehicle.id}»: فهرست نام‌های دیگر معتبر نیست.`)
        }
        if (!isStr(vehicle?.source) || !vehicle.source.trim()) {
          pushWarning(`یدک‌کش — خودروی «${vehicle.id}»: منبع نگاشت ثبت نشده است.`)
        }
      }
    }

    if (!Array.isArray(yk.specialConditions)) {
      pushError("یدک‌کش — شرایط ویژه: فهرست شرایط وجود ندارد.")
    } else {
      for (const raw of yk.specialConditions) {
        const row = raw as Record<string, unknown>
        if (!isStr(row?.id)) {
          pushError("یدک‌کش — شرایط ویژه: ردیفی بدون شناسه وجود دارد.")
          continue
        }
        if (row?.mode !== "percent" && row?.mode !== "quote") {
          pushError(`یدک‌کش — شرایط «${row.id}»: روش باید «percent» یا «quote» باشد.`)
        }
        if (
          !isNum(row?.percent) ||
          (row.percent as number) < 0 ||
          (row.percent as number) > 100
        ) {
          pushError(`یدک‌کش — شرایط «${row.id}»: درصد باید بین ۰ تا ۱۰۰ باشد.`)
        }
      }
    }

    if (yk.modifierStacking !== "sum" && yk.modifierStacking !== "max") {
      pushError("یدک‌کش — قاعده جمع شرایط خاص باید «sum» یا «max» باشد.")
    }
    if (yk.modifierBase !== "tariff-only" && yk.modifierBase !== "transport-total") {
      pushError("یدک‌کش — مبنای درصد شرایط خاص معتبر نیست.")
    }

    const rounding = yk.distanceRounding as Record<string, unknown> | undefined
    if (!rounding || typeof rounding !== "object") {
      pushError("یدک‌کش — قاعده گرد کردن مسافت تعریف نشده است.")
    } else {
      if (!["exact", "ceil", "floor", "nearest"].includes(String(rounding.mode))) {
        pushError("یدک‌کش — روش گرد کردن مسافت معتبر نیست.")
      }
      if (!isNum(rounding.stepKm) || (rounding.stepKm as number) <= 0) {
        pushError("یدک‌کش — گام گرد کردن مسافت باید مثبت باشد.")
      }
      if (!isNum(rounding.minimumKm) || (rounding.minimumKm as number) < 0) {
        pushError("یدک‌کش — حداقل کیلومتر محاسبه نمی‌تواند منفی باشد.")
      }
    }

    const doc = yk.document as Record<string, unknown> | undefined
    if (!doc || typeof doc !== "object") {
      pushWarning("یدک‌کش — مشخصات سند نرخ‌نامه ثبت نشده است.")
    } else if (doc.verificationStatus !== "confirmed") {
      pushWarning(
        `یدک‌کش — سال نرخ‌نامه قطعی نیست (متن چاپ‌شده: ${String(doc.documentYear)}، نام فایل: ${String(doc.filenameYear)}).`,
      )
    }

    if (!isNum(yk.includedKm) || yk.includedKm < 0) {
      pushError("یدک‌کش — کیلومترهای گنجانده‌شده: مقدار معتبر نیست.")
    }
    if (!isNum(yk.maxRecommendedKm) || yk.maxRecommendedKm < 0) {
      pushError("یدک‌کش — بیشترین مسافت توصیه‌شده: مقدار معتبر نیست.")
    }
    if (
      isNum(yk.minTransportCharge) &&
      isNum(yk.maxTransportCharge) &&
      yk.maxTransportCharge > 0 &&
      yk.maxTransportCharge < yk.minTransportCharge
    ) {
      pushError("یدک‌کش: سقف هزینه حمل از حداقل آن کمتر است.")
    }

    const checkSurchargeRows = (rows: typeof yk.vehicleSurcharges, label: string) => {
      if (!Array.isArray(rows)) {
        pushError("یدک‌کش — " + label + ": باید فهرست باشد.")
        return
      }
      const seenSurcharge = new Set<string>()
      for (const row of rows) {
        const name = isStr(row?.label) ? row.label : isStr(row?.id) ? row.id : "بدون نام"
        if (!isStr(row?.id)) {
          pushError("یدک‌کش — " + label + ": ردیفی بدون شناسه وجود دارد.")
          continue
        }
        if (seenSurcharge.has(row.id)) {
          pushError("یدک‌کش — " + label + ": شناسه «" + row.id + "» دو بار آمده است.")
        }
        seenSurcharge.add(row.id)
        if (!isNum(row.amount) || row.amount < 0) {
          pushError("یدک‌کش — " + label + " «" + name + "»: مبلغ معتبر نیست.")
        }
        if (!isBool(row.enabled)) {
          pushError("یدک‌کش — " + label + " «" + name + "»: کلید فعال مقدار معتبر ندارد.")
        }
      }
    }
    checkSurchargeRows(yk.vehicleSurcharges, "اضافه‌بهای نوع خودرو")
    checkSurchargeRows(yk.conditionSurcharges, "اضافه‌بهای وضعیت خودرو")

    if (!Array.isArray(yk.modifiers)) {
      pushError("یدک‌کش — شرایط خاص: باید فهرست باشد.")
    } else {
      for (const modifier of yk.modifiers) {
        const name = isStr(modifier?.label)
          ? modifier.label
          : isStr(modifier?.id)
            ? modifier.id
            : "بدون نام"
        if (!isNum(modifier?.percent) || modifier.percent < 0 || modifier.percent > 100) {
          pushError("یدک‌کش — شرط «" + name + "»: درصد باید بین ۰ تا ۱۰۰ باشد.")
        }
        if (!isBool(modifier?.applies)) {
          pushError("یدک‌کش — شرط «" + name + "»: کلید اعمال‌پذیری مقدار معتبر ندارد.")
        }
      }
    }

    if (!Array.isArray(yk.distanceBands)) {
      pushError("یدک‌کش — پله‌های مسافت: باید فهرست باشد.")
    } else {
      const yadakRanges: Range[] = []
      for (const band of yk.distanceBands) {
        if (band?.enabled === false) continue
        if (!isNum(band?.fromKm) || band.fromKm < 0) {
          pushError("یدک‌کش — پله مسافت: مبدأ معتبر نیست.")
          continue
        }
        if (band.toKm !== null && (!isNum(band.toKm) || band.toKm <= band.fromKm)) {
          pushError("یدک‌کش — پله مسافت: سقف باید از مبدأ بزرگ‌تر باشد.")
          continue
        }
        if (!isNum(band.perKm) || band.perKm < 0) {
          pushError("یدک‌کش — پله مسافت: نرخ هر کیلومتر معتبر نیست.")
          continue
        }
        yadakRanges.push({
          from: band.fromKm,
          to: band.toKm,
          label: isStr(band.label) ? band.label : "پله",
        })
      }
      checkRanges(yadakRanges, "یدک‌کش — پله‌های مسافت", pushError, pushWarning)
    }

    if (!Array.isArray(yk.addOns)) {
      pushError("یدک‌کش — افزودنی‌ها: باید فهرست باشد.")
    } else {
      const seenAddOn = new Set<string>()
      for (const addOn of yk.addOns) {
        const name = isStr(addOn?.title)
          ? addOn.title
          : isStr(addOn?.id)
            ? addOn.id
            : "بدون نام"
        if (!isStr(addOn?.id)) {
          pushError("یدک‌کش — افزودنی‌ها: افزودنی‌ای بدون شناسه وجود دارد.")
          continue
        }
        if (seenAddOn.has(addOn.id)) {
          pushError("یدک‌کش — افزودنی تکراری: شناسه «" + addOn.id + "» دو بار آمده است.")
        }
        seenAddOn.add(addOn.id)
        if (!isStr(addOn.title))
          pushError("یدک‌کش — افزودنی «" + name + "»: نام خالی است.")
        if (!isNum(addOn.amount) || addOn.amount < 0) {
          pushError("یدک‌کش — افزودنی «" + name + "»: مبلغ معتبر نیست.")
        }
        if (!isBool(addOn.enabled) || !isBool(addOn.defaultSelected)) {
          pushError("یدک‌کش — افزودنی «" + name + "»: کلیدهای روشن/خاموش معتبر نیستند.")
        }
      }
    }
  }

  if (Array.isArray(config.regionalEstimates)) {
    for (const region of config.regionalEstimates) {
      const label = isStr(region?.province) ? region.province : "بدون نام"
      if (!isNum(region.estimatedBasePrice) || region.estimatedBasePrice < 0) {
        pushError("برآورد استانی «" + label + "»: قیمت پایه منفی یا نامعتبر است.")
      }
      if (!isNum(region.coefficient) || region.coefficient <= 0) {
        pushError("برآورد استانی «" + label + "»: ضریب باید بزرگ‌تر از صفر باشد.")
      }
    }
  }

  /* ══ ۹) اعتبارسنج تجاری (همان قوانین پنل) ═══════════════ */

  try {
    const report = validateConfig(config)
    for (const issue of report.errors) pushError(issue.section + ": " + issue.message)
    for (const issue of report.warnings) pushWarning(issue.section + ": " + issue.message)
  } catch {
    pushError("اعتبارسنجی تجاری اجرا نشد؛ ساختار پیکربندی خراب است.")
  }

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, config, warnings }
}
