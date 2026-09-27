/**
 * pricing/special-vehicles.ts — دسته‌های حمل ویژه با «قیمت توافقی»
 * ══════════════════════════════════════════════════════
 * ون، مینی‌بوس، کامیونت، آمبولانس، بابکت، مینی‌بیل و لیفتراک.
 *
 * قاعدهٔ بنیادین این فایل — هرگز نقض نشود:
 *   این دسته‌ها هیچ عددی در موتور قیمت ندارند. نه قیمت پایه، نه نرخ
 *   کیلومتری، نه حداقل هزینه، نه بازه. به همین دلیل عمداً از نوع
 *   ServiceDefinition نیستند: اگر سرویس می‌بودند، موتور محاسبه مجبور بود
 *   basePrice و minPrice بگیرد و هر عددی که می‌گذاشتیم یک قیمت جعلی بود.
 *
 * جریان کار:
 *   کاربر دستهٔ ویژه را انتخاب می‌کند ← فرم کوتاه اطلاعات کلیدی ←
 *   نمایش «نیازمند استعلام» ← تماس / واتساپ / درخواست تماس اپراتور.
 */

/* ════════════════════ ۱) قرارداد داده ════════════════════ */

/** شناسهٔ داخلی دسته‌های حمل ویژه */
export type SpecialVehicleId =
  "van" | "minibus" | "kamyonet" | "ambulance" | "bobcat" | "mini-excavator" | "forklift"

/** یک دستهٔ حمل ویژه — همیشه توافقی */
export type SpecialVehicleCategory = {
  /** شناسهٔ یکتا (انگلیسی، بدون فاصله) — پس از انتشار تغییر ندهید */
  id: string
  /** کد داخلی دسته — برای هماهنگی تلفنی و دفتری */
  code: string
  /** نام قابل نمایش به مشتری */
  title: string
  /** توضیح کوتاه زیر نام دسته */
  description: string
  /**
   * فقط استعلامی؟ برای این دسته‌ها همیشه true است.
   * فیلد عمداً وجود دارد تا در پنل قابل دیدن باشد؛ ولی normalize آن را
   * به true قفل می‌کند تا یک تغییر تصادفی در KV باعث قیمت خودکار نشود.
   */
  quoteOnly: boolean
  /** نمایش در سایت و فرم برآورد */
  enabled: boolean
  /** ترتیب نمایش — عدد کوچک‌تر بالاتر */
  order: number
  /** اطلاعات لازم برای استعلام — همین‌ها در متن واتساپ می‌آیند */
  requiredInfo: string[]
  /** تجهیزات یا ملاحظهٔ عملیاتی که به مشتری توضیح داده می‌شود */
  equipmentNote: string
  /** یادداشت داخلی مدیر — هرگز در سایت دیده نمی‌شود */
  notes?: string
}

/** تنظیمات کلی بخش حمل ویژه */
export type SpecialVehicleRules = {
  /** کلید اصلی — خاموش کنید تا کل بخش از سایت حذف شود */
  enabled: boolean
  /** عنوان بخش در فرم برآورد */
  headline: string
  /** جملهٔ اصلی «نیازمند استعلام» که به جای قیمت نمایش داده می‌شود */
  quoteMessage: string
  /** توضیح گزینهٔ درخواست تماس */
  callbackNote: string
  /** متن دکمهٔ تماس */
  contactCta: string
  /** متن دکمهٔ واتساپ */
  whatsappCta: string
  /** دسته‌ها */
  categories: SpecialVehicleCategory[]
}

/** پاسخ فرم استعلام — همه اختیاری، چون فرم نباید طولانی باشد */
export type SpecialVehicleQuoteInput = {
  categoryId: string
  origin?: string | null
  destination?: string | null
  distanceKm?: number | null
  condition?: "running" | "not-running" | "unknown" | null
  weightTon?: number | null
  dimensions?: string | null
  needsLoadingHelp?: boolean | null
  needsSpecialEquipment?: boolean | null
  preferredTime?: string | null
  phone?: string | null
  note?: string | null
}

/* ════════════════════ ۲) خواندن و پیدا کردن ════════════════════ */

