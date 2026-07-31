#!/usr/bin/env node
/**
 * Update Market Prices — گردش‌کار به‌روزرسانی قیمت بازار
 * -----------------------------------------------------------------------------
 * این اسکریپت هیچ وابستگی خارجی ندارد و فقط با Node اجرا می‌شود.
 *
 * مراحل:
 *   1) report   → چک‌لیست تحقیق وب + وضعیت کهنگی هر عدد
 *   2) diff     → مقایسه مشاهدات جدید با مقادیر فعلی + آمار
 *   3) apply    → نوشتن مقادیر جدید در pricing.ts (فقط با --confirm)
 *
 * مثال:
 *   node scripts/update-market-prices.mjs report
 *   node scripts/update-market-prices.mjs diff  research/observations-1405-11.json
 *   node scripts/update-market-prices.mjs apply research/observations-1405-11.json --confirm
 */

import fs from "node:fs"
import path from "node:path"
import url from "node:url"

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..")
const PRICING = path.join(ROOT, "config", "pricing.ts")
const MARKET = path.join(ROOT, "config", "market-data.ts")

const C = {
  reset: "\u001b[0m",
  dim: "\u001b[2m",
  bold: "\u001b[1m",
  red: "\u001b[31m",
  green: "\u001b[32m",
  yellow: "\u001b[33m",
  cyan: "\u001b[36m",
}

const num = (n) => Number(n).toLocaleString("en-US")

/* ═══════════════════════ 1. خواندن منابع ثبت‌شده ═══════════════════════ */

