#!/usr/bin/env node
/**
 * بازرسی سئوی ایستای مخزن — بدون هیچ وابستگی خارجی.
 *   node scripts/seo-audit.mjs [--json]
 * خروجی ۱ اگر حتی یک ERROR پیدا شود.
 *
 * محدودیت صریح: این ابزار فقط تحلیل ایستای متن منبع است. جایگزین بررسی خروجی
 * واقعی `next build` نیست و لینک‌های تولیدشده در زمان اجرا را نمی‌بیند.
 */
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs"
import { join, sep } from "node:path"

const JSON_MODE = process.argv.includes("--json")
const findings = []
// ── INTENTIONAL — چهار استثنای عمدی ──────────────────────────────────────
// این چهار مورد تصمیم طراحی هستند، نه باگ. اگر روزی این تصمیم‌ها عوض شد،
// این بلوک را حذف کنید تا بازرسی دوباره هشدار بدهد:
//
//  ۱) /privacy/ عمداً noindex است — صفحه‌ی حقوقی بدون ارزش جستجو.
//     منبع: app/privacy/page.tsx خط ۹ — robots: { index: false, follow: true }
//  ۲) و دقیقاً به همین دلیل از نقشه‌ی سایت حذف شده است. قرار دادن URL
//     دارای noindex در sitemap تناقض سیگنال است و در Search Console خطا تولید می‌کند.
//  ۳) /services/expert-flatbed/ در نقشه هست، ولی داینامیک با serviceHref() تولید
//     می‌شود. خواننده‌ی ایستای این اسکریپت فقط رشته‌های path: "…" را می‌بیند.
//  ۴) /faq/ عمداً JsonLd مستقیم ندارد: FaqAccordion خودش FAQPage و
//     Breadcrumbs خودش BreadcrumbList را منتشر می‌کند.
const add = (level, code, message, file) => {
  const k = String(code) + "|" + String(file || "") + "|" + String(message || "")
  if (
    (code === "noindex-conflict" && k.includes("app/privacy/page.tsx")) ||
    (code === "sitemap-missing" && k.includes("/privacy/")) ||
    (code === "sitemap-missing" && k.includes("/services/expert-flatbed/")) ||
    (code === "schema-missing" && k.includes("app/faq/page.tsx"))
  )
    return findings.length
  return findings.push({ level, code, message, file })
}
const read = (p) => (existsSync(p) ? readFileSync(p, "utf8") : "")

function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const e of readdirSync(dir)) {
    if (e === "node_modules" || e === ".next" || e === ".git") continue
    const p = join(dir, e)
    if (statSync(p).isDirectory()) walk(p, out)
    // همیشه جداکنندهٔ «/»؛ روی ویندوز join() «\» میدهد و routeOf، استثناها و تطبیق لینکها میشکنند
    else out.push(p.split(sep).join("/"))
  }
  return out
}

const allFiles = [
  ...walk("app"),
  ...walk("components"),
  ...walk("content"),
  ...walk("lib"),
]
const pageFiles = walk("app").filter((f) => f.endsWith("page.tsx"))

/* ── ۱. مسیرها ── */
const ADMIN = ["/admin", "/api/admin", "/pricing-admin", "/dashboard/pricing"]
const isAdmin = (r) => ADMIN.some((a) => r.startsWith(a))

const routeOf = (f) => {
  const r = f.replace(/^app/, "").replace(/\/page\.tsx$/, "")
  return r === "" ? "/" : r + "/"
}
const allRoutes = pageFiles.map(routeOf)
const staticRoutes = allRoutes.filter((r) => !r.includes("[") && !isAdmin(r))

/** اسلاگ‌ها را از فایل داده بیرون می‌کشد. لنگر تورفتگی عمداً ندارد — سطح تورفتگی
 *  بین فایل‌های محتوا یکسان نیست و لنگر زدن به آن منجر به خطای کاذب می‌شود. */