const byOrder = (a: SpecialVehicleCategory, b: SpecialVehicleCategory): number => {
  if (a.order !== b.order) return a.order - b.order
  return a.title.localeCompare(b.title, "fa")
}

/** دسته‌هایی که باید در سایت دیده شوند */
export function visibleSpecialVehicles(
  rules: SpecialVehicleRules | null | undefined,
): SpecialVehicleCategory[] {
  if (!rules || !rules.enabled) return []
  return rules.categories.filter((c) => c.enabled).sort(byOrder)
}

/** همهٔ دسته‌ها مرتب‌شده — برای پنل مدیریت */
export function sortedSpecialVehicles(
  rules: SpecialVehicleRules | null | undefined,
): SpecialVehicleCategory[] {
  if (!rules) return []
  return [...rules.categories].sort(byOrder)
}

/** پیدا کردن یک دسته با شناسه */
export function findSpecialVehicle(
  rules: SpecialVehicleRules | null | undefined,
  id: string | null | undefined,
): SpecialVehicleCategory | undefined {
  if (!rules || !id) return undefined
  return rules.categories.find((c) => c.id === id)
}

/**
 * مهم‌ترین نگهبان سیستم.
 * هر جایی که می‌خواهد عدد نشان دهد باید اول این را صدا بزند؛
 * اگر true برگرداند، نمایش هر رقمی ممنوع است.
 */
export function isQuoteOnlySelection(
  rules: SpecialVehicleRules | null | undefined,
  id: string | null | undefined,
): boolean {
  const category = findSpecialVehicle(rules, id)
  if (!category) return false
  return category.quoteOnly !== false
}

/* ════════════════════ ۳) متن استعلام ════════════════════ */

const FA_DIGITS = "\u06f0\u06f1\u06f2\u06f3\u06f4\u06f5\u06f6\u06f7\u06f8\u06f9"
const faNum = (value: number | string): string =>
  String(value).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)])

const CONDITION_LABELS: Record<string, string> = {
  running:
    "\u0631\u0648\u0634\u0646 \u0645\u06cc\u200c\u0634\u0648\u062f \u0648 \u062d\u0631\u06a9\u062a \u0645\u06cc\u200c\u06a9\u0646\u062f",
  "not-running":
    "\u062e\u0627\u0645\u0648\u0634 \u06cc\u0627 \u0628\u062f\u0648\u0646 \u062d\u0631\u06a9\u062a",
  unknown: "\u0645\u0637\u0645\u0626\u0646 \u0646\u06cc\u0633\u062a\u0645",
}

/**
 * ساخت متن خلاصهٔ استعلام برای واتساپ یا درخواست تماس.
 * فقط فیلدهای پرشده می‌آیند تا پیام کوتاه و قابل خواندن بماند.
 */
