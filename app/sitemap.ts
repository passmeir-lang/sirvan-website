import type { MetadataRoute } from "next"
import { site } from "@/config/site"
import { serviceHref, services } from "@/content/services"
import { segments } from "@/content/segments"
import { cities } from "@/content/cities"
import { routes } from "@/content/routes"
import { posts } from "@/content/blog"
import { expertLandings } from "@/content/expert"

export const dynamic = "force-static"

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = [
    "",
    "khodrobar/",
    "estimate/",
    "compare/",
    "services/",
    "services/expert-flatbed/",
    "expert/",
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
      priority: p === "" || p === "khodrobar/" ? 1 : 0.8,
    })),
    ...services
      .filter((s) => !s.href)
      .map((s) => ({
        url: `${site.url}${serviceHref(s)}`,
        changeFrequency: "monthly" as const,
        priority: 0.9,
      })),
    ...expertLandings.map((l) => ({
      url: `${site.url}/expert/${l.slug}/`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...segments.map((s) => ({
      url: `${site.url}/khodrobar/${s.slug}/`,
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
