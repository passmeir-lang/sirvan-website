/**
 * pricing/diff.ts — تفاوت دو پیکربندی، به زبان آدمیزاد
 * ═════════════════════════════════════════════════
 * تنها مسئولیت: گرفتن دو پیکربندی و گفتن اینکه دقیقاً چه چیزی عوض شد.
 * خروجی در تاریخچهی KV ذخیره می‌شود تا مالک بدون دانش فنی بفهمد
 * در هر ذخیره چه اتفاقی افتاده و بتواند با خیال راحت برگردد.
 */

import type { DiffEntry } from "./kv-schema"
import type { PricingConfig } from "./types"

const SECTION_LABELS: Record<string, string> = {
  general: "تنظیمات عمومی",
  services: "سرویس‌ها",
  cities: "شهرها",
  distanceBands: "پله‌های مسافت",
  insurance: "بیمه",
  waybill: "بارنامه",
  documentFees: "بارنامه و بیمه‌نامه",
  coefficients: "ضرایب",
  vehicle: "نوع خودرو",
  condition: "وضعیت خودرو",
  timing: "زمان‌بندی",
  brackets: "پله‌های ارزش",
  fallbackChain: "زنجیره جایگزین",
  regionalEstimates: "برآورد استانی",
  label: "نام نسخه",
  inspection: "کارشناسی خودرو",
  yadakKesh: "یدک‌کش",
  vehicleSurcharges: "اضافه‌بهای نوع خودرو",
  conditionSurcharges: "اضافه‌بهای وضعیت خودرو",
  modifiers: "شرایط خاص",
  addOns: "خدمات افزودنی",
}