export function buildQuoteMessage(
  category: SpecialVehicleCategory,
  input: SpecialVehicleQuoteInput,
): string {
  const lines: string[] = [
    `\u062f\u0631\u062e\u0648\u0627\u0633\u062a \u0627\u0633\u062a\u0639\u0644\u0627\u0645 \u062d\u0645\u0644 \u0648\u06cc\u0698\u0647 \u2014 ${category.title}`,
    `\u06a9\u062f \u062f\u0633\u062a\u0647: ${category.code}`,
  ]

  if (input.origin) lines.push(`\u0645\u0628\u062f\u0623: ${input.origin}`)
  if (input.destination) lines.push(`\u0645\u0642\u0635\u062f: ${input.destination}`)
  if (typeof input.distanceKm === "number" && input.distanceKm > 0) {
    lines.push(
      `\u0645\u0633\u0627\u0641\u062a \u062a\u0642\u0631\u06cc\u0628\u06cc: ${faNum(Math.round(input.distanceKm))} \u06a9\u06cc\u0644\u0648\u0645\u062a\u0631`,
    )
  }
  if (input.condition && CONDITION_LABELS[input.condition]) {
    lines.push(`\u0648\u0636\u0639\u06cc\u062a: ${CONDITION_LABELS[input.condition]}`)
  }
  if (typeof input.weightTon === "number" && input.weightTon > 0) {
    lines.push(
      `\u0648\u0632\u0646 \u062a\u0642\u0631\u06cc\u0628\u06cc: ${faNum(input.weightTon)} \u062a\u0646`,
    )
  }
  if (input.dimensions) lines.push(`\u0627\u0628\u0639\u0627\u062f: ${input.dimensions}`)
  if (input.needsLoadingHelp)
    lines.push(
      "\u0628\u0627\u0631\u06af\u06cc\u0631\u06cc: \u0628\u0647 \u06a9\u0645\u06a9 \u0646\u06cc\u0627\u0632 \u062f\u0627\u0631\u062f",
    )
  if (input.needsSpecialEquipment)
    lines.push(
      "\u062a\u062c\u0647\u06cc\u0632\u0627\u062a \u0648\u06cc\u0698\u0647: \u0644\u0627\u0632\u0645 \u0627\u0633\u062a",
    )
  if (input.preferredTime)
    lines.push(
      `\u0632\u0645\u0627\u0646 \u0645\u0648\u0631\u062f \u0646\u0638\u0631: ${input.preferredTime}`,
    )
  if (input.phone)
    lines.push(`\u0634\u0645\u0627\u0631\u0647 \u062a\u0645\u0627\u0633: ${input.phone}`)
  if (input.note) lines.push(`\u062a\u0648\u0636\u06cc\u062d: ${input.note}`)

  lines.push(
    "\u0644\u0637\u0641\u0627\u064b \u0642\u06cc\u0645\u062a \u0631\u0627 \u0627\u0639\u0644\u0627\u0645 \u06a9\u0646\u06cc\u062f.",
  )
  return lines.join("\n")
}

/**
 * فیلدهایی که هنوز پر نشده‌اند ولی برای استعلام مفیدند.
 * فقط راهنمایی است؛ هیچ‌کدام اجباری نیست تا فرم سنگین نشود.
 */
export function missingQuoteInfo(input: SpecialVehicleQuoteInput): string[] {
  const missing: string[] = []
  if (!input.origin) missing.push("\u0645\u0628\u062f\u0623")
  if (!input.destination) missing.push("\u0645\u0642\u0635\u062f")
  if (!input.condition)
    missing.push("\u0648\u0636\u0639\u06cc\u062a \u062d\u0631\u06a9\u062a")
  return missing
}

/* ════════════════════ ۴) ایمنی و اعتبارسنجی ════════════════════ */

/**
 * قفل ایمنی: هر پیکربندی که از KV می‌آید از اینجا رد می‌شود
 * تا هیچ دسته‌ای نتواند از حالت توافقی خارج شود.
 */
export function normalizeSpecialVehicles(
  rules: SpecialVehicleRules,
): SpecialVehicleRules {
  return {
    ...rules,
    categories: rules.categories.map((c) => ({ ...c, quoteOnly: true })),
  }
}

