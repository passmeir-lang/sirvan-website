/**
 * Build-time image pipeline (جایگزین next/image optimizer که در static export غیرفعال است).
 *
 * عکس‌های خام Sirvan را در assets/images بگذارید؛ خروجی AVIF/WebP/JPEG در public/images
 * تولید می‌شود. اجرا: npm run images (به‌صورت خودکار قبل از build اجرا می‌شود).
 *
 * چرا JPEG هم تولید می‌کنیم؟ <picture> باید یک fallback واقعی داشته باشد؛ اگر مرورگر
 * نه AVIF بفهمد نه WebP، تگ <img> باید به یک فایل موجود اشاره کند.
 *
 * عرض‌ها به عرض واقعی منبع clamp می‌شوند تا هرگز عکس را بزرگ‌نمایی (upscale) نکنیم.
 */
import { existsSync } from "node:fs"
import { mkdir, readdir } from "node:fs/promises"
import path from "node:path"

const SRC = "assets/images"
const OUT = "public/images"
const WIDTHS = [400, 640, 960, 1280]

/** عکسی که به‌عنوان تصویر پیش‌فرض اشتراک‌گذاری اجتماعی (Open Graph) استفاده می‌شود. */
const OG_SOURCE = "sirvan-khodrobar-haml-khodro-lux-land-cruiser"
const OG_OUT = "og-default.jpg"

if (!existsSync(SRC)) {
  console.log(`[images] "${SRC}" not found — skipping (no raw images yet).`)
  process.exit(0)
}

const sharp = (await import("sharp")).default
await mkdir(OUT, { recursive: true })

const files = (await readdir(SRC)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
let emitted = 0

for (const file of files) {
  const name = path.parse(file).name
  const input = sharp(path.join(SRC, file)).rotate()
  const meta = await input.metadata()
  const native = meta.width ?? 0

  const widths = [...new Set(WIDTHS.map((w) => Math.min(w, native)))].filter((w) => w > 0)

  for (const width of widths) {
    const base = path.join(OUT, `${name}-${width}`)
    await input.clone().resize({ width }).webp({ quality: 72 }).toFile(`${base}.webp`)
    await input
      .clone()
      .resize({ width })
      .jpeg({ quality: 78, progressive: true, mozjpeg: true })
      .toFile(`${base}.jpg`)
    emitted += 2
    try {
      await input.clone().resize({ width }).avif({ quality: 55 }).toFile(`${base}.avif`)
      emitted += 1
    } catch {
      console.warn(`[images] AVIF unsupported for ${name}-${width} — skipped.`)
    }
  }
  console.log(`[images] ${file} -> ${widths.join(", ")}px`)
}

/**
 * تصویر Open Graph — ۱۲۰۰×۶۳۰ با برش cover.
 * JPEG است چون خزنده‌های شبکه‌های اجتماعی همیشه AVIF/WebP را پشتیبانی نمی‌کنند.
 */
const ogSrc = files.find((f) => path.parse(f).name === OG_SOURCE)
if (ogSrc) {
  await sharp(path.join(SRC, ogSrc))
    .rotate()
    .resize({ width: 1200, height: 630, fit: "cover", position: "attention" })
    .jpeg({ quality: 82, progressive: true, mozjpeg: true })
    .toFile(path.join(OUT, OG_OUT))
  console.log(`[images] open-graph -> ${OG_OUT}`)
} else {
  console.warn(`[images] OG source "${OG_SOURCE}" not found — og image not generated.`)
}

console.log(`[images] done — ${files.length} source(s), ${emitted} derivative(s).`)