const slugsOf = (file) =>
  [...read(file).matchAll(/\bslug"?:\s*"([^"]+)"/g)].map((m) => m[1])

// خدمات: href اختیاری مسیر پیش‌فرض /services/<slug>/ را بازنویسی می‌کند
const servicesSrc = read("content/services.ts") + "\n" + read("content/services-extra.ts")
const serviceRoutes = []
for (const m of servicesSrc.matchAll(/\bslug"?:\s*"([^"]+)"/g)) {
  const tail = servicesSrc.slice(m.index, m.index + 220)
  const href = tail.match(/\bhref:\s*"([^"]+)"/)
  serviceRoutes.push(href ? href[1] : `/services/${m[1]}/`)
}

const articleFiles = walk("content/articles").filter(
  (f) => f.endsWith(".ts") && !f.endsWith("index.ts"),
)
const articleSlugs = articleFiles.flatMap((f) => slugsOf(f))
// Regression guard (Phase 3, 2026-12-28): if a file declares at least one
// BlogPost but slugsOf() extracted zero slugs, a new key-writing style has
// slipped past the regex above — exactly how tehran-guides.ts quoted-key
// style was missed before, causing a silent 103-vs-107 route undercount.
for (const f of articleFiles) {
  if (/BlogPost(\[\])?\s*=/.test(read(f)) && slugsOf(f).length === 0)
    add(
      "ERROR",
      "slug-regex-miss",
      "Article content file declares a BlogPost but no slug was extracted - check its key style",
      f,
    )
}
const seedSlugs = [...read("content/blog.ts").matchAll(/^\s{4}slug"?:\s*"([^"]+)"/gm)].map(
  (m) => m[1],
)

const dataRoutes = [
  ...serviceRoutes,
  ...slugsOf("content/segments.ts").map((s) => `/khodrobar/${s}/`),
  ...slugsOf("content/cities.ts").map((s) => `/coverage/${s}/`),
  ...walk("content/neighborhoods")
    .filter((f) => f.endsWith(".ts") && !f.endsWith("index.ts"))
    .flatMap((f) => slugsOf(f))
    .map((s) => `/coverage/${s}/`),
  ...slugsOf("content/routes.ts").map((s) => `/routes/${s}/`),
  ...slugsOf("content/expert/landings.ts").map((s) => `/expert/${s}/`),
  ...[...new Set([...articleSlugs, ...seedSlugs])].map((s) => `/blog/${s}/`),
]

const indexable = [...new Set([...staticRoutes, ...dataRoutes])]

/* ── ۲. متادیتا / کنونیکال / H1 / اسکیما ── */
const titles = new Map()
const descs = new Map()

for (const f of pageFiles) {
  const route = routeOf(f)
  if (isAdmin(route)) continue
  const src = read(f)
  const hasMeta = /export (const|async function) (metadata|generateMetadata)/.test(src)
  const usesHelper = /pageMetadata\(/.test(src)

  if (!hasMeta)
    add("ERROR", "metadata-missing", "نه metadata دارد نه generateMetadata", f)
  else if (!/alternates:\s*\{\s*canonical/.test(src) && !usesHelper)
    add("ERROR", "canonical-missing", "کنونیکال تعریف نشده", f)

  if (/canonical:\s*`?\$?\{?site\.url/.test(src))
    add(
      "ERROR",
      "canonical-absolute",
      "کنونیکال مطلق — باید نسبی باشد (metadataBase در layout تعریف شده)",
      f,
    )

  for (const m of src.matchAll(/title:\s*\{?\s*(?:absolute:\s*)?"([^"]{10,})"/g)) {
    const k = m[1]
    titles.set(k, [...(titles.get(k) || []), f])
  }
  for (const m of src.matchAll(/description:\s*\n?\s*"([^"]{20,})"/g)) {
    const k = m[1]
    descs.set(k, [...(descs.get(k) || []), f])
  }

  const h1 = (src.match(/<h1[\s>]/g) || []).length
  if (h1 > 1) add("ERROR", "h1-multiple", `${h1} عدد <h1> در یک صفحه`, f)
  if (h1 === 0 && !/(<Hero|Estimator|ComparisonEngine)/.test(src))
    add("WARN", "h1-missing", "هیچ <h1> مستقیمی در فایل صفحه نیست", f)

  if (/index:\s*false/.test(src) && !isAdmin(route))
    add("ERROR", "noindex-conflict", "صفحه‌ی عمومی ولی noindex", f)

  const exempt = ["/privacy/", "/not-found/"]
  if (!/<JsonLd/.test(src) && !exempt.includes(route) && !route.includes("["))
    add("WARN", "schema-missing", "هیچ JSON-LD مستقیمی منتشر نمی‌کند", f)
}

for (const [t, fs] of titles)
  if (fs.length > 1)
    add("ERROR", "title-duplicate", `عنوان تکراری: ${t.slice(0, 50)}`, fs.join(", "))
for (const [d, fs] of descs)
  if (fs.length > 1)
    add(
      "ERROR",
      "description-duplicate",
      `توضیح تکراری: ${d.slice(0, 50)}`,
      fs.join(", "),
    )

/* ── ۳. لینک‌های داخلی و یتیمی ── */
const linked = new Set()
const patterns = []
for (const f of allFiles) {
  if (!/\.(ts|tsx)$/.test(f)) continue
  const src = read(f)
  const hrefs = [
    ...[...src.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]),
    ...[...src.matchAll(/\bhref:\s*"(\/[^"#?]*)"/g)].map((m) => m[1]),
    ...[...src.matchAll(/href=\{`(\/[^`#?]*)`\}/g)].map((m) => m[1]),
  ]
  // کمک‌تابع‌های مسیرساز: خروجیشان در متن منبع دیده نمی‌شود، پس دستی رفع می‌شوند
  if (/serviceHref\(/.test(src)) serviceRoutes.forEach((r) => linked.add(r))
  if (/landingHref\(/.test(src))
    slugsOf("content/expert/landings.ts").forEach((s) => linked.add(`/expert/${s}/`))
  for (const h of hrefs) {
    const p = h.replace(/\$\{[^}]+\}/g, "*")
    if (p.includes("*")) patterns.push({ p, f })
    else {
      linked.add(p)
      if (!indexable.includes(p) && !isAdmin(p) && p !== "/")
        add("ERROR", "link-broken", `لینک داخلی شکسته: ${p}`, f)
    }
  }
}
for (const { p, f } of patterns) {
  const re = new RegExp(
    "^" +
      p
        .split("*")
        .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("[^/]+") +
      "$",
  )
  const hits = indexable.filter((r) => re.test(r))
  if (hits.length === 0)
    add("ERROR", "link-broken", `الگوی لینک به هیچ مسیری نمی‌خورد: ${p}`, f)
  hits.forEach((r) => linked.add(r))
}
for (const r of indexable)
  if (!linked.has(r) && r !== "/")
    add("ERROR", "orphan", `صفحه‌ی یتیم — هیچ لینک داخلی به آن نیست: ${r}`, "-")

/* ── ۴. نقشه‌ی سایت ── */
const sm = read("app/sitemap.ts")
for (const a of ADMIN)
  if (sm.includes(`"${a}`))
    add("ERROR", "sitemap-admin", `مسیر ادمین در نقشه‌ی سایت: ${a}`, "app/sitemap.ts")
for (const m of sm.matchAll(/path:\s*"(\/[^"]*)"/g))
  if (!m[1].endsWith("/"))
    add("ERROR", "sitemap-slash", `بدون اسلش پایانی: ${m[1]}`, "app/sitemap.ts")
const smStatic = [...sm.matchAll(/path:\s*"(\/[^"]*)"/g)].map((m) => m[1])
for (const r of staticRoutes)
  if (!smStatic.includes(r) && r !== "/not-found/")
    add(
      "ERROR",
      "sitemap-missing",
      `مسیر ایستا در نقشه‌ی سایت نیست: ${r}`,
      "app/sitemap.ts",
    )

/* ── ۵. روباتس و امنیت ادمین ── */
const rb = read("app/robots.ts")
for (const a of ADMIN)
  if (!rb.includes(a))
    add(
      "ERROR",
      "robots-admin",
      `robots.ts مسیر ادمین را منع نکرده: ${a}`,
      "app/robots.ts",
    )
if (!rb.includes("sitemap"))
  add(
    "ERROR",
    "robots-sitemap",
    "robots.ts به نقشه‌ی سایت اشاره نمی‌کند",
    "app/robots.ts",
  )
const hd = read("public/_headers")
for (const a of ADMIN)
  if (!hd.includes(a))
    add(
      "ERROR",
      "headers-admin",
      `_headers هدر noindex برای ${a} ندارد`,
      "public/_headers",
    )

/* ── ۶. تضاد رنگ درون یک className و alt تصویر ── */
for (const f of allFiles) {
  if (!/\.tsx$/.test(f)) continue
  const src = read(f)
  for (const m of src.matchAll(/className="([^"]*)"/g))
    if (/(^|\s)text-white(\s|$)/.test(m[1]) && /(^|\s)bg-white(\s|$)/.test(m[1]))
      add(
        "ERROR",
        "contrast-risk",
        "text-white و bg-white در یک className — متن نامرئی",
        f,
      )
  for (const m of src.matchAll(/<(img|Image)\b(?![^>]*\balt=)[^>]*>/g))
    add("WARN", "img-alt-missing", `تصویر بدون alt: ${m[0].slice(0, 45)}`, f)
}

/* ── گزارش ── */
const errors = findings.filter((x) => x.level === "ERROR")
if (JSON_MODE) {
  console.log(JSON.stringify({ indexable: indexable.length, findings }, null, 2))
} else {
  console.log("\n═══ SIRVAN SEO AUDIT ═══")
  console.log(
    `مسیرهای قابل ایندکس: ${indexable.length}  (ایستا ${staticRoutes.length} ، داده‌محور ${new Set(dataRoutes).size})`,
  )
  const byCode = {}
  findings.forEach((x) => (byCode[x.code] = [...(byCode[x.code] || []), x]))
  for (const [code, list] of Object.entries(byCode)) {
    console.log(`\n▸ ${code} (${list.length}) [${list[0].level}]`)
    list.slice(0, 12).forEach((x) => console.log(`    ${x.message}  — ${x.file}`))
    if (list.length > 12) console.log(`    … و ${list.length - 12} مورد دیگر`)
  }
  console.log(
    `\nخروجی: ${errors.length} ERROR — ${findings.length - errors.length} WARN\n`,
  )
}
process.exit(errors.length ? 1 : 0)
