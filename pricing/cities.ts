/**
 * pricing/cities.ts — جست‌وجو و مدیریت فهرست شهرها
 * ══════════════════════════════════════════════════════
 * تنها مسئولیت: پیدا کردن شهر، جست‌وجو، و ورود/خروج CSV.
 * هیچ محاسبه قیمتی اینجا انجام نمی‌شود (آن کار tariff-table.ts است).
 */

import type { CityTariff, Confidence } from "./types"

/** یکسان‌سازی نام فارسی تا «قائم‌شهر» و «قایم شهر» یکی حساب شوند */
export function normalizeCityName(input: string): string {
  return String(input ?? "")
    .replace(/\u064a/g, "\u06cc")
    .replace(/\u0643/g, "\u06a9")
    .replace(/\u0623|\u0625|\u0622/g, "\u0627")
    .replace(/\u0629/g, "\u0647")
    .replace(/[\u200c\u200f\u200e]/g, " ")
    .replace(/[\u064b-\u0652]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

/** آیا این نام به تهران اشاره دارد؟ (مبدأ جدول تعرفه همیشه تهران است) */
export function isTehran(name: string | null | undefined): boolean {
  if (!name) return false
  const n = normalizeCityName(name)
  return n === "تهران" || n.startsWith("تهران ") || n.includes("شهر تهران")
}

/** پیدا کردن دقیق یک شهر در جدول (با در نظر گرفتن نام‌های دیگر) */
export function findCity(
  cities: CityTariff[],
  name: string | null | undefined,
): CityTariff | undefined {
  if (!name) return undefined
  const target = normalizeCityName(name)
  if (!target) return undefined

  let alias: CityTariff | undefined
  for (const c of cities) {
    if (normalizeCityName(c.city) === target) return c
    if (!alias && c.aliases?.some((a) => normalizeCityName(a) === target)) alias = c
  }
  if (alias) return alias

  // تطابق جزئی — مثلاً «بندرعباس، هرمزگان» باید به «بندرعباس» برسد
  for (const c of cities) {
    const n = normalizeCityName(c.city)
    if (target.includes(n) || n.includes(target)) return c
  }
  return undefined
}

/** جست‌وجوی آزاد برای جدول پنل مدیریت */
export function searchCities(cities: CityTariff[], query: string): CityTariff[] {
  const q = normalizeCityName(query)
  if (!q) return cities
  return cities.filter(
    (c) =>
      normalizeCityName(c.city).includes(q) ||
      normalizeCityName(c.province).includes(q) ||
      (c.aliases ?? []).some((a) => normalizeCityName(a).includes(q)) ||
      normalizeCityName(c.notes ?? "").includes(q),
  )
}

/** فهرست استان‌های موجود به ترتیب الفبا */
export function listProvinces(cities: CityTariff[]): string[] {
  return [...new Set(cities.map((c) => c.province))].sort((a, b) =>
    a.localeCompare(b, "fa"),
  )
}

export type CityStats = {
  total: number
  enabled: number
  provinces: number
  tehranProvince: number
  intercity: number
  needsReview: number
  byConfidence: Record<Confidence, number>
}

/** آمار خلاصه برای کارت‌های بالای پنل */
export function cityStats(cities: CityTariff[]): CityStats {
  const byConfidence: Record<Confidence, number> = { high: 0, medium: 0, low: 0 }
  let enabled = 0
  let tehranProvince = 0
  let intercity = 0
  for (const c of cities) {
    byConfidence[c.confidence]++
    if (c.enabled) enabled++
    if (c.zone === "tehran-province") tehranProvince++
    else intercity++
  }
  return {
    total: cities.length,
    enabled,
    provinces: listProvinces(cities).length,
    tehranProvince,
    intercity,
    needsReview: byConfidence.low + byConfidence.medium,
    byConfidence,
  }
}

/** ویرایش گروهی: اعمال یک تغییر روی چند شهر هم‌زمان */
export type BulkCityEdit = {
  /** درصد تغییر قیمت پایه (مثلاً ۱۰ = ۱۰٪ گران‌تر) */
  adjustPercent?: number
  /** تعیین مستقیم قیمت پایه */
  setBasePrice?: number
  setCoefficient?: number
  setRemoteCoefficient?: number
  setMountainCoefficient?: number
  setIslandCoefficient?: number
  setEnabled?: boolean
  setProvince?: string
  setNotes?: string
  setConfidence?: Confidence
}

export function applyBulkEdit(
  cities: CityTariff[],
  selectedKeys: Set<string>,
  edit: BulkCityEdit,
): CityTariff[] {
  return cities.map((c) => {
    if (!selectedKeys.has(cityKey(c))) return c
    const next: CityTariff = { ...c }
    if (edit.setBasePrice != null)
      next.basePrice = Math.max(0, Math.round(edit.setBasePrice))
    if (edit.adjustPercent != null) {
      next.basePrice = Math.max(
        0,
        Math.round(next.basePrice * (1 + edit.adjustPercent / 100)),
      )
      if (next.priceMax != null)
        next.priceMax = Math.max(
          0,
          Math.round(next.priceMax * (1 + edit.adjustPercent / 100)),
        )
    }
    if (edit.setCoefficient != null) next.coefficient = edit.setCoefficient
    if (edit.setRemoteCoefficient != null)
      next.remoteCoefficient = edit.setRemoteCoefficient
    if (edit.setMountainCoefficient != null)
      next.mountainCoefficient = edit.setMountainCoefficient
    if (edit.setIslandCoefficient != null)
      next.islandCoefficient = edit.setIslandCoefficient
    if (edit.setEnabled != null) next.enabled = edit.setEnabled
    if (edit.setProvince) next.province = edit.setProvince
    if (edit.setNotes != null) next.notes = edit.setNotes
    if (edit.setConfidence) next.confidence = edit.setConfidence
    return next
  })
}

/** کلید یکتای هر ردیف (شهر + استان) */
export function cityKey(c: CityTariff): string {
  return `${normalizeCityName(c.city)}|${normalizeCityName(c.province)}`
}

/* ───────────────────────────── CSV ────────────────────────────── */

const CSV_COLUMNS = [
  "شهر",
  "استان",
  "قیمت پایه",
  "سقف بازه",
  "منطقه",
  "ضریب پیش‌فرض",
  "ضریب دوردست",
  "ضریب کوهستانی",
  "ضریب جزیره",
  "فعال",
  "نام‌های دیگر",
  "اطمینان",
  "منبع",
  "آخرین به‌روزرسانی",
  "یادداشت",
] as const

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** خروجی CSV — با BOM تا اکسل فارسی را درست نشان دهد */
export function citiesToCsv(cities: CityTariff[]): string {
  const rows = [CSV_COLUMNS.join(",")]
  for (const c of cities) {
    rows.push(
      [
        c.city,
        c.province,
        c.basePrice,
        c.priceMax ?? "",
        c.zone === "tehran-province" ? "استان تهران" : "بین‌شهری",
        c.coefficient ?? 1,
        c.remoteCoefficient ?? 1,
        c.mountainCoefficient ?? 1,
        c.islandCoefficient ?? 1,
        c.enabled ? "بله" : "خیر",
        (c.aliases ?? []).join(" | "),
        c.confidence,
        c.sourceImage,
        c.lastUpdated,
        c.notes ?? "",
      ]
        .map(csvCell)
        .join(","),
    )
  }
  return "\uFEFF" + rows.join("\n")
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ""
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') inQ = false
      else cur += ch
    } else if (ch === '"') inQ = true
    else if (ch === ",") {
      out.push(cur)
      cur = ""
    } else cur += ch
  }
  out.push(cur)
  return out
}