const FIELD_LABELS: Record<string, string> = {
  currency: "واحد پول",
  valueStep: "پله ارزش خودرو",
  feePerStep: "مبلغ هر پله",
  stepRounding: "روش شمارش پله",
  defaultVehicleValue: "ارزش پیش‌فرض خودرو",
  replacesInsuranceAndWaybill: "جایگزین بیمه و بارنامه قدیمی",
  categories: "دسته‌های فرم برآورد",
  subgroupId: "زیرمجموعه",
  cityPerKm: "نرخ هر کیلومتر داخل شهر",
  intercityPerKm: "نرخ هر کیلومتر بین‌شهری",
  minimumCharge: "حداقل مبلغ",
  maxDistanceKm: "بیشترین مسافت",
  nightCoefficient: "ضریب شب",
  nightFromHour: "شروع ساعت شب",
  nightToHour: "پایان ساعت شب",
  holidayCoefficient: "ضریب تعطیل",
  trafficCoefficient: "ضریب ترافیک",
  freeWaitingMinutes: "دقایق معطلی رایگان",
  waitingPerMinute: "نرخ معطلی هر دقیقه",
  parkingFee: "هزینه پارکینگ",
  loadingFee: "هزینه بارگیری",
  extraStopFee: "هزینه توقف اضافه",
  cityEntryFee: "ورودیه شهر",
  vatPercent: "درصد مالیات",
  vatEnabled: "مالیات",
  roundingEnabled: "گرد کردن",
  roundTo: "مضرب گرد کردن",
  roundingMode: "روش گرد کردن",
  rangeSpreadPercent: "پهنای بازه اعلامی",
  globalAdjustmentPercent: "تعدیل کلی",
  tariffVsDistanceWarnPercent: "آستانه هشدار تعرفه و کیلومتر",
  avgSpeedCityKmh: "سرعت متوسط داخل شهر",
  avgSpeedIntercityKmh: "سرعت متوسط بین‌شهری",
  basePrice: "قیمت پایه",
  priceMax: "سقف قیمت جدول",
  perKm: "نرخ هر کیلومتر",
  minPrice: "حداقل قیمت",
  maxPrice: "سقف قیمت",
  coefficient: "ضریب",
  remoteCoefficient: "ضریب دورافتادگی",
  mountainCoefficient: "ضریب کوهستانی",
  islandCoefficient: "ضریب جزیره",
  enabled: "فعال",
  visible: "نمایش در سایت",
  emergency: "اورژانسی",
  etaMinutes: "زمان رسیدن",
  priority: "اولویت",
  color: "رنگ",
  title: "عنوان",
  description: "توضیح",
  notes: "یادداشت",
  province: "استان",
  zone: "منطقه",
  confidence: "اطمینان",
  aliases: "نام‌های دیگر",
  fromKm: "از کیلومتر",
  toKm: "تا کیلومتر",
  fromValue: "از ارزش",
  toValue: "تا ارزش",
  percent: "درصد",
  minFee: "حداقل مبلغ",
  maxFee: "سقف مبلغ",
  defaultFee: "مبلغ پیش‌فرض",
  mode: "روش",
  fixedAmount: "مبلغ ثابت",
  minAmount: "حداقل مبلغ",
  maxAmount: "سقف مبلغ",
  intercityOnly: "فقط بین‌شهری",
  value: "مقدار",
  help: "راهنما",
  source: "روش",
  estimatedBasePrice: "قیمت پایه برآوردی",
  supportedVehicles: "خودروهای پشتیبانی‌شده",
  useCityTariff: "استفاده از جدول تعرفه",
  waybillApplies: "شامل بارنامه",
  insuranceApplies: "شامل بیمه",
  intercityCapable: "قابلیت بین‌شهری",
  needsDestination: "نیاز به مقصد",
  needsCondition: "نیاز به وضعیت خودرو",
  sourceImage: "منبع تصویر",
  lastUpdated: "آخرین به‌روزرسانی",
  serviceId: "شناسه سرویس",
  baseFee: "ورودی اعزام (هزینه پایه)",
  includedKm: "کیلومترهای گنجانده‌شده",
  minTransportCharge: "حداقل هزینه حمل",
  maxTransportCharge: "سقف هزینه حمل",
  maxRecommendedKm: "بیشترین مسافت توصیه‌شده",
  maxVehicleSurcharge: "سقف اضافه‌بهای نوع خودرو",
  maxConditionSurcharge: "سقف اضافه‌بهای وضعیت خودرو",
  maxCombinedModifierPercent: "سقف جمع درصدهای شرایط",
  parkingApplies: "شامل خروج از پارکینگ",
  loadingFeeApplies: "شامل هزینه بارگیری",
  vatApplies: "شامل مالیات",
  scheduledDiscountPercent: "درصد تخفیف رزرو",
  maxScheduledDiscount: "سقف تخفیف رزرو",
  maxRangeSpreadPercent: "سقف پهنای بازه",
  tariffSource: "منبع تعرفه",
  tariffEffectiveDate: "تاریخ اعتبار تعرفه",
  amount: "مبلغ",
  applies: "اعمال می‌شود",
  defaultSelected: "پیش‌فرض انتخاب‌شده",
}

