#!/usr/bin/env node
/**
 * بررسی سلامت لایه‌ی تصاویر واقعی سیروان.
 *
 * این اسکریپت جای بیلد را نمی‌گیرد؛ فقط چیزهایی را می‌سنجد که بدون شبکه قابل سنجیدن‌اند:
 *   ۱) هر مسیری که رجیستری وعده داده، واقعاً روی دیسک هست؟
 *   ۲) هر فایلی که روی دیسک هست استفاده می‌شود؟ (دارایی مرده = وزن اضافی در دیپلوی)
 *   ۳) alt ها خالی، تکراری یا کیوورد‌استاف نیستند؟
 *   ۴) width/height برای جلوگیری از CLS ثبت شده؟
 *   ۵) لینک‌های داخلی relatedPages به مسیر موجود می‌روند؟
 *   ۶) هیچ دریویتیوی غیرمنطقی بزرگ نیست؟
 *   ۷) تگ <img> بدون alt در کد وجود ندارد؟
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"

const REGISTRY = "content/gallery.ts"
const PUBLIC_DIR = "public/images"
const SRC_DIR = "assets/images"
const FORMATS = ["avif", "webp", "jpg"]
const MAX_BYTES = 260 * 1024
const ALT_MAX = 125

const errors = []
const warns = []
const err = (code, msg) => errors.push("ERROR  " + code + "  " + msg)
const warn = (code, msg) => warns.push("WARN   " + code + "  " + msg)

if (!existsSync(REGISTRY)) {
  console.error("رجیستری تصاویر پیدا نشد: " + REGISTRY)
  process.exit(1)
}
const registry = readFileSync(REGISTRY, "utf8")

// ---- استخراج رکوردها از رجیستری (بدون اجرای TypeScript) ----
const blocks = registry.split(/\n  \{\n/).slice(1)
const photos = []
for (const b of blocks) {
  const pick = (key) => {
    const m = b.match(new RegExp(key + ':\\s*"((?:[^"\\\\]|\\\\.)*)"'))
    return m ? m[1] : null
  }
  const id = pick("id")
  const file = pick("file")
  if (!id || !file) continue
  const num = (key) => {
    const m = b.match(new RegExp(key + ":\\s*(\\d+)"))
    return m ? Number(m[1]) : 0
  }
  const widthsM = b.match(/widths:\s*\[([0-9,\s]+)\]/)
  const widths = widthsM
    ? widthsM[1]
        .split(",")
        .map((s) => Number(s.trim()))
        .filter(Boolean)
    : []
  const hrefs = [...b.matchAll(/href:\s*"([^"]+)"/g)].map((m) => m[1])
  photos.push({
    id,
    file,
    width: num("width"),
    height: num("height"),
    widths,
    alt: pick("alt") || "",
    title: pick("title") || "",
    caption: pick("caption") || "",
    hrefs,
  })
}

if (photos.length === 0) err("registry-empty", "هیچ رکورد عکسی از رجیستری خوانده نشد")

// ---- ۱) وجود فایل‌ها ----
const expected = new Set()
for (const p of photos) {
  if (p.widths.length === 0) err("no-widths", p.id + ": widths خالی است")
  for (const w of p.widths)
    for (const f of FORMATS) expected.add(p.file + "-" + w + "." + f)
}
const ogMatch = registry.match(/OG_IMAGE_PATH\s*=\s*"\/images\/([^"]+)"/)
const ogFile = ogMatch ? ogMatch[1] : "og-default.jpg"
expected.add(ogFile)

if (!existsSync(PUBLIC_DIR)) {
  err("public-missing", PUBLIC_DIR + " وجود ندارد — npm run images را اجرا کنید")
} else {
  const onDisk = new Set(
    readdirSync(PUBLIC_DIR).filter((f) => /\.(avif|webp|jpg|jpeg|png)$/i.test(f)),
  )
  for (const f of expected)
    if (!onDisk.has(f))
      err("asset-missing", "رجیستری وعده داده ولی روی دیسک نیست: /images/" + f)
  for (const f of onDisk)
    if (!expected.has(f)) warn("asset-unused", "فایل بدون استفاده در خروجی: /images/" + f)
  for (const f of onDisk) {
    const bytes = statSync(join(PUBLIC_DIR, f)).size
    if (bytes > MAX_BYTES)
      warn("asset-heavy", "/images/" + f + " — " + Math.round(bytes / 1024) + " کیلوبایت")
  }
}

if (existsSync(SRC_DIR)) {
  const originals = readdirSync(SRC_DIR).filter((f) => /\.(jpe?g|png)$/i.test(f))
  if (originals.length !== photos.length)
    warn(
      "source-count",
      "تعداد عکس اصلی (" +
        originals.length +
        ") با تعداد رکورد رجیستری (" +
        photos.length +
        ") یکی نیست",
    )
} else warn("source-missing", SRC_DIR + " وجود ندارد")

// ---- ۳) کیفیت alt ----
const seenAlt = new Map()
for (const p of photos) {
  if (!p.alt.trim()) err("alt-empty", p.id + ": alt خالی است")
  if (p.alt.length > ALT_MAX)
    warn("alt-long", p.id + ": alt بیش از " + ALT_MAX + " کاراکتر")
  if (seenAlt.has(p.alt))
    err("alt-duplicate", p.id + " و " + seenAlt.get(p.alt) + ": alt یکسان")
  else seenAlt.set(p.alt, p.id)
  const counts = new Map()
  for (const t of p.alt.split(/\s+/).filter((t) => t.length > 2))
    counts.set(t, (counts.get(t) || 0) + 1)
  for (const [t, c] of counts)
    if (c > 2)
      err("alt-stuffing", p.id + ': کلمه‌ی "' + t + '" ' + c + " بار در alt تکرار شده")
  if (!p.title.trim()) warn("title-empty", p.id + ": title خالی است")
  if (!p.caption.trim()) warn("caption-empty", p.id + ": caption خالی است")
  if (!p.width || !p.height)
    err("dimension-missing", p.id + ": width/height ثبت نشده (خطر CLS)")
}

// ---- ۵) لینک‌های داخلی ----
const staticRoutes = new Set(["/"])
const walkApp = (dir, prefix) => {
  if (!existsSync(dir)) return
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue
    if (e.name.startsWith("_") || e.name.startsWith("(")) continue
    const route = prefix + e.name + "/"
    if (!e.name.startsWith("[") && existsSync(join(dir, e.name, "page.tsx")))
      staticRoutes.add(route)
    if (!e.name.startsWith("[")) walkApp(join(dir, e.name), route)
  }
}
walkApp("app", "/")

const allSlugs = new Set()
const walkContent = (dir) => {
  if (!existsSync(dir)) return
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) walkContent(p)
    else if (e.name.endsWith(".ts"))
      for (const m of readFileSync(p, "utf8").matchAll(/slug:\s*"([^"]+)"/g))
        allSlugs.add(m[1])
  }
}
walkContent("content")

for (const p of photos) {
  if (p.hrefs.length === 0) warn("no-related", p.id + ": هیچ لینک داخلی ندارد")
  for (const href of p.hrefs) {
    if (!href.startsWith("/") || !href.endsWith("/")) {
      err("href-shape", p.id + ": مسیر باید با / شروع و تمام شود — " + href)
      continue
    }
    if (staticRoutes.has(href)) continue
    const parts = href.split("/").filter(Boolean)
    const leaf = parts[parts.length - 1]
    if (allSlugs.has(leaf)) continue
    err("href-broken", p.id + ": مقصد لینک پیدا نشد — " + href)
  }
}

// ---- ۷) <img> بدون alt ----
const walkCode = (dir, out) => {
  if (!existsSync(dir)) return out
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) walkCode(p, out)
    else if (/\.tsx?$/.test(e.name)) out.push(p)
  }
  return out
}
for (const f of [...walkCode("app", []), ...walkCode("components", [])]) {
  const code = readFileSync(f, "utf8")
  for (const m of code.matchAll(/<img\b[\s\S]{0,600}?\/>/g))
    if (!/\balt=/.test(m[0])) err("img-alt-missing", f + ": تگ img بدون alt")
}

// ---- ۸) شناسه‌های getPhoto("...") در کد باید در رجیستری وجود داشته باشند ----
// اگر شناسه غلط باشد TypeScript خطا نمی‌دهد و عکس بی‌صدا رندر نمی‌شود — گران‌ترین نوع باگ.
const photoIds = photos.map((p) => p.id)
for (const f of [...walkCode("app", []), ...walkCode("components", [])]) {
  const code = readFileSync(f, "utf8")
  for (const m of code.matchAll(/getPhoto\("([^"]+)"\)/g))
    if (!photoIds.includes(m[1]))
      err(
        "photo-id-broken",
        f + ': getPhoto("' + m[1] + '") — چنین شناسه‌ای در رجیستری نیست',
      )
}

// ---- ۹) slug های نگاشت در رجیستری باید واقعی باشند ----
// segments/services/expertLandings/posts تعیین می‌کنند عکس کدام صفحه را می‌گیرد؛
// یک غلط تایپی یعنی صفحه بدون عکس می‌ماند بدون اینکه جایی خطا دیده شود.
{
  const contentSlugs = new Set()
  const walkSlugs = (dir) => {
    if (!existsSync(dir)) return
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name)
      if (e.isDirectory()) walkSlugs(p)
      else if (e.name.endsWith(".ts") && p !== REGISTRY)
        for (const m of readFileSync(p, "utf8").matchAll(/slug:\s*"([^"]+)"/g))
          contentSlugs.add(m[1])
    }
  }
  walkSlugs("content")
  for (const b of blocks) {
    const idm = b.match(/id: "([^"]+)"/)
    if (!idm) continue
    for (const key of ["segments", "services", "expertLandings", "posts"]) {
      const am = b.match(new RegExp(key + ":\\s*\\[([^\\]]*)\\]", "s"))
      if (!am) continue
      for (const sm of am[1].matchAll(/"([^"]+)"/g))
        if (!contentSlugs.has(sm[1]))
          err(
            "map-slug-broken",
            idm[1] + " → " + key + ': "' + sm[1] + '" در محتوا وجود ندارد',
          )
    }
  }
}

// ---- گزارش ----
console.log("")
console.log("بررسی تصاویر سیروان")
console.log(
  "رکوردهای رجیستری: " + photos.length + "   فایل‌های مورد انتظار: " + expected.size,
)
console.log("")
for (const l of errors) console.log(l)
for (const l of warns) console.log(l)
console.log("")
console.log("خروجی: " + errors.length + " ERROR — " + warns.length + " WARN")
process.exit(errors.length ? 1 : 0)
