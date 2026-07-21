/**
 * Build-time image pipeline (جایگزین next/image optimizer که در static export غیرفعال است).
 * عکس‌های خام را در پوشه assets/images بگذارید؛ خروجی AVIF/WebP در public/images تولید می‌شود.
 * اجرا: npm run images (به‌صورت خودکار قبل از build اجرا می‌شود)
 */
import { existsSync } from "node:fs"
import { mkdir, readdir } from "node:fs/promises"
import path from "node:path"

const SRC = "assets/images"
const OUT = "public/images"
const WIDTHS = [480, 768, 1200, 1600]

if (!existsSync(SRC)) {
  console.log(`[images] "${SRC}" not found — skipping (no raw images yet).`)
  process.exit(0)
}

const sharp = (await import("sharp")).default
await mkdir(OUT, { recursive: true })

const files = (await readdir(SRC)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))

for (const file of files) {
  const name = path.parse(file).name
  const input = sharp(path.join(SRC, file)).rotate()
  const meta = await input.metadata()
  for (const width of WIDTHS) {
    if (meta.width && meta.width < width) continue
    await input
      .clone()
      .resize({ width })
      .avif({ quality: 55 })
      .toFile(path.join(OUT, `${name}-${width}.avif`))
    await input
      .clone()
      .resize({ width })
      .webp({ quality: 72 })
      .toFile(path.join(OUT, `${name}-${width}.webp`))
  }
  console.log(`[images] optimized: ${file}`)
}

console.log(`[images] done — ${files.length} source image(s).`)
