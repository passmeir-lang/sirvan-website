/*
 * سازنده سند «نقشه مدل خودرو → گروه تعرفه»
 * ---------------------------------------------------------------
 * این سند دستی نوشته نمی‌شود. مستقیم از داده‌ی کانونی
 * pricing/vehicle-catalog.ts و pricing/yadak-tariff.ts ساخته می‌شود
 * تا هرگز از موتور قیمت‌گذاری عقب نماند (خواسته شماره ۲۸).
 *
 * اجرا:  npm run docs:yadak
 * خروجی: docs/YADAK-VEHICLE-GROUP-MAP.md
 */

import fs from "node:fs"
import path from "node:path"
import type { YadakVehicle } from "../pricing/vehicle-catalog"
import { YADAK_VEHICLES } from "../pricing/vehicle-catalog"
import {
  YADAK_SPECIAL_CONDITIONS,
  YADAK_TARIFF_DOCUMENT,
  YADAK_TARIFF_GROUPS,
} from "../pricing/yadak-tariff"

const money = (n: number) => `${n.toLocaleString("en-US")} تومان`
const CONFIDENCE: Record<string, string> = {
  high: "بالا",
  medium: "متوسط",
  low: "پایین",
}
const conf = (c: string) => CONFIDENCE[c] ?? c
const cell = (s: string) => (s && s.trim() ? s.replace(/\|/g, "\\|") : "—")

const md: string[] = []
const doc = YADAK_TARIFF_DOCUMENT

md.push("# نقشه مدل خودرو ← گروه تعرفه یدک‌کش")
md.push("")
md.push("> این فایل خودکار ساخته می‌شود. برای بازتولید: `npm run docs:yadak`")
md.push(">")
md.push(
  "> منبع یگانه داده: `pricing/vehicle-catalog.ts` و `pricing/yadak-tariff.ts`. هیچ عددی در این سند دستی تایپ نشده است.",
)
md.push("")
md.push("## سند مرجع")
md.push("")
md.push("| کلید | مقدار |")
md.push("| --- | --- |")
md.push(`| نام فایل سند | ${cell(doc.sourceFilename)} |`)
md.push(`| سال چاپ‌شده در متن سند | ${cell(doc.documentYear)} |`)
md.push(`| سال نوشته‌شده در نام فایل | ${cell(doc.filenameYear)} |`)
md.push(`| تاریخ اعتبار چاپ‌شده | ${cell(doc.printedEffectiveDate)} |`)
md.push(`| وضعیت تأیید سال | ${cell(doc.verificationStatus)} |`)
md.push(`| ستون مورد استفاده | ${cell(doc.column)} |`)
md.push(`| تاریخ استخراج | ${cell(doc.researchDate)} |`)
md.push("")

md.push("## پنج گروه نرخ‌نامه")
md.push("")
md.push("| گروه | حالت قیمت | ورودی | هر کیلومتر | تعداد مدل |")
md.push("| --- | --- | --- | --- | --- |")
for (const g of YADAK_TARIFF_GROUPS) {
  const count = YADAK_VEHICLES.filter((v) => v.tariffGroup === g.id).length
  const quote = g.pricingMode === "quote"
  md.push(
    `| ${g.label} (گروه ${g.id}) | ${quote ? "توافقی" : "فرمولی"} | ` +
      `${quote ? "—" : money(g.entryFee)} | ${quote ? "—" : money(g.perKm)} | ${count} |`,
  )
}
md.push("")

function table(rows: YadakVehicle[]) {
  md.push(
    "| شناسه | برند | مدل | نام‌های دیگر | اطمینان | بررسی کارشناس | ردیف فرعی | منبع | یادداشت |",
  )
  md.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
  for (const v of rows) {
    md.push(
      `| \`${v.id}\` | ${cell(v.brand)} | ${cell(v.model)} | ${cell(v.aliases.join("، "))} | ` +
        `${conf(v.confidence)} | ${v.needsReview ? "بله" : "خیر"} | ${cell(v.variantId ?? "")} | ` +
        `${cell(v.source)} | ${cell(v.notes)} |`,
    )
  }
  md.push("")
}

for (const g of YADAK_TARIFF_GROUPS) {
  const rows = YADAK_VEHICLES.filter((v) => v.tariffGroup === g.id)
  md.push(`## ${g.label} — گروه ${g.id}`)
  md.push("")
  md.push(
    g.pricingMode === "quote"
      ? "این گروه هیچ عدد خودکاری نمی‌گیرد. هر مدل این فهرست مستقیم به مسیر «قیمت توافقی» می‌رود و کارشناس قیمت را اعلام می‌کند."
      : `ورودی ${money(g.entryFee)} + هر کیلومتر ${money(g.perKm)}.`,
  )
  md.push("")
  if (rows.length === 0) {
    md.push("_هیچ مدلی به این گروه نگاشت نشده است._")
    md.push("")
  } else {
    table(rows)
  }
}

const unresolved = YADAK_VEHICLES.filter((v) => v.tariffGroup === null)
md.push("## مدل‌های بدون گروه قطعی")
md.push("")
md.push(
  "متن این ردیف‌ها در سند مبهم بود. هیچ گروهی به آن‌ها نسبت داده نشده و همیشه به بررسی کارشناس می‌روند؛ طبق قانون ۳ و ۴ گروه خودرو هرگز حدس زده نمی‌شود.",
)
md.push("")
if (unresolved.length === 0) {
  md.push("_موردی وجود ندارد._")
  md.push("")
} else {
  table(unresolved)
}

md.push("## شرایط خاص نرخ‌نامه")
md.push("")
md.push("| شرط | اثر | صفحه سند | متن چاپ‌شده |")
md.push("| --- | --- | --- | --- |")
for (const c of YADAK_SPECIAL_CONDITIONS) {
  md.push(
    `| ${c.label} | ${c.mode === "quote" ? "توافقی — بدون درصد" : `${c.percent}٪`} | ` +
      `صفحه ${c.page} | ${cell(c.printedText)} |`,
  )
}
md.push("")

const needsReview = YADAK_VEHICLES.filter((v) => v.needsReview).length
const disabled = YADAK_VEHICLES.filter((v) => !v.enabled).length
const aliases = YADAK_VEHICLES.reduce((sum, v) => sum + v.aliases.length, 0)
md.push("## جمع‌بندی")
md.push("")
md.push(`- کل مدل‌ها: ${YADAK_VEHICLES.length}`)
md.push(`- مدل‌های نیازمند بررسی کارشناس: ${needsReview}`)
md.push(`- مدل‌های غیرفعال: ${disabled}`)
md.push(`- کل نام‌های دیگر (alias): ${aliases}`)
md.push("")
md.push(
  "مدیر می‌تواند همه‌ی این نگاشت‌ها را از پنل محافظت‌شده قیمت‌گذاری، بخش «یدک‌کش — نرخ‌نامه» تغییر دهد؛ نیازی به ویرایش کد نیست.",
)
md.push("")

const out = path.join(process.cwd(), "docs", "YADAK-VEHICLE-GROUP-MAP.md")
fs.writeFileSync(out, md.join("\n"), "utf8")
console.log(`نقشه خودروها نوشته شد: ${out}`)
console.log(
  `  ${YADAK_VEHICLES.length} مدل · ${needsReview} نیازمند بررسی · ${aliases} نام دیگر`,
)
