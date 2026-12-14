import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { analyticsActionFor } from "../lib/analytics-action"
import { summarizeContacts } from "../lib/contact-summary"
import { readContactStats, statsDayList } from "../server/contact-stats"
import { leadKey, todayKey, statKey } from "../server/leads"
import { onRequest as eventApi } from "../functions/api/event"
import { onRequest as leadApi } from "../functions/api/lead"
import { onRequest as adminApi } from "../functions/api/admin/leads"
import { onRequest as middleware } from "../functions/_middleware"
import { site } from "../config/site"
import type { Env, KVNamespace, PagesContext } from "../server/env"
import type { StatsResponse } from "../server/leads"
let passed = 0
const check = (actual: unknown, expected: unknown) => {
  assert.deepEqual(actual, expected)
  passed++
}
class MockKV implements KVNamespace {
  data = new Map<string, string>()
  lists: Array<{ prefix?: string; cursor?: string }> = []
  pageSize = 2
  async get(key: string) {
    return this.data.get(key) ?? null
  }
  async put(key: string, value: string) {
    this.data.set(key, value)
  }
  async delete(key: string) {
    this.data.delete(key)
  }
  async list(options?: { prefix?: string; limit?: number; cursor?: string }) {
    this.lists.push(options ?? {})
    const keys = [...this.data.keys()]
      .filter((key) => key.startsWith(options?.prefix ?? ""))
      .sort()
    const offset = Number(options?.cursor ?? 0),
      limit = Math.min(options?.limit ?? 1000, this.pageSize)
    const slice = keys.slice(offset, offset + limit).map((name) => ({ name }))
    return {
      keys: slice,
      list_complete: offset + limit >= keys.length,
      cursor: String(offset + limit),
    }
  }
}
function ctx(request: Request, env: Env = {}): PagesContext {
  return {
    request,
    env,
    params: {},
    data: {},
    next: async () => new Response("NEXT"),
    waitUntil: () => {},
  }
}
check(site.instagram.url, "https://instagram.com/khodrobarsirvan/")
check(site.instagram.handle, "khodrobarsirvan")
check(analyticsActionFor("tel:+989100000000", null), {
  event: "call",
  detail: "call-link",
})
check(analyticsActionFor("https://wa.me/989100000000?text=private", null), {
  event: "whatsapp",
  detail: "whatsapp-link",
})
check(analyticsActionFor("https://example.com/wa.me", null), null)
check(analyticsActionFor("/estimate/", null), null)
check(analyticsActionFor("tel:+98", "call-click-bottom-nav"), {
  event: "call",
  detail: "call-click-bottom-nav",
})
check(analyticsActionFor(site.instagram.url, null), {
  event: "instagram",
  detail: "instagram-link",
})
check(todayKey(new Date("2026-10-12T20:29:59Z")), "2026-10-12")
check(todayKey(new Date("2026-10-12T20:30:00Z")), "2026-10-13")
check(statsDayList(3, new Date("2026-10-12T20:30:00Z")), [
  "2026-10-13",
  "2026-10-12",
  "2026-10-11",
])
const kv = new MockKV(),
  now = new Date("2026-10-13T12:00:00Z"),
  day = todayKey(now)
kv.data.set(statKey(day, "call", "google"), "4")
kv.data.set(statKey(day, "call", "google|campaign"), "4")
kv.data.set(statKey(day, "whatsapp", "instagram"), "3")
kv.data.set(statKey(day, "lead", "google"), "99") // Legacy double counting is not trusted.
kv.data.set(statKey(day, "pageview", "google"), "20")
kv.data.set(statKey(day, "call", "broken"), "NaN")
kv.data.set(statKey("2025-01-01", "call", "google"), "999")
for (let i = 0; i < 5; i++) {
  const at = new Date(now.getTime() - i * 1000)
  kv.data.set(
    leadKey(at.getTime(), String(i)),
    JSON.stringify({
      id: String(i),
      createdAt: at.toISOString(),
      phone: "09100000000",
      source: i < 3 ? "google" : "instagram",
    }),
  )
}
const stats = await readContactStats(kv, 3, now),
  summary = summarizeContacts(stats)
check(stats.days.length, 3)
check(stats.timeZone, "Asia/Tehran")
check(summary.total.call, 4)
check(summary.total.whatsapp, 3)
check(summary.total.lead, 5)
check(summary.total.pageview, 20)
check(summary.sources.find((s) => s.source === "google")?.lead, 3)
check(summary.sources.find((s) => s.source === "instagram")?.lead, 2)
check(
  summary.sources.some((s) => s.source.includes("|")),
  false,
)
check(summary.days[1].call, 0)
check(
  kv.lists.some((l) => Boolean(l.cursor)),
  true,
)
check(
  kv.lists.some((l) => l.prefix === "stat:"),
  false,
)
const empty = await readContactStats(new MockKV(), 7, now)
check(empty.days.length, 7)
check(summarizeContacts(empty).total.call, 0)
const noAuth = await adminApi(
  ctx(new Request("https://example.test/api/admin/leads?view=stats"), {
    PRICING_KV: kv,
    ENVIRONMENT: "production",
    ALLOW_INSECURE_LOCAL_ADMIN: "true",
    ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
    ACCESS_AUD: "x",
  }),
)
check(noAuth.status, 401)
const gated = await middleware(
  ctx(new Request("https://example.test/admin/leads/"), {
    ENVIRONMENT: "production",
    ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
    ACCESS_AUD: "x",
  }),
)
check(gated.status, 302)
check(gated.headers.get("location"), "/")
const local: Env = {
  PRICING_KV: kv,
  ENVIRONMENT: "development",
  ALLOW_INSECURE_LOCAL_ADMIN: "true",
}
const valid = await adminApi(
  ctx(new Request("http://localhost/api/admin/leads?view=stats&days=3.9"), local),
)
check(valid.status, 200)
check(((await valid.json()) as StatsResponse).days.length, 3)
const missing = await adminApi(
  ctx(new Request("http://localhost/api/admin/leads?view=stats"), {
    ENVIRONMENT: "development",
    ALLOW_INSECURE_LOCAL_ADMIN: "true",
  }),
)
check(missing.status, 503)
const leadKV = new MockKV()
const post = (event: string, origin = "https://example.test") =>
  new Request("https://example.test/api/event", {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ event, source: "google" }),
  })
