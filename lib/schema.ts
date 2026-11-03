import { site } from "@/config/site"
import { galleryPhotos, photoFallbackSrc } from "@/content/gallery"

/**
 * سازنده‌های JSON-LD — همه از config/site.ts تغذیه می‌شوند تا NAP همیشه یکسان بماند.
 *
 * قواعد سخت‌گیرانه‌ی این فایل:
 *   ۱) هیچ AggregateRating یا Review ساختگی. content/testimonials.ts عمداً خالی است؛
 *      تا نظر واقعی ثبت‌شده نداریم، اسکیمای امتیاز اضافه نمی‌شود (ریسک جریمه‌ی گوگل).
 *   ۲) هر اسکیما باید محتوای *قابل مشاهده* همان صفحه را توصیف کند — اسکیما برای
 *      چیزی که کاربر نمی‌بیند، اسپم است.
 *   ۳) هیچ مدرک، گواهی، سابقه یا آماری که در مخزن پشتوانه ندارد ساخته نمی‌شود.
 *   ۴) شناسه‌های پایدار (@id) تا گراف موجودیت‌ها به هم گره بخورد و گوگل بفهمد همه‌ی
 *      این صفحات به یک کسب‌وکار واحد تعلق دارند:
 *        {url}/#org       → سازمان
 *        {url}/#business  → کسب‌وکار محلی (لنگر اصلی سئوی محلی)
 *        {url}/#website   → وب‌سایت
 */

type JsonLd = Record<string, unknown>

export const ORG_ID = `${site.url}/#org`
export const BUSINESS_ID = `${site.url}/#business`
export const WEBSITE_ID = `${site.url}/#website`

/**
 * تصاویر واقعی کسب‌وکار برای LocalBusiness.
 * گوگل برای LocalBusiness عکس واقعی از فعالیت را ترجیح می‌دهد؛ لوگو جای آن را نمی‌گیرد.
 * فقط عکس‌هایی که در رجیستری برای «اثبات» علامت خورده‌اند اینجا می‌آیند.
 */
const BUSINESS_PHOTOS = galleryPhotos
  .filter((p) => p.usage.includes("trust"))
  .map((p) => `${site.url}${photoFallbackSrc(p)}`)

const AREA_SERVED = site.areaServed.map((name) => ({ "@type": "City", name }))

export function organizationSchema(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: site.name,
    alternateName: site.latinName,
    url: site.url,
    logo: `${site.url}/logo.svg`,
    slogan: site.slogan,
    sameAs: [site.instagram.url],
    contactPoint: site.phones.map((p) => ({
      "@type": "ContactPoint",
      telephone: p.e164,
      contactType: "customer service",
      areaServed: "IR",
      availableLanguage: ["fa"],
    })),
  }
}

/**
 * اسکیمای وب‌سایت — گره‌ی ریشه‌ی گراف.
 * عمداً SearchAction ندارد: سایت جست‌وجوی داخلی ندارد و اعلام آن دروغ ساختاری است.
 */
export function webSiteSchema(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: site.url,
    name: site.name,
    alternateName: site.latinName,
    inLanguage: "fa-IR",
    publisher: { "@id": BUSINESS_ID },
  }
}

export function localBusinessSchema(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": ["AutomotiveBusiness", "LocalBusiness"],
    "@id": BUSINESS_ID,
    name: site.name,
    alternateName: site.latinName,
    url: site.url,
    telephone: site.primaryPhone.e164,
    image: BUSINESS_PHOTOS,
    logo: `${site.url}/logo.svg`,
    slogan: site.slogan,
    sameAs: [site.instagram.url],
    priceRange: "$$",
    currenciesAccepted: "IRR",
    knowsLanguage: ["fa"],
    parentOrganization: { "@id": ORG_ID },
    address: {
      "@type": "PostalAddress",
      addressLocality: site.city,
      addressCountry: "IR",
      ...(site.streetAddress ? { streetAddress: site.streetAddress } : {}),
    },
    areaServed: AREA_SERVED,
    contactPoint: site.phones.map((p) => ({
      "@type": "ContactPoint",
      telephone: p.e164,
      contactType: "customer service",
      areaServed: "IR",
      availableLanguage: ["fa"],
    })),
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      opens: "00:00",
      closes: "23:59",
    },
  }
}

export function serviceSchema(args: {
  name: string
  description: string
  path: string
  /** محدوده‌ی خدمت اگر با محدوده‌ی پیش‌فرض کسب‌وکار تفاوت دارد (مثلاً یک مسیر بین‌شهری) */
  areaServed?: string[]
  /** دسته‌بندی خدمت برای شفافیت بیشتر گراف */
  category?: string
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: args.name,
    description: args.description,
    url: `${site.url}${args.path}`,
    serviceType: args.name,
    ...(args.category ? { category: args.category } : {}),
    provider: { "@id": BUSINESS_ID },
    areaServed: args.areaServed
      ? args.areaServed.map((name) => ({ "@type": "City", name }))
      : AREA_SERVED,
    availableChannel: {
      "@type": "ServiceChannel",
      servicePhone: site.primaryPhone.e164,
      serviceUrl: `${site.url}/estimate/`,
    },
  }
}

export function faqSchema(faqs: Array<{ q: string; a: string }>): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  }
}

export function breadcrumbSchema(items: Array<{ name: string; href: string }>): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${site.url}${item.href}`,
    })),
  }
}

/**
 * اسکیمای مقاله.
 *
 * نکته‌ی صداقت: اگر dateModified داده نشود، همان datePublished استفاده می‌شود.
 * هرگز تاریخ به‌روزرسانی جعلی تولید نمی‌کنیم تا صفحه «تازه» به نظر برسد.
 */
export function articleSchema(args: {
  title: string
  description: string
  slug: string
  datePublished?: string
  dateModified?: string
  /** خوشه‌ی موضوعی مقاله */
  section?: string
  image?: string
}): JsonLd {
  const url = `${site.url}/blog/${args.slug}/`
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: args.title,
    description: args.description,
    inLanguage: "fa-IR",
    ...(args.datePublished ? { datePublished: args.datePublished } : {}),
    ...(args.dateModified ?? args.datePublished ? { dateModified: args.dateModified ?? args.datePublished } : {}),
    ...(args.section ? { articleSection: args.section } : {}),
    ...(args.image ? { image: [args.image] } : {}),
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    isPartOf: { "@id": WEBSITE_ID },
    author: { "@id": ORG_ID },
    publisher: { "@id": BUSINESS_ID },
  }
}

/**
 * اسکیمای فهرست — برای صفحات هاب (مسیرها، مناطق، خدمات، مجله).
 * به گوگل می‌گوید این صفحه یک فهرست راهبری است و اعضای آن کدام‌اند.
 */
export function itemListSchema(args: {
  name: string
  items: Array<{ name: string; href: string }>
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: args.name,
    numberOfItems: args.items.length,
    itemListElement: args.items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: `${site.url}${item.href}`,
    })),
  }
}

/**
 * اسکیمای صفحه‌ی تماس / درباره — WebPage با گره به کسب‌وکار.
 */
export function webPageSchema(args: {
  name: string
  description: string
  path: string
  type?: "WebPage" | "ContactPage" | "AboutPage" | "CollectionPage"
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": args.type ?? "WebPage",
    name: args.name,
    description: args.description,
    url: `${site.url}${args.path}`,
    inLanguage: "fa-IR",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": BUSINESS_ID },
  }
}
