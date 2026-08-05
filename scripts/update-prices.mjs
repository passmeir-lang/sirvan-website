#!/usr/bin/env node
/**
 * scripts/update-prices.mjs -- ابزار به‌روزرسانی جدول تعرفه سیروان
 * npm run update-prices
 *
 * دستورات:
 *   node scripts/update-prices.mjs report          -- گزارش وضعیت فعلی
 *   node scripts/update-prices.mjs diff  <json>    -- مقایسه با فایل جدید
 *   node scripts/update-prices.mjs apply <json> --confirm  -- اعمال تغییرات
 */

import { readFileSync, writeFileSync, existsSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, "..")

const MARKET_REFS = [
  { name: "sirvan (current)", source: "pricing/base-routes.ts", type: "internal" },
  { name: "amirhoshang.com",  url: "https://amirhoshang.com/price",    notes: "خودروبر تهران" },
  { name: "car-transport.ir", url: "https://car-transport.ir",         notes: "بارنامه خودرویی" },
  { name: "khodorobar.ir",    url: "https://khodorobar.ir/tariff",     notes: "جدول تعرفه بین‌شهری" },
]

function readCurrentTariffs() {
  const filePath = resolve(ROOT, "pricing/base-routes.ts")
  if (!existsSync(filePath)) {
    console.error("[ERR] pricing/base-routes.ts پیدا نشد. میگریشن را اجرا کنید.")
    process.exit(1)
  }
  const src = readFileSync(filePath, "utf8")
  const entries = []
  const re = /city:\s*"([^"]+)"[^}]*?basePrice:\s*(\d+)\s*\*\s*M/g
  let m
  while ((m = re.exec(src)) !== null) {
    entries.push({ city: m[1], basePrice: parseInt(m[2]) * 1_000_000 })
  }
  return entries
}

function buildReport(current) {
  const lines = []
  lines.push("")
  lines.push("=".repeat(72))
  lines.push("  گزارش وضعیت تعرفه -- خودروبر سیروان")
  lines.push("=".repeat(72))
  lines.push("")
  lines.push(`تاریخ اجرا: ${new Date().toISOString()}`)
  lines.push(`تعداد شهرهای فعلی: ${current.length}`)
  lines.push("")
  lines.push("-".repeat(72))
  lines.push("  مرجعیت‌های بازار جهت مقایسه")
  lines.push("-".repeat(72))
  MARKET_REFS.forEach((r, i) => {
    lines.push(`  ${i + 1}. ${r.name}${r.url ? " -- " + r.url : ""}`)
    if (r.notes) lines.push(`     یادداشت: ${r.notes}`)
  })
  lines.push("")
  lines.push("-".repeat(72))
  lines.push("  تعرفه فعلی (10 شهر اول)")
  lines.push("-".repeat(72))
  current.slice(0, 10).forEach((e) => {
    lines.push(`  ${e.city.padEnd(25)} ${(e.basePrice / 1_000_000).toFixed(0)} میلیون تومان`)
  })
  lines.push(`  ... و ${current.length - 10} شهر دیگر`)
  lines.push("")
  lines.push("-".repeat(72))
  lines.push("  راهنمای به‌روزرسانی")
  lines.push("-".repeat(72))
  lines.push("")
  lines.push("  1. سایت‌های بالا را باز کنید و تعرفه فعلی را یادداشت بگیرید.")
  lines.push("  2. داده‌های جدید را در یک فایل JSON ذخیره کنید:")
  lines.push("     research/tariff-YYYYMM.json")
  lines.push("  3. اجرا کنید:")
  lines.push("     node scripts/update-prices.mjs diff research/tariff-YYYYMM.json")
  lines.push("  4. اگر موافق بودید:")
  lines.push("     node scripts/update-prices.mjs apply research/tariff-YYYYMM.json --confirm")
  lines.push("")
  lines.push("  ساختار فایل JSON:")
  lines.push('  [')
  lines.push('    { "city": "اصفهان", "basePrice": 20000000, "source": "khodorobar.ir", "date": "1405/10" },')
  lines.push('    { "city": "شیراز",  "basePrice": 32000000, "source": "car-transport.ir", "date": "1405/10" }')
  lines.push('  ]')
  lines.push("")
  return lines.join("\n")
}