function readProviders() {
  const src = fs.readFileSync(MARKET, "utf8")
  const providers = []
  const re =
    /id:\s*"([A-Z0-9_]+)"[\s\S]{0,400}?name:\s*"([^"]+)"[\s\S]{0,400}?url:\s*"([^"]+)"[\s\S]{0,200}?category:\s*"(official|private|premium)"[\s\S]{0,400}?hasPublishedTable:\s*(true|false)/g
  let m
  while ((m = re.exec(src)) !== null) {
    providers.push({
      id: m[1],
      name: m[2],
      url: m[3],
      category: m[4],
      hasTable: m[5] === "true",
    })
  }
  return providers
}

/* ═══════════════════════ 2. خواندن مقادیر فعلی pricing.ts ═══════════════════════ */

/**
 * هر بلاک price(...) یا pricedFromMarket(...) را با شماره خط و متادیتا برمی‌گرداند.
 */
function readRates() {
  const lines = fs.readFileSync(PRICING, "utf8").split("\n")
  const rates = []
  let service = "shared"

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    const svc = line.match(/^  ([a-z]+): \{\s*$/)
    if (svc && i > 700) service = svc[1]

    const head = line.match(
      /^(\s*)([A-Za-z]+):\s*(price|pricedFromMarket)\((-?[\d_.]+),\s*\{\s*$/,
    )
    if (!head) continue

    const [, indent, key, fn, rawValue] = head
    const value = Number(rawValue.replace(/_/g, ""))
    const close = indent + "}),"

    let j = i + 1
    const body = []
    while (j < lines.length && lines[j] !== close) {
      body.push(lines[j])
      j++
    }
    const text = body.join("\n")
    const pick = (name) => {
      const m = text.match(new RegExp(name + ':\\s*"([^"]*)"'))
      return m ? m[1] : undefined
    }
    const pickNum = (name) => {
      const m = text.match(new RegExp(name + ":\\s*(-?[\\d_.]+)"))
      return m ? Number(m[1].replace(/_/g, "")) : undefined
    }

    rates.push({
      line: i + 1,
      scope: indent.length <= 2 ? "shared" : service,
      key,
      fn,
      value,
      rawValue,
      unit: pick("unit"),
      source: pick("source"),
      method: pick("method"),
      marketBasis: pick("marketBasis"),
      confidence: pick("confidence"),
      lastVerified: pick("lastVerified"),
      companiesCompared: pickNum("companiesCompared"),
      officialValue: pickNum("officialValue"),
    })
    i = j
  }
  return rates
}

function currentResearchDate() {
  const src = fs.readFileSync(PRICING, "utf8")
  const m = src.match(/const RESEARCH_DATE = "([^"]+)"/)
  return m ? m[1] : "?"
}

/* ═══════════════════════ 3. آمار ═══════════════════════ */

function summarize(values) {
  if (!values.length) return null
  const v = [...values].sort((a, b) => a - b)
  const n = v.length
  const mean = v.reduce((s, x) => s + x, 0) / n
  const median =
    n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2
  let stdev = null
  if (n >= 3) {
    const varc = v.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1)
    stdev = Math.sqrt(varc)
  }
  return { n, min: v[0], max: v[n - 1], median, mean, stdev, values: v }
}

/* ═══════════════════════ مرحله ۱ — report ═══════════════════════ */

function cmdReport() {
  const providers = readProviders()
  const rates = readRates()
  const researchDate = currentResearchDate()

  console.log(`\n${C.bold}گردش‌کار به‌روزرسانی قیمت بازار — گزارش وضعیت${C.reset}`)
  console.log(`${C.dim}آخرین تحقیق ثبت‌شده: ${researchDate}${C.reset}\n`)

  /* ۱) چک‌لیست تحقیق وب */
  console.log(`${C.bold}۱) چک‌لیست تحقیق وب — این آدرس‌ها را دوباره باز کنید${C.reset}`)
  for (const cat of ["official", "private", "premium"]) {
    const list = providers.filter((p) => p.category === cat)
    const label =
      cat === "official"
        ? "تعرفه رسمی / اتحادیه"
        : cat === "private"
          ? "بازار خصوصی"
          : "شرکت‌های پریمیوم"
    console.log(`\n  ${C.cyan}${label}${C.reset} (${list.length})`)
    for (const p of list) {
      const mark = p.hasTable ? `${C.green}●${C.reset}` : `${C.yellow}○${C.reset}`
      console.log(`   ${mark} ${p.name}\n      ${C.dim}${p.url}${C.reset}`)
    }
  }
  console.log(
    `\n  ${C.green}●${C.reset} = جدول تعرفه منتشرشده دارد   ${C.yellow}○${C.reset} = جدول ندارد، فقط برای پایش ثبت شده`,
  )

  /* ۲) ردیف‌های نیازمند بازبینی */
  const needsReview = rates.filter(
    (r) =>
      r.marketBasis === "official" ||
      r.marketBasis === "internal" ||
      r.confidence === "low" ||
      (r.companiesCompared ?? 0) < 2,
  )

  console.log(
    `\n${C.bold}۲) ردیف‌های اولویت‌دار برای بازبینی (${needsReview.length} از ${rates.length})${C.reset}`,
  )
  for (const r of needsReview) {
    const why = []
    if (r.marketBasis === "official") why.push("مبنا: تعرفه رسمی")
    if (r.marketBasis === "internal") why.push("مبنا: سیاست داخلی")
    if (r.confidence === "low") why.push("اطمینان پایین")
    if ((r.companiesCompared ?? 0) < 2) why.push("کمتر از ۲ شرکت")
    console.log(
      `   ${C.red}!${C.reset} ${r.scope}.${r.key} = ${num(r.value)} ${C.dim}(${why.join(" ، ")}) — خط ${r.line}${C.reset}`,
    )
  }

  /* ۳) خلاصه مبنای قیمت */
  const byBasis = {}
  const basisLabel = (r) =>
    r.marketBasis ?? "پیش‌فرض خودکار (هنوز با بازار خصوصی بازنگاری نشده)"
  for (const r of rates) byBasis[basisLabel(r)] = (byBasis[basisLabel(r)] ?? 0) + 1
  console.log(`\n${C.bold}۳) توزیع مبنای قیمت${C.reset}`)
  for (const [k, v] of Object.entries(byBasis)) console.log(`   ${k}: ${v}`)

  console.log(
    `\n${C.bold}قدم بعدی:${C.reset} مشاهدات جدید را در یک فایل JSON بنویسید و اجرا کنید:\n  ${C.cyan}node scripts/update-market-prices.mjs diff <file.json>${C.reset}\n`,
  )
}

/* ═══════════════════════ مرحله ۲ — diff ═══════════════════════ */

/**
 * فرمت فایل مشاهدات:
 * {
 *   "researchDate": "1405/11/01",
 *   "observations": [
 *     { "target": "kafi.perKmCity", "provider": "ACHAREH", "category": "private", "value": 38000 }
 *   ]
 * }
 */
function loadObservations(file) {
  if (!file) {
    console.error(`${C.red}خطا: مسیر فایل مشاهدات لازم است.${C.reset}`)
    process.exit(1)
  }
  const abs = path.resolve(process.cwd(), file)
  if (!fs.existsSync(abs)) {
    console.error(`${C.red}فایل پیدا نشد: ${abs}${C.reset}`)
    process.exit(1)
  }
  return JSON.parse(fs.readFileSync(abs, "utf8"))
}

function buildProposals(payload, rates) {
  const groups = new Map()
  for (const o of payload.observations ?? []) {
    if (!groups.has(o.target)) groups.set(o.target, [])
    groups.get(o.target).push(o)
  }

  const proposals = []
  for (const [target, obs] of groups) {
    const [scope, key] = target.split(".")
    const rate = rates.find((r) => r.scope === scope && r.key === key)
    if (!rate) {
      proposals.push({ target, error: "این ردیف در pricing.ts پیدا نشد" })
      continue
    }

    const priv = obs.filter((o) => o.category !== "official")
    const official = obs.filter((o) => o.category === "official")
    const stats = summarize(priv.map((o) => o.value))
    if (!stats) {
      proposals.push({ target, error: "هیچ مشاهده خصوصی/پریمیومی وجود ندارد" })
      continue
    }

    // قاعده طلایی: پیش‌فرض = بازار خصوصی، نه تعرفه رسمی
    const useMedian = rate.method !== "average"
    const raw = useMedian ? stats.median : stats.mean
    const step = rate.unit === "multiplier" ? 0.05 : raw >= 1_000_000 ? 100_000 : raw >= 100_000 ? 50_000 : 1_000
    const proposed = Math.round(raw / step) * step

    const officialStats = summarize(official.map((o) => o.value))
    const gapPct = officialStats
      ? Number((((proposed - officialStats.median) / officialStats.median) * 100).toFixed(1))
      : undefined

    proposals.push({
      target,
      rate,
      stats,
      officialMedian: officialStats?.median,
      gapPct,
      companies: new Set(priv.map((o) => o.provider)).size,
      method: useMedian ? "median" : "average",
      oldValue: rate.value,
      newValue: proposed,
      diff: proposed - rate.value,
      diffPct: Number((((proposed - rate.value) / rate.value) * 100).toFixed(1)),
    })
  }
  return proposals
}

function printProposals(payload, proposals) {
  console.log(
    `\n${C.bold}گزارش مقایسه بازار — تاریخ تحقیق جدید: ${payload.researchDate ?? "?"}${C.reset}\n`,
  )

  let changed = 0
  for (const p of proposals) {
    if (p.error) {
      console.log(`${C.red}✗ ${p.target}${C.reset} — ${p.error}`)
      continue
    }
    const dir = p.diff === 0 ? C.dim : p.diff > 0 ? C.green : C.yellow
    if (p.diff !== 0) changed++

    console.log(`${C.bold}${p.target}${C.reset}`)
    console.log(
      `  قبلی ${num(p.oldValue)}  →  ${dir}جدید ${num(p.newValue)}${C.reset}   (${p.diff > 0 ? "+" : ""}${num(p.diff)} ، ${p.diffPct > 0 ? "+" : ""}${p.diffPct}٪)`,
    )
    console.log(
      `  ${C.dim}آمار بازار خصوصی: n=${p.stats.n} از ${p.companies} شرکت | کمینه ${num(p.stats.min)} | بیشینه ${num(p.stats.max)} | میانه ${num(p.stats.median)} | میانگین ${num(Math.round(p.stats.mean))}${p.stats.stdev !== null ? ` | انحراف معیار ${num(Math.round(p.stats.stdev))}` : " | انحراف معیار: داده کافی نیست"}${C.reset}`,
    )
    console.log(`  ${C.dim}روش: ${p.method}${C.reset}`)
    if (p.officialMedian !== undefined) {
      console.log(
        `  ${C.dim}تعرفه رسمی میانه ${num(p.officialMedian)} — اختلاف بازار خصوصی ${p.gapPct > 0 ? "+" : ""}${p.gapPct}٪${C.reset}`,
      )
    } else {
      console.log(`  ${C.dim}تعرفه رسمی معادلی در این دور ثبت نشد${C.reset}`)
    }
    console.log("")
  }

  console.log(
    `${C.bold}خلاصه:${C.reset} ${changed} ردیف پیشنهاد تغییر دارد از مجموع ${proposals.length} ردیف بررسی‌شده.`,
  )
  return changed
}

function cmdDiff(file) {
  const payload = loadObservations(file)
  const rates = readRates()
  const proposals = buildProposals(payload, rates)
  const changed = printProposals(payload, proposals)
  if (changed > 0) {
    console.log(
      `\n${C.yellow}هیچ فایلی تغییر نکرد.${C.reset} برای اعمال تغییرات:\n  ${C.cyan}node scripts/update-market-prices.mjs apply ${file} --confirm${C.reset}\n`,
    )
  }
}

/* ═══════════════════════ مرحله ۳ — apply ═══════════════════════ */

function cmdApply(file, confirmed) {
  const payload = loadObservations(file)
  const rates = readRates()
  const proposals = buildProposals(payload, rates).filter(
    (p) => !p.error && p.diff !== 0,
  )

  printProposals(payload, proposals)

  if (!confirmed) {
    console.log(
      `\n${C.yellow}حالت آزمایشی (dry-run) — هیچ فایلی تغییر نکرد.${C.reset}`,
    )
    console.log(
      `برای نوشتن واقعی، پرچم ${C.cyan}--confirm${C.reset} را اضافه کنید.\n`,
    )
    return
  }

  if (!proposals.length) {
    console.log(`\n${C.green}هیچ تغییری لازم نیست — قیمت‌ها با بازار همگام‌اند.${C.reset}\n`)
    return
  }

  // پشتیبان
  const stamp = new Date().toISOString().replace(/[:.]/g, "-")
  const backup = `${PRICING}.${stamp}.bak`
  fs.copyFileSync(PRICING, backup)

  const lines = fs.readFileSync(PRICING, "utf8").split("\n")
  const newVerified = payload.researchDate ?? currentResearchDate()

  // از پایین به بالا تا شماره خط‌ها جابه‌جا نشوند
  const ordered = [...proposals].sort((a, b) => b.rate.line - a.rate.line)
  for (const p of ordered) {
    const idx = p.rate.line - 1
    lines[idx] = lines[idx].replace(
      `(${p.rate.rawValue},`,
      `(${p.newValue},`,
    )
    // lastVerified را در همین بلاک به‌روز کن
    for (let j = idx + 1; j < Math.min(idx + 40, lines.length); j++) {
      if (/^\s*\}\),\s*$/.test(lines[j])) break
      if (/lastVerified:\s*"/.test(lines[j])) {
        lines[j] = lines[j].replace(/lastVerified:\s*"[^"]*"/, `lastVerified: "${newVerified}"`)
        break
      }
    }
    console.log(`  ${C.green}✓${C.reset} ${p.target}: ${num(p.oldValue)} → ${num(p.newValue)}`)
  }

  fs.writeFileSync(PRICING, lines.join("\n"), "utf8")

  console.log(`\n${C.green}${C.bold}pricing.ts به‌روز شد.${C.reset}`)
  console.log(`${C.dim}پشتیبان: ${backup}${C.reset}`)
  console.log(
    `\n${C.bold}کارهای باقی‌مانده (دستی):${C.reset}
  1. مشاهدات جدید را به marketObservations در config/market-data.ts اضافه کنید
  2. متن spread و why ردیف‌های تغییریافته را بازنویسی کنید
  3. RESEARCH_DATE و LAST_VERIFIED را در config/pricing.ts به‌روز کنید
  4. ردیف جدیدی به config/PRICING-CHANGELOG.md اضافه کنید
  5. npx tsc --noEmit را اجرا کنید\n`,
  )
}

/* ═══════════════════════ ورودی ═══════════════════════ */

const [, , cmd = "report", ...rest] = process.argv
const confirmed = rest.includes("--confirm")
const fileArg = rest.find((a) => !a.startsWith("--"))

switch (cmd) {
  case "report":
    cmdReport()
    break
  case "diff":
    cmdDiff(fileArg)
    break
  case "apply":
    cmdApply(fileArg, confirmed)
    break
  default:
    console.error(`دستور نامعتبر: ${cmd}\nدستورهای معتبر: report | diff <file> | apply <file> --confirm`)
    process.exit(1)
}
