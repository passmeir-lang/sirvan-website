import { cities } from "@/content/cities"
import { routes } from "@/content/routes"
import { segments } from "@/content/segments"
import { services, serviceHref } from "@/content/services"
import { posts, type BlogPost } from "@/content/blog"
import { expertLandings, landingHref, EXPERT_INDEX_PATH } from "@/content/expert"

/**
 * موتور لینک‌سازی داخلی قطعی
 * ══════════════════════════════
 * مشکل قبلی: لینک‌های داخلی دستی و پراکنده بودند؛ بعضی مقالات به هیچ صفحه‌ی
 * تجاری لینک نمی‌دادند و صفحات منطقه‌ای/مسیری عملاً جزیره بودند.
 *
 * رویکرد: هر مقصد قابل‌لینک یک LinkTarget است با خوشه، قصد خدمتی و نشانه‌ی
 * جغرافیایی. امتیازدهی کاملاً قطعی است — هیچ Math.random() یا Date در مسیر رندر
 * نیست، پس خروجی static export بین بیلدها پایدار می‌ماند.
 *
 * متن لنگر عمداً چندنسخه‌ای است و بر اساس هش مبدأ+مقصد انتخاب می‌شود؛ پس یک
 * مقصد از جاهای مختلف با عبارات متفاوت لینک می‌گیرد (طبیعی)، نه با یک exact-match
 * تکراری در ده‌ها جا (الگوی اسپم).
 */

export type ClusterId =
  "flatbed" | "intercity" | "zero-km" | "expert" | "roadside" | "pricing"
export type LinkKind =
  "service" | "segment" | "city" | "route" | "expert" | "article" | "tool"

export type LinkTarget = {
  kind: LinkKind
  slug: string
  href: string
  title: string
  blurb: string
  cluster: ClusterId
  anchors: string[]
  serviceSlugs: string[]
  geo: string[]
}

export const ESTIMATE_PATH = "/estimate/"
export const PRICING_PATH = "/pricing/"

const hasAny = (s: string, needles: string[]) => needles.some((n) => s.includes(n))

/**
 * تشخیص خوشه از اسلاگ لاتین.
 * عمداً از اسلاگ استفاده می‌شود و نه از فیلد فارسی cluster، تا مقایسه به نیم‌فاصله
 * حساس نباشد. ترتیب شرط‌ها مهم است.
 */
export function clusterFromSlug(slug: string, relatedService?: string): ClusterId {
  if (hasAny(slug, ["karshenas", "expert"])) return "expert"
  if (hasAny(slug, ["otoban", "batri", "emdad"])) return "roadside"
  if (hasAny(slug, ["sefr", "nemayandegi", "namayeshgah"])) return "zero-km"
  if (hasAny(slug, ["beynshahri", "shahr-digar"])) return "intercity"
  if (
    hasAny(slug, [
      "khodrobar",
      "kafi",
      "lux",
      "automatic",
      "tasadofi",
      "sport",
      "barghi",
      "classic",
      "kharab",
    ])
  )
    return "flatbed"
  if (slug.includes("tahvil")) return "zero-km"
  if (hasAny(slug, ["hazine", "gheymat", "price"])) return "pricing"
  if (relatedService === "haml-beynshahri") return "intercity"
  if (relatedService === "emdad-khodro" || relatedService === "yadak-kesh")
    return "roadside"
  return "flatbed"
}

/** نشانه‌های جغرافیایی شناخته‌شده — از داده‌ی واقعی مناطق و مسیرها */
const GEO_TOKENS = new Set(
  [...cities.map((c) => c.slug), ...routes.map((r) => r.slug)]
    .flatMap((s) => s.split("-"))
    .filter((t) => t.length > 2),
)
const geoOf = (slug: string) => slug.split("-").filter((t) => GEO_TOKENS.has(t))

/** هش قطعی و سبک (FNV-1a) — فقط برای انتخاب پایدار متن لنگر */
function stableHash(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h >>> 0
}

export function anchorFor(target: LinkTarget, sourceKey: string): string {
  if (target.anchors.length === 0) return target.title
  return target.anchors[stableHash(`${sourceKey}>${target.slug}`) % target.anchors.length]
}

function serviceAnchors(slug: string, title: string): string[] {
  if (slug === "khodrobar")
    return ["حمل خودرو با کفی خودروبر", "حمل خودرو با کفی", "انواع حمل خودرو با کفی"]
  if (slug === "haml-beynshahri")
    return ["حمل خودرو بین‌شهری", "خودروبر بین‌شهری از تهران", "ارسال خودرو به شهرستان"]
  if (slug === "expert-flatbed")
    return [
      "حمل خودرو همراه با کارشناس",
      "کفی همراه کارشناس فنی",
      "کارشناسی خودرو پیش از حمل",
    ]
  if (slug === "batri-be-dast")
    return ["باتری به دست تهران", "استارت خودرو در محل", "امداد باتری خودرو"]
  if (slug === "tamir-dar-mahal")
    return ["تعمیر خودرو در محل", "مکانیک سیار تهران", "رفع خرابی خودرو در محل"]
  if (slug === "rahasazi-va-winch")
    return ["وینچ خودرو", "رهاسازی خودرو از گل و برف", "خارج کردن خودرو از پارکینگ"]
  return [title]
}