check((await eventApi(ctx(post("call"), { PRICING_KV: leadKV }))).status, 204)
check(leadKV.data.get(statKey(todayKey(), "call", "google")), "1")
check((await eventApi(ctx(post("lead"), { PRICING_KV: leadKV }))).status, 204)
check(
  [...leadKV.data.keys()].some((k) => k.includes(":lead:")),
  false,
)
await eventApi(ctx(post("call", "https://attacker.test"), { PRICING_KV: leadKV }))
check(leadKV.data.get(statKey(todayKey(), "call", "google")), "1")
const form = () =>
  new Request("https://example.test/api/lead", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone: "09100000000", name: "TEST", source: "google" }),
  })
const first = await leadApi(ctx(form(), { PRICING_KV: leadKV }))
check(first.status, 200)
const retry = await leadApi(ctx(form(), { PRICING_KV: leadKV }))
check(retry.status, 200)
check([...leadKV.data.keys()].filter((k) => k.startsWith("lead:")).length, 1)
check(summarizeContacts(await readContactStats(leadKV, 1)).total.lead, 1)
check(leadKV.data.get(statKey(todayKey(), "lead", "google")), "1")
const spam = new Request("https://example.test/api/lead", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ phone: "09100000001", company: "BOT" }),
})
await leadApi(ctx(spam, { PRICING_KV: leadKV }))
check([...leadKV.data.keys()].filter((k) => k.startsWith("lead:")).length, 1)
const formText = readFileSync("components/shared/LeadForm.tsx", "utf8")
check(formText.includes('track("lead"'), false)
const nav = readFileSync("components/shared/StickyActionBar.tsx", "utf8")
for (const name of ["تماس فوری", "واتساپ", "call-click-bottom-nav", "whatsapp-click-bottom-nav"])
  check(nav.includes(name), true)
check(nav.includes("window.scrollY"), false)
check(nav.includes("grid-cols-5"), false)
check(nav.includes("grid-cols-[minmax(0,44fr)_minmax(0,56fr)]"), true)
check(nav.includes("inert={!visible}"), true)
// CTA-aware auto-hide (scoped to <main>, button-sized CTAs only) + progressive glass backdrop
for (const needle of [
  "IntersectionObserver",
  "MutationObserver",
  "usePathname",
  'getElementById("main-content")',
  "CTA_THRESHOLD = 0.15",
  "MIN_CTA_HEIGHT = 38",
  "[data-bottom-nav]",
  "useState(true)",
  "sticky-blur",
  "motion-reduce:transition-none",
  "pointer-events-none fixed inset-x-0 bottom-0 z-40",
])
  check(nav.includes(needle), true)
// Symmetric enter/exit on the layers (never on the zone, never via visibility/display toggles)
for (const needle of [
  "transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
  "will-change-[opacity,transform]",
  '"translate-y-0 opacity-100" : "translate-y-4 opacity-0"',
])
  check(nav.includes(needle), true)
for (const needle of ["invisible translate-y-4", "transition-[opacity,transform,visibility]"])
  check(nav.includes(needle), false)
// Subtle header glass via utilities (no .glass-header class)
const header = readFileSync("components/shared/Header.tsx", "utf8")
for (const needle of [
  "bg-[#0A0A0C]/80",
  "backdrop-blur-md",
  "backdrop-saturate-[1.25]",
  "[-webkit-backdrop-filter:blur(12px)_saturate(1.25)]",
  "border-b border-white/10",
])
  check(header.includes(needle), true)
const stickyCss = readFileSync("app/globals.css", "utf8")
for (const needle of [
  ".sticky-blur {",
  "backdrop-filter: blur(18px) saturate(150%)",
  "-webkit-mask-image: linear-gradient(to top, rgba(0, 0, 0, 1) 0%",
])
  check(stickyCss.includes(needle), true)
const home = readFileSync("app/page.tsx", "utf8")
check(home.includes("pb-12 pt-4"), true)
check(readFileSync("app/admin/leads/page.tsx", "utf8").includes("index: false"), true)
console.log(
  `PASS ${passed}; FAIL 0 — contact tracking, protected dashboard, pagination, stored forms and mobile UX`,
)
