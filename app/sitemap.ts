import type { MetadataRoute } from "next"
import { site } from "@/config/site"
import { services } from "@/content/services"
import { cities } from "@/content/cities"
import { routes } from "@/content/routes"
import { posts } from "@/content/blog"

export const dynamic = "force-static"

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = [
    "",
    "services/",
    "coverage/",
    "routes/",
    "pricing/",
    "about/",
    "faq/",
    "contact/",
    "blog/",
  ]

  return [
    ...staticPaths.map((p) => ({
      url: `${site.url}/${p}`,
      changeFrequency: "weekly" as const,
      priority: p === "" ? 1 : 0.8,
    })),
    ...services.map((s) => ({
      url: `${site.url}/services/${s.slug}/`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...cities.map((c) => ({
      url: `${site.url}/coverage/${c.slug}/`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...routes.map((r) => ({
      url: `${site.url}/routes/${r.slug}/`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...posts.map((p) => ({
      url: `${site.url}/blog/${p.slug}/`,
      lastModified: p.publishDate,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ]
}
