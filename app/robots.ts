import type { MetadataRoute } from "next"
import { site } from "@/config/site"

export const dynamic = "force-static"

/**
 * لایه‌ی ۱ محافظت از پنل مدیریت
 * ══════════════════════════════
 * موتورهای جستجوی موجه این مسیرها را نمی‌خوانند و فهرست نمی‌کنند.
 *
 * این فقط لایه‌ی اول است و به تنهایی امنیت نیست — robots.txt فقط یک
 * درخواست مودبانه است. امنیت واقعی از لایه‌ی ۳ به بعد است:
 *   لایه ۲ → هدر X-Robots-Tag (public/_headers و functions/_middleware.ts)
 *   لایه ۳ → ریدایرکت کاربر ناشناس (functions/_middleware.ts)
 *   لایه ۴ → Cloudflare Access
 *   لایه ۵ → اعتبارسنجی JWT در Worker (server/access.ts)
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/admin/", "/pricing-admin/", "/dashboard/pricing/"],
      },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  }
}
