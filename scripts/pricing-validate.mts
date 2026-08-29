/**
 * scripts/pricing-validate.mts — دودسنج لایه اعتبارسنجی قیمت
 * ════════════════════════════════════════════════════
 * اجرا:  npm run validate:pricing
 *
 * این فایل قیمت‌ها را نمی‌سنجد (آن کار pricing-audit.mts است)؛
 * اینجا فقط ثابت می‌کنیم که نگهبان‌ها کار می‌کنند:
 *   ۱) پیکربندی سلام، بهانه‌گیری الکی نمی‌شود.
 *   ۲) پیکربندی خراب، پیش از رسیدن به Cloudflare KV متوقف می‌شود.
 *   ۳) پیکربندی قدیمی (بدون بخش یدک‌کش) خودکار مهاجرت می‌کند.
 *
 * مهم: از pricing/index.ts واردات نکنید — آن فایل store.ts را می‌کشد
 * که به window/document نیاز دارد و در Node می‌شکند.
 */

import { createDefaultConfig } from "../pricing/defaults"
import { guardPricingConfig } from "../pricing/schema-guard"
import { validateConfig } from "../pricing/validator"

let failures = 0
const check = (ok: boolean, label: string) => {
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${label}`)
  if (!ok) failures++
}

/* ─── ۱) پیکربندی پیش‌فرض باید سلام باشد ─── */
console.log("\n۱) پیکربندی پیش‌فرض")
const clean = createDefaultConfig()
const cleanReport = validateConfig(clean)
const yadakIssues = cleanReport.all.filter((issue) => issue.section === "یدک‌کش")
check(cleanReport.errors.length === 0, `هیچ خطای مسدودکننده‌ای ندارد (خطا: ${cleanReport.errors.length})`)
check(
  yadakIssues.filter((issue) => issue.level === "error").length === 0,
  `بخش یدک‌کش خطا ندارد (مجموع پیام‌ها: ${yadakIssues.length})`,
)
check(
  yadakIssues.filter((issue) => issue.level === "warning").length === 0,
  "بخش یدک‌کش روی پیش‌فرض هشدار بی‌جا نمی‌دهد",
)
for (const issue of yadakIssues) console.log(`        [${issue.level}] ${issue.message}`)

const cleanGuard = guardPricingConfig(structuredClone(clean) as unknown)
check(cleanGuard.ok, "دروازه‌بان سرور آن را می‌پذیرد")
if (!cleanGuard.ok) for (const message of cleanGuard.errors) console.log(`        ${message}`)

/* ─── ۲) خرابی عمدی باید گرفته شود ─── */
console.log("\n۲) پیکربندی خراب (خرابی عمدی)")
const broken = structuredClone(clean)
broken.yadakKesh.rangeSpreadPercent = 30 // بیش از سقف خودش
broken.yadakKesh.maxTransportCharge = 500_000 // کمتر از حداقل
broken.yadakKesh.serviceId = "does-not-exist"
broken.yadakKesh.modifiers[0].percent = 500
const luxRow = broken.yadakKesh.vehicleSurcharges.find((row) => row.id === "lux")
if (luxRow) luxRow.amount = 3_000_000 // بیش از سقف ۵۰۰٫۰۰۰
broken.yadakKesh.addOns.push(structuredClone(broken.yadakKesh.addOns[0])) // شناسه تکراری

const brokenYadak = validateConfig(broken).all.filter((issue) => issue.section === "یدک‌کش")
const brokenText = brokenYadak.map((issue) => issue.message).join(" | ")
check(
  brokenYadak.some((issue) => issue.level === "error"),
  "مشاور پنل خطا گزارش می‌کند",
)
check(brokenText.includes("does-not-exist"), "سرویس گم‌شده گزارش شد")
check(brokenText.includes("پهنای بازه"), "بازه بیش از سقف گزارش شد")
check(brokenText.includes("سقف ایمنی"), "اضافه‌بهای بیش از سقف گزارش شد")
check(brokenText.includes("تکرار"), "افزودنی تکراری گزارش شد")

const brokenGuard = guardPricingConfig(structuredClone(broken) as unknown)
check(!brokenGuard.ok, "دروازه‌بان سرور جلوی ذخیره در KV را گرفت")
if (!brokenGuard.ok) {
  const guardText = brokenGuard.errors.join(" | ")
  check(guardText.includes("سقف هزینه حمل از حداقل"), "تناقض کف/سقف گزارش شد")
  check(guardText.includes("درصد باید بین"), "درصد غیرمنطقی شرط گزارش شد")
  check(guardText.includes("دو بار آمده"), "شناسه تکراری گزارش شد")
  console.log(`        جمع خطاهای دروازه‌بان: ${brokenGuard.errors.length}`)
  for (const message of brokenGuard.errors) console.log(`        ${message}`)
}

/* ─── ۳) پیکربندی قدیمی باید مهاجرت کند ─── */
console.log("\n۳) پیکربندی قدیمی بدون بخش یدک‌کش")
const legacy = structuredClone(clean) as Record<string, unknown>
delete legacy.yadakKesh
const legacyGuard = guardPricingConfig(legacy)
check(legacyGuard.ok, "مهاجرت‌دهنده بخش یدک‌کش را بازمی‌سازد")
if (legacyGuard.ok) {
  check(
    legacyGuard.config.yadakKesh?.baseFee === clean.yadakKesh.baseFee,
    "هزینه پایه به مقدار پیش‌فرض بازگشت",
  )
} else {
  for (const message of legacyGuard.errors.slice(0, 5)) console.log(`        ${message}`)
}

console.log(`\n${failures === 0 ? "همه آزمون‌ها موفق بودند." : `${failures} آزمون ناموفق.`}`)
process.exit(failures === 0 ? 0 : 1)