const serviceTargets: LinkTarget[] = services.map((s) => ({
  kind: "service" as const,
  slug: s.slug,
  href: serviceHref(s),
  title: s.title,
  blurb: s.excerpt,
  cluster: clusterFromSlug(s.slug, s.slug),
  anchors: serviceAnchors(s.slug, s.title),
  serviceSlugs: [s.slug],
  geo: [],
}))

const segmentTargets: LinkTarget[] = segments.map((s) => ({
  kind: "segment" as const,
  slug: s.slug,
  href: `/khodrobar/${s.slug}/`,
  title: s.title,
  blurb: s.excerpt,
  cluster: clusterFromSlug(s.slug),
  anchors: [s.title],
  serviceSlugs: ["khodrobar"],
  geo: [],
}))

const cityTargets: LinkTarget[] = cities.map((c) => ({
  kind: "city" as const,
  slug: c.slug,
  href: `/coverage/${c.slug}/`,
  title: c.title,
  blurb: `زمان رسیدن تخمینی در ${c.title}: ${c.responseTime}`,
  cluster: "flatbed" as const,
  anchors: [
    `خودروبر کفی در ${c.title}`,
    `حمل خودرو در ${c.title}`,
    `کفی خودروبر ${c.title}`,
  ],
  serviceSlugs: ["khodrobar", "emdad-khodro", "yadak-kesh"],
  geo: geoOf(c.slug),
}))

const routeTargets: LinkTarget[] = routes.map((r) => ({
  kind: "route" as const,
  slug: r.slug,
  href: `/routes/${r.slug}/`,
  title: r.title,
  blurb: `${r.distance} — زمان تحویل تخمینی ${r.duration}`,
  cluster: "intercity" as const,
  anchors: [
    r.title,
    `حمل خودرو به ${r.destination}`,
    `قیمت حمل خودرو تهران به ${r.destination}`,
  ],
  serviceSlugs: ["haml-beynshahri", "khodrobar"],
  geo: geoOf(r.slug),
}))

const expertTargets: LinkTarget[] = expertLandings.map((l) => ({
  kind: "expert" as const,
  slug: l.slug,
  href: landingHref(l.slug),
  title: l.title,
  blurb: l.excerpt,
  cluster: (clusterFromSlug(l.slug) === "zero-km" ? "zero-km" : "expert") as ClusterId,
  anchors: [l.title],
  serviceSlugs: ["expert-flatbed", "khodrobar"],
  geo: geoOf(l.slug),
}))

const articleTargets: LinkTarget[] = posts.map((p) => ({
  kind: "article" as const,
  slug: p.slug,
  href: `/blog/${p.slug}/`,
  title: p.title,
  blurb: p.excerpt,
  cluster: clusterFromSlug(p.slug, p.relatedService),
  anchors: [p.title],
  serviceSlugs: p.relatedService ? [p.relatedService] : [],
  geo: geoOf(p.slug),
}))

const toolTargets: LinkTarget[] = [
  {
    kind: "tool",
    slug: "estimate",
    href: ESTIMATE_PATH,
    title: "برآورد آنلاین قیمت",
    blurb: "مسیر را روی نقشه مشخص کنید و بازه‌ی قیمت را همان لحظه ببینید.",
    cluster: "pricing",
    anchors: [
      "برآورد آنلاین قیمت حمل خودرو",
      "قیمت حمل خودرو با کفی",
      "محاسبه‌ی هزینه‌ی خودروبر",
    ],
    serviceSlugs: services.map((s) => s.slug),
    geo: [],
  },
  {
    kind: "tool",
    slug: "pricing",
    href: PRICING_PATH,
    title: "تعرفه و عوامل قیمت",
    blurb: "مبنای محاسبه‌ی قیمت، از مسافت و نوع خودرو تا بیمه و بارنامه.",
    cluster: "pricing",
    anchors: ["عوامل موثر بر قیمت حمل خودرو", "تعرفه‌ی خدمات خودروبر"],
    serviceSlugs: services.map((s) => s.slug),
    geo: [],
  },
  {
    kind: "tool",
    slug: "expert-index",
    href: EXPERT_INDEX_PATH,
    title: "کارشناسی خودرو در محل",
    blurb: "فهرست کامل سرویس‌های کارشناسی پیش از تحویل و پیش از حمل.",
    cluster: "expert",
    anchors: ["کارشناسی خودرو در محل", "خدمات کارشناسی خودرو"],
    serviceSlugs: ["expert-flatbed"],
    geo: [],
  },
  {
    kind: "tool",
    slug: "gallery",
    href: "/gallery/",
    title: "نمونه حمل‌های انجام‌شده",
    blurb: "تصاویر واقعی از خودروهایی که با کفی سیروان جابه‌جا شده‌اند.",
    cluster: "flatbed",
    anchors: [
      "نمونه حمل‌های انجام‌شده با کفی",
      "تصاویر واقعی حمل خودرو با کفی",
      "گالری حمل خودرو سیروان",
    ],
    serviceSlugs: ["khodrobar", "haml-beynshahri", "expert-flatbed"],
    geo: [],
  },
  {
    kind: "tool",
    slug: "home",
    href: "/",
    title: "کفی خودروبر تهران",
    blurb: "قیمت کفی خودروبر تهران پیش از تماس و اعزام شبانه‌روزی.",
    cluster: "flatbed",
    anchors: ["کفی خودروبر تهران", "خودروبر تهران"],
    serviceSlugs: ["khodrobar", "emdad-khodro", "yadak-kesh"],
    geo: ["tehran"],
  },
]