function buildDiff(current, proposed) {
  const currentMap = Object.fromEntries(current.map((e) => [e.city, e.basePrice]))
  const lines = []
  lines.push("")
  lines.push("=".repeat(72))
  lines.push("  گزارش تغییرات پیشنهادی")
  lines.push("=".repeat(72))
  lines.push("")
  let increased = 0, decreased = 0, unchanged = 0, notFound = 0
  proposed.forEach((p) => {
    const cp = currentMap[p.city]
    if (cp === undefined) {
      lines.push(`  + جدید: ${p.city.padEnd(25)} ${(p.basePrice / 1e6).toFixed(0)} میلیون (${p.source ?? ""})`)
      notFound++; return
    }
    const diff = ((p.basePrice - cp) / cp) * 100
    if (Math.abs(diff) < 0.1) { unchanged++; return }
    const arrow = diff > 0 ? "^" : "v"
    const sign = diff > 0 ? "+" : ""
    lines.push(`  ${arrow} ${p.city.padEnd(25)} ${(cp / 1e6).toFixed(0)} -> ${(p.basePrice / 1e6).toFixed(0)} میلیون  (${sign}${diff.toFixed(1)}%)  [${p.source ?? ""}]`)
    diff > 0 ? increased++ : decreased++
  })
  lines.push("")
  lines.push("-".repeat(72))
  lines.push(`  خلاصه: ^ ${increased} افزایش  |  v ${decreased} کاهش  |  = ${unchanged} بدون تغییر  |  + ${notFound} جدید`)
  lines.push("")
  return lines.join("\n")
}

function applyChanges(current, proposed, targetFile) {
  let src = readFileSync(targetFile, "utf8")
  let changeCount = 0
  proposed.forEach((p) => {
    const old = current.find((c) => c.city === p.city)
    if (!old || old.basePrice === p.basePrice) return
    const oldM = old.basePrice / 1_000_000
    const newM = p.basePrice / 1_000_000
    const re = new RegExp(
      `(city:\\s*"${p.city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^}]*?basePrice:\\s*)${oldM}(\\s*\\*\\s*M)`, "s"
    )
    if (re.test(src)) { src = src.replace(re, `$1${newM}$2`); changeCount++ }
  })
  if (changeCount === 0) { console.log("  هیچ تغییری اعمال نشد."); return }
  writeFileSync(targetFile, src, "utf8")
  console.log(`  [OK] ${changeCount} تغییر با موفقیت اعمال شد.`)
  console.log("  [!]  باید ورودیه changelog را به config/PRICING-CHANGELOG.md اضافه کنید.")
}

const [,, cmd, jsonFile, flag] = process.argv
if (!cmd || cmd === "--help") {
  console.log("
استفاده:
  node scripts/update-prices.mjs report")
  console.log("  node scripts/update-prices.mjs diff  <tariff.json>")
  console.log("  node scripts/update-prices.mjs apply <tariff.json> --confirm")
  process.exit(0)
}

const current = readCurrentTariffs()
console.log(`[INFO] ${current.length} شهر از جدول تعرفه خوانده شد`)

switch (cmd) {
  case "report":
    console.log(buildReport(current)); break
  case "diff":
    if (!jsonFile) { console.error("خطا: مسیر فایل JSON را وارد کنید."); process.exit(1) }
    console.log(buildDiff(current, JSON.parse(readFileSync(resolve(ROOT, jsonFile), "utf8")))); break
  case "apply":
    if (!jsonFile) { console.error("خطا: مسیر فایل JSON را وارد کنید."); process.exit(1) }
    if (flag !== "--confirm") {
      console.log(buildDiff(current, JSON.parse(readFileSync(resolve(ROOT, jsonFile), "utf8"))))
      console.log("
[!]  برای اعمال تغییرات گزینه --confirm را اضافه کنید."); process.exit(0)
    }
    const proposed = JSON.parse(readFileSync(resolve(ROOT, jsonFile), "utf8"))
    console.log(buildDiff(current, proposed))
    applyChanges(current, proposed, resolve(ROOT, "pricing/base-routes.ts"))
    break
  default:
    console.error(`دستور ناشناخته: ${cmd}`); process.exit(1)
}