/** بررسی سلامت بخش حمل ویژه — پیام‌ها فارسی و قابل فهم برای مدیر */
export function checkSpecialVehicles(
  rules: SpecialVehicleRules | null | undefined,
): string[] {
  const issues: string[] = []
  if (!rules) return issues

  if (rules.enabled && rules.categories.length === 0) {
    issues.push(
      "\u0628\u062e\u0634 \u062d\u0645\u0644 \u0648\u06cc\u0698\u0647 \u0631\u0648\u0634\u0646 \u0627\u0633\u062a \u0648\u0644\u06cc \u0647\u06cc\u0686 \u062f\u0633\u062a\u0647\u200c\u0627\u06cc \u062a\u0639\u0631\u06cc\u0641 \u0646\u0634\u062f\u0647 \u0627\u0633\u062a\u061b م\u0634\u062a\u0631\u06cc \u0686\u06cc\u0632\u06cc \u0646\u0645\u06cc\u200c\u0628\u06cc\u0646\u062f.",
    )
  }
  if (rules.enabled && rules.categories.every((c) => !c.enabled)) {
    issues.push(
      "\u0647\u0645\u0647\u0654 \u062f\u0633\u062a\u0647\u200c\u0647\u0627\u06cc \u062d\u0645\u0644 \u0648\u06cc\u0698\u0647 \u062e\u0627\u0645\u0648\u0634\u200c\u0627\u0646\u062f\u061b \u0628\u062e\u0634 \u0639\u0645\u0644\u0627\u064b \u062f\u0631 \u0633\u0627\u06cc\u062a \u062f\u06cc\u062f\u0647 \u0646\u0645\u06cc\u200c\u0634\u0648\u062f.",
    )
  }
  if (rules.enabled && !rules.quoteMessage.trim()) {
    issues.push(
      "\u067e\u06cc\u0627\u0645 \u00ab\u0646\u06cc\u0627\u0632\u0645\u0646\u062f \u0627\u0633\u062a\u0639\u0644\u0627\u0645\u00bb \u062e\u0627\u0644\u06cc \u0627\u0633\u062a\u061b \u0645\u0634\u062a\u0631\u06cc \u0646\u0645\u06cc\u200c\u0641\u0647\u0645\u062f \u0686\u0631\u0627 \u0642\u06cc\u0645\u062a \u0646\u0645\u06cc\u200c\u0628\u06cc\u0646\u062f.",
    )
  }

  const seen = new Set<string>()
  const seenCodes = new Set<string>()
  for (const c of rules.categories) {
    if (seen.has(c.id)) {
      issues.push(
        `\u0634\u0646\u0627\u0633\u0647\u0654 \u062f\u0633\u062a\u0647\u0654 \u00ab${c.id}\u00bb \u062a\u06a9\u0631\u0627\u0631\u06cc \u0627\u0633\u062a.`,
      )
    }
    seen.add(c.id)

    if (c.code && seenCodes.has(c.code)) {
      issues.push(
        `\u06a9\u062f \u062f\u0627\u062e\u0644\u06cc \u00ab${c.code}\u00bb \u0628\u0631\u0627\u06cc \u062f\u0648 \u062f\u0633\u062a\u0647 \u062a\u06a9\u0631\u0627\u0631 \u0634\u062f\u0647 \u0627\u0633\u062a.`,
      )
    }
    if (c.code) seenCodes.add(c.code)

    if (!c.title.trim())
      issues.push(
        `\u062f\u0633\u062a\u0647\u0654 \u00ab${c.id}\u00bb \u0646\u0627\u0645 \u0641\u0627\u0631\u0633\u06cc \u0646\u062f\u0627\u0631\u062f.`,
      )
    if (c.quoteOnly === false) {
      issues.push(
        `\u062f\u0633\u062a\u0647\u0654 \u00ab${c.title}\u00bb \u0627\u0632 \u062d\u0627\u0644\u062a \u062a\u0648\u0627\u0641\u0642\u06cc \u062e\u0627\u0631\u062c \u0634\u062f\u0647 \u0627\u0633\u062a. \u0627\u06cc\u0646 \u062f\u0633\u062a\u0647\u200c\u0647\u0627 \u0646\u0631\u062e \u062b\u0627\u0628\u062a \u0646\u062f\u0627\u0631\u0646\u062f \u0648 \u0633\u06cc\u0633\u062a\u0645 \u062e\u0648\u062f\u06a9\u0627\u0631 \u0622\u0646 \u0631\u0627 \u062f\u0648\u0628\u0627\u0631\u0647 \u062a\u0648\u0627\u0641\u0642\u06cc \u0645\u06cc\u200c\u06a9\u0646\u062f.`,
      )
    }
    if (c.enabled && c.requiredInfo.length === 0) {
      issues.push(
        `\u062f\u0633\u062a\u0647\u0654 \u00ab${c.title}\u00bb \u0647\u06cc\u0686 \u00ab\u0627\u0637\u0644\u0627\u0639\u0627\u062a \u0644\u0627\u0632\u0645\u00bb \u0646\u062f\u0627\u0631\u062f\u061b \u0627\u067e\u0631\u0627\u062a\u0648\u0631 \u0628\u0627\u06cc\u062f \u0647\u0645\u0647\u200c\u0686\u06cc\u0632 \u0631\u0627 \u062a\u0644\u0641\u0646\u06cc \u0628\u067e\u0631\u0633\u062f.`,
      )
    }
  }

  return issues
}
