import type { Metadata } from "next"
import { site } from "@/config/site"
import { OG_IMAGE_HEIGHT, OG_IMAGE_PATH, OG_IMAGE_WIDTH } from "@/content/gallery"

/**
 * تصویر اشتراک‌گذاری پیش‌فرض. Next.js شیء openGraph صفحه را جایگزین (نه ادغام) شیء
 * layout می‌کند؛ پس هر صفحه‌ای که pageMetadata می‌گرفت og:image نداشت و پیش‌نمایش لینک
 * در واتساپ و تلگرام بی‌تصویر بود. اکنون همیشه یک تصویر واقعی منتشر می‌شود.
 */
export const DEFAULT_SHARE_IMAGE = {
  url: OG_IMAGE_PATH,
  width: OG_IMAGE_WIDTH,
  height: OG_IMAGE_HEIGHT,
  alt: "خودروی شاسی‌بلند سفید روی کفی خودروبر سیروان",
}

/**
 * لایه‌ی مرکزی متادیتا و کنونیکال
 * ══════════════════════════════════
 * هدف: یک منبع واحد برای ساخت متادیتای صفحات تا سه خطای رایج سئو دیگر تکرار نشود:
 *
 *   ۱) ناسازگاری اسلش پایانی — next.config.mjs مقدار trailingSlash: true دارد،
 *      پس هر کنونیکال باید حتماً با «/» تمام شود. اگر یک صفحه بدون اسلش کنونیکال
 *      بدهد، گوگل دو نسخه از یک صفحه می‌بیند.
 *   ۲) کنونیکال مطلق در بعضی صفحات و نسبی در بعضی دیگر (قبلاً /estimate/ و
 *      /compare/ مطلق بودند و بقیه نسبی) — چون metadataBase در layout.tsx تنظیم
 *      شده، مسیر نسبی کافی و امن‌تر است.
 *   ۳) فراموش شدن openGraph.url — بدون آن، لینک‌های اشتراک‌گذاری کنونیکال اشتباه
 *      اعلام می‌کنند.
 *
 * قاعده: هیچ صفحه‌ای نباید متادیتا را دستی بسازد؛ همه از همین توابع استفاده کنند.
 */

/** حداکثر طول پیشنهادی عنوان برای جلوگیری از بریدن در نتایج گوگل فارسی */
// Homepage and area pages carry the phone number in the title (call from mobile SERP), so the cap is 66.
export const TITLE_MAX = 66
/** حداکثر طول پیشنهادی توضیحات متا */
export const DESCRIPTION_MAX = 160

/**
 * مسیر را به شکل استاندارد سایت درمی‌آورد: با «/» شروع و با «/» تمام می‌شود.
 * صفحه‌ی اصلی همیشه «/» است.
 */
export function canonicalPath(path: string): string {
  if (!path || path === "/") return "/"
  let p = path.trim()
  if (!p.startsWith("/")) p = `/${p}`
  if (!p.endsWith("/")) p = `${p}/`
  return p
}

/** آدرس مطلق قابل استفاده در JSON-LD و og:url */
export function absoluteUrl(path: string): string {
  return `${site.url}${canonicalPath(path)}`
}

type PageMetadataArgs = {
  /** عنوان کامل و نهایی صفحه — بدون افزودن خودکار نام برند */
  title: string
  description: string
  /** مسیر صفحه، مثلاً "/khodrobar/" */
  path: string
  /** کلیدواژه‌های صفحه — فقط جایی که واقعاً موضوع صفحه‌اند */
  keywords?: string[]
  type?: "website" | "article"
  publishedTime?: string
  modifiedTime?: string
  /** تصویر اختصاصی صفحه برای Open Graph و Twitter */
  image?: { url: string; alt: string; width?: number; height?: number }
  /** صفحات کم‌ارزش برای جستجو (مثل حریم خصوصی) */
  noindex?: boolean
}

/**
 * سازنده‌ی متادیتای صفحه — کنونیکال، OpenGraph و Twitter را یکجا و سازگار تولید می‌کند.
 *
 * نکته: title را به‌صورت absolute می‌دهیم تا الگوی «%s | نام برند» در layout دوباره
 * نام برند را اضافه نکند؛ عنوان‌های ما خودشان نام برند را در جای درست دارند.
 */
export function pageMetadata(args: PageMetadataArgs): Metadata {
  const path = canonicalPath(args.path)
  const image = args.image ?? DEFAULT_SHARE_IMAGE
  return {
    title: { absolute: args.title },
    description: args.description,
    ...(args.keywords && args.keywords.length > 0 ? { keywords: args.keywords } : {}),
    alternates: { canonical: path },
    openGraph: {
      type: args.type ?? "website",
      locale: "fa_IR",
      siteName: site.name,
      title: args.title,
      description: args.description,
      url: path,
      ...(args.publishedTime ? { publishedTime: args.publishedTime } : {}),
      ...(args.modifiedTime ? { modifiedTime: args.modifiedTime } : {}),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: args.title,
      description: args.description,
      images: [image.url],
    },
    ...(args.noindex
      ? { robots: { index: false, follow: true } }
      : { robots: { index: true, follow: true } }),
  }
}

/**
 * عنوان تجاری استاندارد سایت: «موضوع | مزیت یا مکان | برند»
 * فقط زمانی استفاده شود که هر سه بخش واقعاً محتوای صفحه را توصیف کنند.
 */
export function commercialTitle(topic: string, qualifier?: string): string {
  return qualifier ? `${topic} | ${qualifier} | ${site.name}` : `${topic} | ${site.name}`
}
