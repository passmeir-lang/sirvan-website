#!/usr/bin/env node
/**
 * ممیزی کیفیت زیرنویس عکس‌ها — scripts/check-captions.mjs
 * زیرنویس باید «چرا این تصویر مهم است» را بگوید، نه آنچه کاربر خودش می‌بیند.
 * توصیف ظاهری وظیفه‌ی alt است. تحلیل ایستاست و شبکه لازم ندارد.
 */
import { readFileSync, existsSync } from "node:fs"
const FILE = "content/gallery.ts"
if (!existsSync(FILE)) {
  console.error("رجیستری پیدا نشد: " + FILE)
  process.exit(1)
}
const src = readFileSync(FILE, "utf8")
const errors = [],
  warns = []
const add = (l, m) => {
  if (l === "e") errors.push(m)
  else warns.push(m)
}
const OBVIOUS = [
  "در پس‌زمینه",
  "دیده می‌شود",
  "دیده می‌شوند",
  "قابل مشاهده",
  "در این تصویر",
  "در تصویر بالا",
  "در این قاب",
  "ساختمان‌ها",
  "درختان",
  "آسفالت",
  "نور خورشید",
  "آسمان آبی",
  "لوگو",
  "تابلوی خیابان",
  "شماره‌تماس‌های سیروان",
  "روی رمپ‌ها",
]
const HYPE = [
  "امن‌ترین",
  "بهترین",
  "بدون هیچ ریسکی",
  "صددرصد",
  "۱۰۰٪",
  "تضمینی",
  "ارزان‌ترین",
  "سریع‌ترین",
  "کاملاً بدون آسیب",
  "بی‌نظیر",
  "بی‌رقیب",
  "مطمئن‌ترین",
]
const words = (s) => s.trim().split(/\s+/).filter(Boolean)
const tokens = (s) => new Set(words(s.replace(/[؛،.:—«»()]/g, " ")))
const startIdx = src.indexOf("const photos: SirvanPhoto[] = [")
if (startIdx < 0) {
  console.error("آرایه‌ی photos پیدا نشد")
  process.exit(1)
}
const arr = src.slice(startIdx)
const idMatches = [...arr.matchAll(/^    id: "([^"]+)"/gm)]
if (!idMatches.length) {
  console.error("هیچ رکورد عکسی پیدا نشد")
  process.exit(1)
}
const all = []
idMatches.forEach((m, i) => {
  const to = i + 1 < idMatches.length ? idMatches[i + 1].index : arr.length
  const blk = arr.slice(m.index, to),
    id = m[1]
  const altM = blk.match(/\n    alt: "([^"]+)"/)
  const capM = blk.match(/\n    caption:\s*"([^"]+)"/)
  if (!altM) add("e", id + ": alt پیدا نشد")
  if (!capM) {
    add("e", id + ": caption پیدا نشد")
    return
  }
  const alt = altM ? altM[1] : ""
  all.push({ photo: id, key: "default", text: capM[1], alt })
  const mapM = blk.match(/\n    captions: \{\n([\s\S]*?)\n    \},/)
  if (mapM)
    for (const p of [
      ...mapM[1].matchAll(
        /^      (?:"([^"]+)"|([A-Za-z][A-Za-z0-9]*)):\s*\n?\s*"([^"]+)",$/gm,
      ),
    ])
      all.push({ photo: id, key: p[1] || p[2], text: p[3], alt })
})
for (const c of all) {
  const tag = c.photo + " [" + c.key + "]",
    w = words(c.text).length
  for (const b of OBVIOUS)
    if (c.text.includes(b)) add("e", tag + ": توصیف بدیهی «" + b + "»")
  for (const b of HYPE)
    if (c.text.includes(b)) add("e", tag + ": ادعای تبلیغاتی «" + b + "»")
  if (w < 8) add("e", tag + ": خیلی کوتاه (" + w + " واژه)")
  else if (w > 45) add("e", tag + ": خیلی بلند (" + w + " واژه)")
  else if (w > 40) add("w", tag + ": بلندتر از حد مطلوب (" + w + " واژه)")
  if (c.text.trim() === c.alt.trim()) add("e", tag + ": زیرنویس دقیقاً همان alt است")
  else {
    const a = tokens(c.alt),
      b2 = tokens(c.text)
    let sh = 0
    for (const t of a) if (b2.has(t)) sh++
    const r = a.size ? sh / a.size : 0
    if (r >= 0.75)
      add("e", tag + ": هم‌پوشانی بالا با alt (" + Math.round(r * 100) + "٪)")
    else if (r >= 0.6)
      add("w", tag + ": هم‌پوشانی زیاد با alt (" + Math.round(r * 100) + "٪)")
  }
  const kh = (c.text.match(/خودروبر/g) || []).length
  const kf = (c.text.match(/کفی/g) || []).length
  if (kh > 2) add("w", tag + ": تکرار «خودروبر» (" + kh + " بار)")
  if (kf > 3) add("w", tag + ": تکرار «کفی» (" + kf + " بار)")
}
const seen = new Map()
for (const c of all) {
  const k = c.text.trim()
  if (seen.has(k))
    add("e", "زیرنویس تکراری: " + seen.get(k) + " ↔ " + c.photo + " [" + c.key + "]")
  else seen.set(k, c.photo + " [" + c.key + "]")
}
const op = new Map()
for (const c of all) {
  const o = words(c.text).slice(0, 3).join(" ")
  op.set(o, (op.get(o) || 0) + 1)
}
for (const [o, n] of op)
  if (n > 2) add("w", "شروع یکنواخت در " + n + " زیرنویس: «" + o + " …»")
const lens = all.map((c) => words(c.text).length)
const avg = lens.length ? Math.round(lens.reduce((a, b) => a + b, 0) / lens.length) : 0
console.log(
  "عکس‌ها: " +
    idMatches.length +
    "   زیرنویس‌ها: " +
    all.length +
    "   میانگین طول: " +
    avg +
    " واژه",
)
for (const e of errors) console.log("ERROR  " + e)
for (const w of warns) console.log("WARN   " + w)
console.log("خروجی: " + errors.length + " ERROR — " + warns.length + " WARN")
process.exit(errors.length ? 1 : 0)