export const linkTargets: LinkTarget[] = [
  ...serviceTargets,
  ...segmentTargets,
  ...cityTargets,
  ...routeTargets,
  ...expertTargets,
  ...articleTargets,
  ...toolTargets,
]

export type LinkSource = {
  kind: LinkKind
  slug: string
  cluster: ClusterId
  serviceSlugs: string[]
  geo: string[]
}

export function sourceFromPost(post: BlogPost): LinkSource {
  return {
    kind: "article",
    slug: post.slug,
    cluster: clusterFromSlug(post.slug, post.relatedService),
    serviceSlugs: post.relatedService ? [post.relatedService] : [],
    geo: geoOf(post.slug),
  }
}

export function makeSource(
  kind: LinkKind,
  slug: string,
  opts: { cluster?: ClusterId; serviceSlugs?: string[] } = {},
): LinkSource {
  return {
    kind,
    slug,
    cluster: opts.cluster ?? clusterFromSlug(slug),
    serviceSlugs: opts.serviceSlugs ?? [],
    geo: geoOf(slug),
  }
}

/**
 * امتیازدهی ربط. وزن‌ها طوری انتخاب شده‌اند که هم‌خوشه بودن مهم‌ترین عامل باشد،
 * چون هدف اصلی تقویت اقتدار موضوعی درون‌خوشه‌ای است.
 */
export function scoreTarget(source: LinkSource, target: LinkTarget): number {
  if (target.kind === source.kind && target.slug === source.slug) return -1
  let score = 0
  if (target.cluster === source.cluster) score += 50
  score += target.serviceSlugs.filter((s) => source.serviceSlugs.includes(s)).length * 22
  score += target.geo.filter((g) => source.geo.includes(g)).length * 26
  const sourceTokens = new Set(source.slug.split("-").filter((t) => t.length > 2))
  score +=
    target.slug.split("-").filter((t) => t.length > 2 && sourceTokens.has(t)).length * 7
  if (
    source.kind === "article" &&
    (target.kind === "service" || target.kind === "segment")
  )
    score += 14
  if (source.kind !== "article" && target.kind === "article") score += 10
  return score
}

export function relatedLinks(
  source: LinkSource,
  opts: { kinds?: LinkKind[]; limit?: number; exclude?: string[] } = {},
): LinkTarget[] {
  const { kinds, limit = 4, exclude = [] } = opts
  return linkTargets
    .filter((t) => (kinds ? kinds.includes(t.kind) : true))
    .filter((t) => !exclude.includes(t.slug))
    .map((t) => ({ t, s: scoreTarget(source, t) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.t.slug.localeCompare(b.t.slug))
    .slice(0, limit)
    .map((x) => x.t)
}

/**
 * بسته‌ی کامل لینک برای یک مقاله: خدمت تجاری + منطقه + مسیر + کارشناس
 * + برآورد قیمت، به‌علاوه‌ی حداکثر ۵ مقاله‌ی پشتیبان.
 */
export function articleLinkBundle(post: BlogPost): {
  commercial: LinkTarget[]
  articles: LinkTarget[]
} {
  const source = sourceFromPost(post)
  const commercial = [
    ...relatedLinks(source, { kinds: ["service", "segment"], limit: 2 }),
    ...relatedLinks(source, { kinds: ["city"], limit: 1 }),
    ...relatedLinks(source, { kinds: ["route"], limit: 1 }),
    ...relatedLinks(source, { kinds: ["expert"], limit: 1 }),
    ...relatedLinks(source, { kinds: ["tool"], limit: 1 }),
  ]
  const estimate = toolTargets[0]
  if (!commercial.some((t) => t.slug === estimate.slug)) commercial.push(estimate)

  // اول انتخاب دستی نویسنده، سپس تکمیل خودکار
  const manual = (post.relatedPosts ?? [])
    .map((slug) => articleTargets.find((t) => t.slug === slug))
    .filter((t): t is LinkTarget => Boolean(t))
  const auto = relatedLinks(source, {
    kinds: ["article"],
    limit: 5,
    exclude: [post.slug, ...manual.map((m) => m.slug)],
  })
  return { commercial, articles: [...manual, ...auto].slice(0, 5) }
}
