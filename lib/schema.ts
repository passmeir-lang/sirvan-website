import { site } from "@/config/site"

/**
 * JSON-LD builders — همه اسکیماها از config/site.ts تغذیه می‌شوند تا NAP همیشه یکسان بماند.
 * نکته: AggregateRating عمداً حذف شده — فقط با نظرات واقعی ثبت‌شده اضافه شود.
 */

type JsonLd = Record<string, unknown>

export function organizationSchema(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    alternateName: site.latinName,
    url: site.url,
    logo: `${site.url}/logo.svg`,
    contactPoint: site.phones.map((p) => ({
      "@type": "ContactPoint",
      telephone: p.e164,
      contactType: "customer service",
      areaServed: "IR",
      availableLanguage: ["fa"],
    })),
  }
}

export function localBusinessSchema(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": ["AutomotiveBusiness", "LocalBusiness"],
    "@id": `${site.url}/#business`,
    name: site.name,
    alternateName: site.latinName,
    url: site.url,
    telephone: site.primaryPhone.e164,
    image: `${site.url}/logo.svg`,
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      addressLocality: site.city,
      addressCountry: "IR",
      ...(site.streetAddress ? { streetAddress: site.streetAddress } : {}),
    },
    areaServed: site.areaServed.map((name) => ({ "@type": "City", name })),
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
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: args.name,
    description: args.description,
    url: `${site.url}${args.path}`,
    serviceType: args.name,
    provider: { "@id": `${site.url}/#business` },
    areaServed: site.areaServed.map((name) => ({ "@type": "City", name })),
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

export function articleSchema(args: {
  title: string
  description: string
  slug: string
  datePublished: string
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: args.title,
    description: args.description,
    inLanguage: "fa",
    datePublished: args.datePublished,
    mainEntityOfPage: `${site.url}/blog/${args.slug}/`,
    author: { "@type": "Organization", name: site.name },
    publisher: { "@id": `${site.url}/#business` },
  }
}
