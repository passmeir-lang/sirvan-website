/**
 * pricing/vehicle-normalize.ts — یکسان‌سازی متن فارسی و لاتین خودرو
 * ═══════════════════════════════════════════════════════════════════════
 * دو کاربر ممکن است یک خودرو را به ده شکل بنویسند:
 *   پژو ۲۰۶ / پژو206 / پژـو ٢٠٦ / Peugeot 206 / PEUGEOT-206
 * این فایل همه را به یک کلید واحد تبدیل می‌کند.
 *
 * نکته مهم و عمدی: اینجا هیچ تطابق تقریبی (fuzzy) وجود ندارد.
 * تطابق تقریبی یعنی حدس زدن، و حدس زدن در این سامانه ممنوع است:
 * اگر یک مدل قطعی نباشد، باید به کارشناس ارجاع شود نه به نزدیک‌ترین گروه.
 */

/** ارقام فارسی ۰۱۲۳۴۵۶۷۸۹ */
const PERSIAN_DIGITS = /[\u06F0-\u06F9]/g
/** ارقام عربی ٠١٢٣٤٥٦٧٨٩ */
const ARABIC_DIGITS = /[\u0660-\u0669]/g
/** اعراب و تشدید و سکون */
const DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g
/** نیم‌فاصله، فاصله صفر، علامت‌های جهت متن */
const ZERO_WIDTH = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g
/** کشیدگی حروف (ـ) */
const TATWEEL = /\u0640/g

/** جایگزینی‌های حرف‌به‌حرف — عربی ← فارسی استاندارد */
const LETTER_MAP: Record<string, string> = {
  "\u064A": "\u06CC", // ي عربی ← ی فارسی
  "\u0649": "\u06CC", // ى
  "\u0643": "\u06A9", // ك عربی ← ک فارسی
  "\u0623": "\u0627", // أ
  "\u0625": "\u0627", // إ
  "\u0622": "\u0627", // آ
  "\u0671": "\u0627",
  "\u0629": "\u0647", // ة ← ه
  "\u0624": "\u0648", // ؤ
  "\u0626": "\u06CC", // ئ
  "\u06C0": "\u0647",
  "\u067E": "\u067E",
}

/** هر چیزی که جداکننده محسوب می‌شود — به جای حذف، فاصله می‌شود */
const SEPARATORS =
  /[\-\u2010-\u2015_/\\.,;:!?'"\u060C\u061B\u061F\u00AB\u00BB()[\]{}+*&|~^%#@\u00D7]/g

/**
 * یکسان‌سازی پایه: ارقام لاتین، حروف فارسی استاندارد، حروف کوچک لاتین،
 * بدون علامت نگارشی، بدون نیم‌فاصله، با فاصله‌های جمع‌شده.
 */
export function normalizeVehicleText(input: string | null | undefined): string {
  if (!input) return ""

  let text = String(input)

  // ۱) ارقام فارسی و عربی ← لاتین
  text = text
    .replace(PERSIAN_DIGITS, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))

  // ۲) حذف اعراب، کشیدگی، نیم‌فاصله و نویسه‌های نامرئی
  text = text.replace(DIACRITICS, "").replace(TATWEEL, "").replace(ZERO_WIDTH, "")

  // ۳) حروف عربی ← فارسی
  text = text.replace(
    /[\u064A\u0649\u0643\u0623\u0625\u0622\u0671\u0629\u0624\u0626\u06C0]/g,
    (ch) => LETTER_MAP[ch] ?? ch,
  )

  // ۴) جداکننده‌ها ← فاصله
  text = text.replace(SEPARATORS, " ")

  // ۵) حروف کوچک لاتین + جمع کردن فاصله‌ها
  return text.toLowerCase().replace(/\s+/g, " ").trim()
}

/**
 * کلید فشرده — همه فاصله‌ها حذف می‌شوند.
 * با این کلید، «پژو ۲۰۶» و «پژو206» و «Peugeot206» یکی می‌شوند.
 */
export function compactVehicleKey(input: string | null | undefined): string {
  return normalizeVehicleText(input).replace(/\s+/g, "")
}

/**
 * تولید همه کلیدهای جستجوی یک متن:
 * هم شکل فاصله‌دار و هم شکل فشرده.
 */
export function vehicleLookupKeys(input: string | null | undefined): string[] {
  const spaced = normalizeVehicleText(input)
  if (!spaced) return []
  const compact = spaced.replace(/\s+/g, "")
  return compact === spaced ? [spaced] : [spaced, compact]
}

/** آیا متن جستجو درون متن مرجع دیده می‌شود؟ — فقط برای جستجوی پنل مدیریت */
export function vehicleTextIncludes(haystack: string, needle: string): boolean {
  const h = normalizeVehicleText(haystack)
  const n = normalizeVehicleText(needle)
  if (!n) return true
  return h.includes(n) || h.replace(/\s+/g, "").includes(n.replace(/\s+/g, ""))
}
