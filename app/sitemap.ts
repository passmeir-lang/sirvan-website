import type { MetadataRoute } from "next"
import { site } from "@/config/site"
import { canonicalPath } from "@/lib/seo"
import { services, serviceHref } from "@/content/services"
import { segments } from "@/content/segments"
import { cities } from "@/content/cities"
import { routes } from "@/content/routes"
import { posts } from "@/content/blog"
import { expertLandings, landingHref } from "@/content/expert"

export const dynamic = "force-static"

/**
 * نقشه‌ی سایت
 *
 * سیاست lastModified: تاریخ فقط روی صفحاتی می‌آید که واقعاً در این اسپرینت تغییر
 * کرده‌اند؛ پست‌های وبلاگ تاریخ انتشار واقعی خودشان را می‌گیرند و بقیه اصلاً
 * lastModified ندارند. تازگی جعلی نمی‌سازیم.
 *
 * امنیت: /admin/، /api/admin/، /pricing-admin/ و /dashboard/pricing/ هرگز نباید اینجا بیایند.
 * همچنین /privacy/ عمداً حذف شده: صفحه robots.index=false دارد و قرار دادن یک مسیر
 * noindex در نقشه‌ی سایت تناقض سیگنال است و در Search Console خطا تولید می‌کند.
 *
 * همه‌ی مسیرها از canonicalPath رد می‌شوند (هماهنگ با trailingSlash: true) و بر اساس
 * مسیر یکتاسازی می‌شوند تا هیچ URL دوباره ثبت نشود.
 */
const TEHRAN_CONTENT_DATE = "2026-10-20"
const SEO_SPRINT_DATE = "2026-08-12"
/** اسپرینت عکاسی واقعی — صفحاتی که در این تاریخ محتوای بصری گرفتند */
const PHOTO_SPRINT_DATE = "2026-10-02"
/** تصاویر واقعی تازه و سه راهنمای عمیق منتشرشده در این اسپرینت */
const CONTENT_SPRINT_DATE = "2026-10-02"

type Row = {
  path: string
  priority: number
  changeFrequency: "daily" | "weekly" | "monthly" | "yearly"
  lastModified?: string
}

const staticRows: Row[] = [
  {
    path: "/",
    priority: 1,
    changeFrequency: "weekly",
    lastModified: TEHRAN_CONTENT_DATE,
  },
  {
    path: "/khodrobar/",
    priority: 1,
    changeFrequency: "weekly",
    lastModified: CONTENT_SPRINT_DATE,
  },
  {
    path: "/estimate/",
    priority: 0.9,
    changeFrequency: "monthly",
    lastModified: SEO_SPRINT_DATE,
  },
  {
    path: "/services/",
    priority: 0.8,
    changeFrequency: "monthly",
    lastModified: SEO_SPRINT_DATE,
  },
  {
    path: "/routes/",
    priority: 0.8,
    changeFrequency: "monthly",
    lastModified: SEO_SPRINT_DATE,
  },
  {
    path: "/expert/",
    priority: 0.8,
    changeFrequency: "monthly",
    lastModified: SEO_SPRINT_DATE,
  },
  {
    path: "/coverage/",
    priority: 0.7,
    changeFrequency: "monthly",
    lastModified: TEHRAN_CONTENT_DATE,
  },
  {
    path: "/blog/",
    priority: 0.7,
    changeFrequency: "weekly",
    lastModified: TEHRAN_CONTENT_DATE,
  },
  {
    path: "/pricing/",
    priority: 0.7,
    changeFrequency: "monthly",
    lastModified: SEO_SPRINT_DATE,
  },
  {
    path: "/compare/",
    priority: 0.6,
    changeFrequency: "monthly",
    lastModified: SEO_SPRINT_DATE,
  },
  { path: "/faq/", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact/", priority: 0.6, changeFrequency: "yearly" },
  { path: "/reviews/", priority: 0.5, changeFrequency: "weekly", lastModified: TEHRAN_CONTENT_DATE },
  { path: "/about/", priority: 0.5, changeFrequency: "yearly" },
  {
    path: "/gallery/",
    priority: 0.7,
    changeFrequency: "monthly",
    lastModified: PHOTO_SPRINT_DATE,
  },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const rows: Row[] = [...staticRows]

  // serviceHref رعایت می‌شود تا مسیر ریدایرکت‌شونده (مثل /services/khodrobar/) وارد نقشه نشود
  for (const s of services)
    rows.push({
      path: serviceHref(s),
      priority: 0.8,
      changeFrequency: "monthly",
      lastModified: SEO_SPRINT_DATE,
    })

  for (const s of segments)
    rows.push({
      path: `/khodrobar/${s.slug}/`,
      priority: 0.9,
      changeFrequency: "monthly",
    })

  for (const l of expertLandings)
    rows.push({
      path: landingHref(l.slug),
      priority: 0.8,
      changeFrequency: "monthly",
      lastModified: SEO_SPRINT_DATE,
    })

  for (const r of routes)
    rows.push({ path: `/routes/${r.slug}/`, priority: 0.8, changeFrequency: "monthly" })

  for (const c of cities)
    rows.push({
      path: `/coverage/${c.slug}/`,
      priority: 0.7,
      changeFrequency: "monthly",
      lastModified: TEHRAN_CONTENT_DATE,
    })

  for (const p of posts)
    rows.push({
      path: `/blog/${p.slug}/`,
      priority: 0.6,
      changeFrequency: "monthly",
      lastModified: p.dateModified ?? p.publishDate,
    })

  const byPath = new Map<string, Row>()
  for (const row of rows) {
    const path = canonicalPath(row.path)
    const prev = byPath.get(path)
    if (!prev || row.priority > prev.priority) byPath.set(path, { ...row, path })
  }

  return [...byPath.values()]
    .sort((a, b) => b.priority - a.priority || a.path.localeCompare(b.path))
    .map((row) => ({
      url: `${site.url}${row.path}`,
      priority: row.priority,
      changeFrequency: row.changeFrequency,
      ...(row.lastModified ? { lastModified: new Date(row.lastModified) } : {}),
    }))
}