function num(value: number): string {
  try {
    return new Intl.NumberFormat("fa-IR").format(value)
  } catch {
    return String(value)
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isPrimitive(value: unknown): boolean {
  return value === null || (typeof value !== "object" && typeof value !== "function")
}

export function formatDiffValue(value: unknown): string {
  if (value === undefined) return "—"
  if (value === null) return "خالی"
  if (typeof value === "boolean") return value ? "روشن" : "خاموش"
  if (typeof value === "number") return num(value)
  if (typeof value === "string") {
    if (!value.trim()) return "خالی"
    return value.length > 60 ? value.slice(0, 60) + "…" : value
  }
  if (Array.isArray(value)) return num(value.length) + " مورد"
  return "…"
}

/** کلید پایدار برای هر ردیف آرایه — تا جابه‌جایی ردیف‌ها تغییر شمرده نشود */
function keyOf(item: unknown, index: number): string {
  if (isPlainObject(item)) {
    if (typeof item.id === "string" && item.id) return item.id
    if (typeof item.city === "string" && item.city) {
      return typeof item.province === "string"
        ? item.city + "|" + item.province
        : item.city
    }
    if (typeof item.source === "string" && item.source) return item.source
    if (typeof item.province === "string" && item.province) return item.province
  }
  return "#" + String(index + 1)
}

function labelFor(path: string): string {
  const out: string[] = []
  for (const raw of path.split(".")) {
    if (!raw) continue
    const match = /^([A-Za-z0-9_]+)(?:\[(.+)\])?$/.exec(raw)
    if (!match) {
      out.push(raw)
      continue
    }
    const base = match[1]
    const rowKey = match[2]
    const label = SECTION_LABELS[base] ?? FIELD_LABELS[base] ?? base
    out.push(rowKey ? label + " «" + rowKey.split("|")[0] + "»" : label)
  }
  return out.length ? out.join(" › ") : "پیکربندی"
}

function walk(
  path: string,
  before: unknown,
  after: unknown,
  out: DiffEntry[],
  limit: number,
): void {
  if (out.length >= limit) return
  if (Object.is(before, after)) return

  if (isPlainObject(before) && isPlainObject(after)) {
    const keys = new Set<string>([...Object.keys(before), ...Object.keys(after)])
    for (const key of keys) {
      walk(path ? path + "." + key : key, before[key], after[key], out, limit)
      if (out.length >= limit) return
    }
    return
  }

  if (Array.isArray(before) && Array.isArray(after)) {
    if (before.every(isPrimitive) && after.every(isPrimitive)) {
      const beforeText = before.join("، ")
      const afterText = after.join("، ")
      if (beforeText !== afterText) {
        out.push({
          path,
          label: labelFor(path),
          before: beforeText || "—",
          after: afterText || "—",
        })
      }
      return
    }

    const beforeRows = new Map<string, unknown>()
    before.forEach((item, index) => beforeRows.set(keyOf(item, index), item))
    const afterRows = new Map<string, unknown>()
    after.forEach((item, index) => afterRows.set(keyOf(item, index), item))

    for (const [key, value] of beforeRows) {
      const rowPath = path + "[" + key + "]"
      if (!afterRows.has(key)) {
        out.push({
          path: rowPath,
          label: labelFor(rowPath),
          before: "موجود بود",
          after: "حذف شد",
        })
      } else {
        walk(rowPath, value, afterRows.get(key), out, limit)
      }
      if (out.length >= limit) return
    }
    for (const key of afterRows.keys()) {
      if (beforeRows.has(key)) continue
      const rowPath = path + "[" + key + "]"
      out.push({
        path: rowPath,
        label: labelFor(rowPath),
        before: "—",
        after: "اضافه شد",
      })
      if (out.length >= limit) return
    }
    return
  }

  out.push({
    path,
    label: labelFor(path),
    before: formatDiffValue(before),
    after: formatDiffValue(after),
  })
}

/** فیلدهایی که خودکار عوض می‌شوند و تغییر واقعی محسوب نمی‌شوند */
const IGNORED_ROOT_KEYS = ["updatedAt", "schemaVersion"] as const

export function diffConfigs(
  before: PricingConfig | null | undefined,
  after: PricingConfig,
  limit = 300,
): DiffEntry[] {
  const out: DiffEntry[] = []
  if (!before) return out

  const left = { ...before } as Record<string, unknown>
  const right = { ...after } as Record<string, unknown>
  for (const key of IGNORED_ROOT_KEYS) {
    delete left[key]
    delete right[key]
  }

  walk("", left, right, out, limit)
  return out
}

/** خلاصه یک‌خطی برای فهرست تاریخچه */
export function summarizeDiff(
  entries: DiffEntry[],
  fallback = "ذخیره بدون تغییر محتوا",
): string {
  if (entries.length === 0) return fallback
  const head = entries
    .slice(0, 2)
    .map((entry) => entry.label + ": " + entry.before + " ← " + entry.after)
    .join("، ")
  const rest = entries.length - Math.min(2, entries.length)
  return rest > 0 ? head + " و " + num(rest) + " تغییر دیگر" : head
}