export type CsvImportResult = {
  cities: CityTariff[]
  added: number
  updated: number
  skipped: number
  errors: string[]
}

/**
 * ورود CSV — ردیف‌های موجود به‌روز و ردیف‌های جدید اضافه می‌شوند.
 * هیچ‌وقت چیزی حذف نمی‌شود — حذف فقط دستی از جدول انجام می‌شود.
 */
export function citiesFromCsv(csv: string, existing: CityTariff[]): CsvImportResult {
  const errors: string[] = []
  const text = csv.replace(/^\uFEFF/, "").trim()
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) {
    return {
      cities: existing,
      added: 0,
      updated: 0,
      skipped: 0,
      errors: ["فایل خالی است یا فقط سرستون دارد."],
    }
  }

  const map = new Map(existing.map((c) => [cityKey(c), { ...c }]))
  let added = 0
  let updated = 0
  let skipped = 0

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i])
    const city = (cells[0] ?? "").trim()
    const province = (cells[1] ?? "").trim()
    const basePrice = Number(String(cells[2] ?? "").replace(/[^\d.-]/g, ""))

    if (!city || !province) {
      skipped++
      errors.push(`ردیف ${i + 1}: نام شهر یا استان خالی است.`)
      continue
    }
    if (!Number.isFinite(basePrice) || basePrice < 0) {
      skipped++
      errors.push(`ردیف ${i + 1} (${city}): قیمت پایه معتبر نیست.`)
      continue
    }

    const priceMaxRaw = Number(String(cells[3] ?? "").replace(/[^\d.-]/g, ""))
    const num = (idx: number, fallback: number) => {
      const n = Number(String(cells[idx] ?? "").replace(/[^\d.-]/g, ""))
      return Number.isFinite(n) && n > 0 ? n : fallback
    }

    const key = `${normalizeCityName(city)}|${normalizeCityName(province)}`
    const prev = map.get(key)
    const row: CityTariff = {
      city,
      province,
      basePrice: Math.round(basePrice),
      priceMax:
        Number.isFinite(priceMaxRaw) && priceMaxRaw > 0
          ? Math.round(priceMaxRaw)
          : undefined,
      zone: (cells[4] ?? "").includes("تهران") ? "tehran-province" : "intercity",
      coefficient: num(5, 1),
      remoteCoefficient: num(6, 1),
      mountainCoefficient: num(7, 1),
      islandCoefficient: num(8, 1),
      enabled: !(cells[9] ?? "").includes("خیر"),
      aliases: (cells[10] ?? "")
        .split("|")
        .map((s) => s.trim())
        .filter(Boolean),
      confidence:
        ((cells[11] ?? "").trim() as Confidence) || prev?.confidence || "medium",
      sourceImage: (cells[12] ?? "").trim() || prev?.sourceImage || "ورود دستی CSV",
      lastUpdated: (cells[13] ?? "").trim() || prev?.lastUpdated || "",
      notes: (cells[14] ?? "").trim() || undefined,
    }
    if (!["high", "medium", "low"].includes(row.confidence)) row.confidence = "medium"

    if (prev) updated++
    else added++
    map.set(key, row)
  }

  return { cities: [...map.values()], added, updated, skipped, errors }
}
