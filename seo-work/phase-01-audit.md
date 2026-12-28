# Phase 1 — Discovery and Audit

**Project:** Sirvan Vehicle Transport (خودروبر سیروان) — https://sirvankhodrobar.ir/
**Spec:** `seo-audit.md`, Section 8 ("PHASE 1 — COMPLETE WEBSITE DISCOVERY AND AUDIT")
**Run date:** 2026-12-27
**Agent:** background coding agent (no prior persistent state found — see Note below)

> **Note on persistent state:** The invoking brief referenced `SEO-AGENT-BOOTSTRAP.md` and a
> prior `seo-progress.md` identifying Phase 1 as `NOT_STARTED`. Neither file exists in this
> repository, and neither does `seo-work/`. Only `seo-audit.md` (the real master plan) and
> `scripts/seo-audit.mjs` (a static auditor) exist. This document and the accompanying
> `seo-progress.md` are being created fresh in this run, not resumed from a prior state.

---

## 0. Evidence classification key

- **[VERIFIED]** — confirmed directly in this session (source code read, tool output, live check that actually ran).
- **[HISTORICAL]** — carried over from Section 4 of `seo-audit.md`, not re-checked this session.
- **[ESTIMATE]** — a reasonable inference from available evidence, not independently confirmed.
- **[HYPOTHESIS]** — a plausible explanation or recommendation, unverified.
- **[LIMITATION]** — access/tooling was unavailable in this session; the item is documented, not resolved.

---

## 1. Required inputs/access — status

| Required input (Section 8) | Status | Detail |
|---|---|---|
| Read access to the live website | **[LIMITATION]** | `curl https://sirvankhodrobar.ir/` from this sandbox fails: DNS resolves the host to `198.18.2.34` (RFC 2544 benchmark test range — not a real routable production address), and the TLS handshake is immediately reset (`curl: (35) Recv failure: Connection was reset`). General internet egress works (`https://www.google.com` returns `200 OK` from the same shell), so this is specific to this domain in this sandbox — most likely egress filtering, not a live-site outage. Live crawl, live HTTP status/headers, live robots.txt/sitemap.xml, redirect behavior, and rendered-DOM checks could **not** be performed. |
| Google Search Console access | **[LIMITATION]** | The connected Searchata tool (both Google Search Console and Bing Webmaster Tools) returned: *"This workspace needs an active Searchata plan. Manage or renew your plan at https://searchata.com/upgrade, then retry this tool."* No current GSC data could be pulled. The Section 4 historical snapshot remains **[HISTORICAL]**, not refreshed to **[VERIFIED]**. |
| Website analytics access | **Partial [VERIFIED]** | No third-party analytics platform access exists to query (see §5.6) — the site deliberately does not use Google Analytics. A first-party, in-house event tracker (`lib/track.ts`) exists and is wired sitewide, but its collected data lives server-side (`/api/event`) and was not reachable from this session (same network limitation as above). Its *design* was audited from source; its *collected data* was not. |
| CMS/hosting/deployment access (read-only) | **[VERIFIED]** | Full read access to the repository source was available and used — this satisfies the "read-only is sufficient for this phase" requirement. |

**Consequence:** every finding below that depends on live HTTP behavior, Core Web Vitals field/lab data, actual current Search Console metrics, or GBP/listing state is explicitly marked unverifiable this session. Nothing below substitutes an assumption for one of these — per Section 6 and the Phase 1 Risk note, each is flagged rather than worked around.

---

## 2. Technology stack, CMS, hosting, deployment [VERIFIED]

- **Framework:** Next.js `^15.1.6` (App Router), React `^19.0.0` (`package.json`).
- **Rendering mode:** fully static export — `next.config.mjs`: `output: "export"`, `trailingSlash: true`. There is no Node server at runtime.
- **Hosting:** Cloudflare Pages, free plan (per `next.config.mjs` comment and `docs/SEO-GSC-CHECKLIST.md`). No server-side rendering in production.
- **Images:** `images: { unoptimized: true }` — Next's server image optimizer is unavailable in static export; images are pre-optimized at build time by `scripts/optimize-images.mjs` (sharp → AVIF/WebP).
- **Pricing/CMS layer:** a custom admin panel at `/admin/pricing/` backed by Cloudflare KV (`lib/use-pricing-config.ts`, `pricing/store.ts`, `pricing/kv-schema.ts`), with a pre-build live snapshot fetch (`scripts/fetch-live-pricing.mjs`) and a factory-default fallback (`pricing/defaults.ts`) when KV/live fetch is unavailable.
- **Admin protection (defense in depth, per `app/robots.ts` header comment):**
  1. `robots.txt` disallow on `/admin/`, `/api/admin/`, `/pricing-admin/`, `/dashboard/pricing/` (polite-only, not security).
  2. `X-Robots-Tag` header via `public/_headers` / `functions/_middleware.ts`.
  3. Anonymous-user redirect in `functions/_middleware.ts`.
  4. Cloudflare Access.
  5. JWT validation in a Worker (`server/access.ts`).
- **Routing map (from `app/**/page.tsx`):** homepage, `/khodrobar/` (+ dynamic `[segment]`), `/services/` (+ dynamic `[slug]`, + static `/services/expert-flatbed/`), `/pricing/`, `/estimate/`, `/contact/`, `/gallery/`, `/coverage/` (+ dynamic `[slug]`), `/routes/` (+ dynamic `[slug]`), `/blog/` (+ dynamic `[slug]`), `/expert/` (+ dynamic `[slug]`), `/about/`, `/faq/`, `/compare/`, `/reviews/`, `/privacy/` (intentionally `noindex`), plus `/admin/*` (pricing, leads, comments, notifications).
- **Generated route count (static analysis, see §3):** 103 indexable routes total — 17 static + 88 data-driven (services, segments, coverage cities/neighborhoods, routes, expert landing pages, blog posts).

---

## 3. Technical SEO & indexability [VERIFIED — static source analysis]

The repository already contains a static SEO auditor, `scripts/seo-audit.mjs`, which inspects the actual page source (metadata, canonical, H1 count, noindex conflicts, duplicate titles/descriptions, JSON-LD presence, internal link graph/orphans, sitemap coverage, robots.ts rules, image `alt`, and a CSS contrast-risk check). It explicitly documents its own limit: *"static source analysis only — not a substitute for inspecting actual `next build` output, and it cannot see links generated at runtime."* Treating it as a legitimate first audit pass (not a replacement for the blocked live crawl), I ran it:

```
═══ SIRVAN SEO AUDIT ═══
مسیرهای قابل ایندکس: 103  (ایستا 17 ، دادهمحور 88)
خروجی: 0 ERROR — 0 WARN
```

Per-item findings this covers:

| Item (Section 8 checklist) | Finding |
|---|---|
| Indexability / noindex conflicts | **[VERIFIED] No issue found.** Script checks every public page for `index: false`; 0 conflicts. `/privacy/` is intentionally `noindex` (`app/privacy/page.tsx`) — a deliberate, documented exception, not a bug. |
| Canonical tags | **[VERIFIED] No issue found.** Every page defines `alternates.canonical` or uses the `pageMetadata()` helper; canonicals are relative (not absolute), consistent with `metadataBase` being set once in `app/layout.tsx`. |
| Meta robots | **[VERIFIED]** Global default `robots: { index: true, follow: true }` in `app/layout.tsx`; per-page overrides only where intended (`/privacy/`). |
| Title tags / meta descriptions | **[VERIFIED] No duplicates found** across all 103 routes (script hashes title/description text and flags any shared by >1 file; 0 hits). |
| H1-H6 hierarchy | **[VERIFIED] No issue found.** 0 pages with >1 `<h1>`; 0 pages with a missing H1 (allowing for pages using a `<Hero>`/`<Estimator>`/`<ComparisonEngine>` component, which render their own H1 outside the static page file text). |
| Structured data | **[VERIFIED]** JSON-LD present on all applicable pages; the two intentional exceptions (`/faq/`'s accordion emits its own `FAQPage`/`BreadcrumbList`, and the dynamic `/services/expert-flatbed/` route) are documented in the script itself, not silent gaps. Global `Organization`, `LocalBusiness`/`AutomotiveBusiness`, and `WebSite` JSON-LD are emitted once in `app/layout.tsx` (`lib/schema.ts`) with stable `@id`s linking the graph. |
| Sitemap coverage | **[VERIFIED] No issue found** against source: every static route except `/not-found/` appears in `app/sitemap.ts`; no admin route is present in it; every entry has a trailing slash. `/privacy/` and `/services/expert-flatbed/` are intentionally absent/handled specially (documented in both `scripts/seo-audit.mjs` and `app/sitemap.ts` comments) — `/privacy/` because publishing a noindex URL in a sitemap is a contradictory signal; `expert-flatbed` because it's generated via a `serviceHref()` helper the static reader can't trace, but it **is** in the live route list in §2. |
| Robots directives | **[VERIFIED]** `app/robots.ts` disallows all four admin paths and references the sitemap; `public/_headers` carries matching `X-Robots-Tag` entries for the same four paths. |
| Internal links / orphan pages | **[VERIFIED] No orphans found.** Script builds the full internal-link graph (including two routing helpers, `serviceHref()` and `landingHref()`, that generate links the static reader can't see directly, and are special-cased) and found every one of the 103 indexable routes linked from somewhere. |
| Broken links | **[VERIFIED] No issue found** against source-declared paths. **[LIMITATION]** this only proves a link's target *route exists in the codebase* — it cannot prove the link returns `200` on the live, deployed site, because live HTTP access is blocked (§1). |
| Duplicate / near-duplicate pages | **[VERIFIED] No duplicate titles/descriptions.** Spot-checked two neighborhood content files (`content/neighborhoods/shargh.ts`) in full: each neighborhood entry carries genuinely unique street names, landmarks, and locally-specific "common scenario" copy (e.g. Tehranpars/Hakimieh content describes a specific freeway on-ramp breakdown pattern; Narmak/Resalat content describes car-dealership pickup requests) — this is not templated boilerplate with the city name swapped. No evidence of mass-generated near-duplicate location pages (Principle F compliance). |
| Image `alt` text | **[VERIFIED] No missing `alt` found** by the static scan (`<img>`/`<Image>` without an `alt` attribute). **[LIMITATION]** script cannot judge whether existing `alt` text is *descriptive* vs. keyword-stuffed — that needs a manual/visual pass, not performed this session. |
| Redirect chains | **[LIMITATION]** Requires live HTTP access (blocked, §1). No redirect logic was found in the static site itself beyond the middleware-level admin-access redirect (`functions/_middleware.ts`), which is access control, not an SEO redirect. |
| Mobile usability | **[LIMITATION]** Requires live rendering/device emulation (blocked, §1). The codebase shows mobile-conscious engineering decisions (Tailwind responsive classes throughout, `min-h-11`/`min-h-12` tap targets on CTA buttons, a `StickyActionBar` component) but this is not a substitute for an actual mobile-usability check. |
| Core Web Vitals | **[LIMITATION — partially verifiable from source only.]** `app/layout.tsx` preloads the heading font (`Estedad[wght].woff2`) specifically because, per its own code comment, it "colors the homepage's LCP element," and *deliberately does not* preload the body font (`Vazirmatn`) to avoid spending mobile bandwidth on two font files at once. This matches `docs/SEO-GSC-CHECKLIST.md`'s own note that the homepage LCP is a text headline, not an image, and warns that adding a hero image later would remove this advantage. This is a real, verified *engineering intent*, not a measured CWV score — no Lighthouse/PageSpeed/CrUX data could be pulled this session. |
| Sitemap (file itself) | **[HISTORICAL]** Section 4 says the sitemap was previously reported error-free with "74 discovered URLs" (per `docs/SEO-GSC-CHECKLIST.md`'s own checklist item). The current source-declared route count is **103** (§2) — meaningfully higher than the historical 74. This could mean genuine growth since that note was written, or it could mean the 74-URL figure predates several of the data-driven route types (segments, expert landings) seen now. **Re-verify the live sitemap's URL count in GSC once access is restored — do not assume either explanation.** |

---

## 4. Content findings

- **[VERIFIED]** Coverage pages (`app/coverage/[slug]/page.tsx`) are built from a shared template plus per-area content data (`content/cities.ts`, `content/neighborhoods/*.ts`): each area gets its own `intro` paragraphs, `landmarks`, `scenarios`, `localFaqs`, and a `responseTime`. Parent/child area relationships (e.g. city → neighborhood) are modeled explicitly, with cross-links to the parent area, to `/pricing/`, `/estimate/`, and to the matching intercity `/routes/tehran-<slug>/` page when one exists.
- **[VERIFIED]** Spot-checked content is genuinely area-specific (see §3, duplicate-content row) — not generic boilerplate.
- **[VERIFIED]** `content/neighborhoods/` currently covers only `shargh.ts`, `gharb.ts`, `shomal.ts`, `jonub.ts` (east/west/north/south Tehran clusters). This matches the 8 coverage-area list from `docs/SEO-GSC-CHECKLIST.md` (`gharb-tehran`, `shargh-tehran`, `shomal-tehran`, `jonub-tehran`, `karaj`, `eslamshahr-shahriar`, `pardis-boomehen`, `forudgah-imam`) at the city-cluster level; deeper neighborhood-level pages only exist for the four Tehran quadrants, not yet for Karaj, Eslamshahr/Shahriar, Pardis/Bumehen, or Imam airport. **[ESTIMATE]** this is consistent with Section 3's stated priority order (Tehran first) rather than a gap — but it means Priority 2/3 areas (Karaj, Pardis, Bumehen) currently have one page each rather than neighborhood-level depth. Flag for Phase 2 keyword-to-page planning.
- **[VERIFIED]** `/reviews/` (`app/reviews/page.tsx`) is a genuine comment/experience submission page (moderated, no phone numbers or private info shown), not a page of curated testimonials — there is currently **no visible social-proof content** (no published reviews, no `Review`/`AggregateRating` schema). This is an intentional, documented choice (`docs/SEO-GSC-CHECKLIST.md`: *"never expect Review or AggregateRating — deliberately not published because no real review data has been recorded yet"*), i.e. correct Principle F compliance, but it is also a real content/trust gap today (see §7 conversion findings).
- **[LIMITATION]** Could not assess blog article depth/quality at scale (only confirmed blog routes exist and are linked/sitemapped; did not read blog article bodies this session). Flag for a follow-up content-quality pass.

---

## 5. Local SEO findings

- **[VERIFIED]** NAP (name/address/phone) is centralized in one file, `config/site.ts`, explicitly labeled *"SINGLE SOURCE OF TRUTH — NAP"*, consumed by header, footer, call/WhatsApp buttons, and all JSON-LD. This is good engineering practice for NAP consistency.
- **[VERIFIED — gap]** `config/site.ts` line 47: `streetAddress: ""` with a code comment marking it `TODO: exact office address for the contact page and LocalBusiness schema`. Because `lib/schema.ts` only includes `streetAddress` in the `PostalAddress` object when it's truthy, the live `LocalBusiness`/`AutomotiveBusiness` JSON-LD currently **omits a street address entirely**, and the `/contact/` page shows only a service-area description ("Tehran, full coverage of all Tehran areas, Karaj and surrounding; intercity nationwide"), not a street address. This weakens local-pack/Maps signal strength and Google Business Profile ↔ on-site NAP matching (Section 8 "Local SEO weaknesses" / Section 12's "ensure on-site service-area claims match the listing exactly" cannot be fully checked without this value, and GBP itself could not be checked at all this session — no GBP connector tool exists in this environment). 
- **[VERIFIED]** `areaServed` in `config/site.ts` lists Tehran, Karaj, Eslamshahr, Shahriar, Pardis, Bumehen, Varamin, Pakdasht — consistent with Section 3's Priority 1/2/3 cities, and with the 8-area coverage list in `docs/SEO-GSC-CHECKLIST.md`.
- **[VERIFIED]** `config/site.ts`'s `avgResponseTehran` field carries a code comment explaining it was *deliberately corrected* from a previous "under 30 minutes" claim because that contradicted the per-area response-time values in `content/cities.ts` (Karaj/Eslamshahr: 25–40 min; Imam airport: 30–45 min) — "an indefensible claim damages both customer trust and page-quality evaluation." This is a real, already-resolved local-SEO consistency fix, not an open issue — noting it as a positive finding (Principle D/G compliance already in place).
- **[LIMITATION]** Google Business Profile state (categories, posts, photos, review responses, service-area settings) could not be checked — no GBP access/connector is available in this session. This is squarely Phase 5's domain (Section 12) but Section 8 also asks for "Local SEO weaknesses," so flagging the total absence of GBP visibility here as a Phase 1 gap to close before/alongside Phase 5.

---

## 6. Competitor findings [HYPOTHESIS / ESTIMATE — see caveats]

A general web search (not an Iran-geo-targeted SERP tool, and not Search Console) for "خودروبر تهران کفی خودروبر" surfaced:

- **khodrobarbia.com** — nationwide flatbed/tow service, includes a dedicated "jarsaghil" (recovery) section.
- **kafikhodrobar.com**, **khodrobar1.com** — Tehran-focused flatbed/transport listings (found via `atlaq.com`); the search flagged both as possibly stale/expired domain records.
- **yadakj.com** — towing/parts-adjacent service focused on central/east/west Tehran.
- **microsanat.com** — sells car-carrier/flatbed equipment itself, not a transport service competitor.
- A Neshan Maps listing surfacing multiple car-carrier/towing companies across Tehran province.

**[LIMITATION]** This is a general web search, not a live Google.ir SERP check, and not Search Console competitive data — Section 6's preferred evidence hierarchy (live Iran SERPs, then Semrush with its documented non-Iran-database limitation) could not be used: no Iran-geo SERP tool and no Semrush connector exist in this session. Treat every domain above as an unverified lead, not a confirmed live competitor — "if these are still active" was the search tool's own caveat, not resolved here. This satisfies the *exploratory* competitor-research requirement but not a verified one; Phase 2 should re-run this with an Iran-geo SERP check before relying on it for keyword-cannibalization or positioning decisions.

---

## 7. Conversion findings

- **[VERIFIED] Strong, consistent CTA architecture.** Every page renders inside a shared layout (`app/layout.tsx`) carrying an `EmergencyBanner`, persistent `Header`, a `StickyActionBar`, and the `SourceTracker`. `CallButton` (`tel:` link) and a WhatsApp button appear above the fold on commercial pages (contact, pricing, estimate, coverage pages) — e.g. `/contact/` puts both directly under the H1 with explicit "don't wait for the form in an emergency, call directly" copy.
- **[VERIFIED] Clear trust-signal copy on `/pricing/`:** an explicit "our pricing commitments" list — final price confirmed before dispatch (not "approximate" or "after loading"), no hidden fees, an official waybill (بارنامه) for intercity transport, and an explicit promise to decline a service honestly if it isn't needed. This directly supports Principle D (authenticity) and addresses a classic conversion-friction point (price uncertainty) head-on.
- **[VERIFIED] Named responsible contact person** ("مسئول پاسخگویی: آقای خالدیان") shown on the contact page — a concrete trust signal, not an anonymous business.
- **[VERIFIED — gap, cross-referenced from §4] No visible social proof.** `/reviews/` is a submission form, not a showcase of real customer reviews, and no review schema is published (intentionally, per Principle F — no fabricated reviews). Net effect: a visitor currently has no third-party trust signal to see before calling/messaging. This is a legitimate, non-fabricable gap to solve operationally (collect and *display* real reviews) rather than an SEO/schema fix.
- **[VERIFIED] Dual conversion paths on `/contact/`:** immediate call/WhatsApp **and** a `LeadForm` for users who can't talk (e.g. in a quiet environment) or are just gathering a quote — code comment explicitly frames this as "a second conversion path for someone not ready to call" that used to lose that visitor entirely.
- **[VERIFIED — needs reconciliation, see §8] Pricing transparency vs. Section 5 historical figures.** The live pricing is not a static quoted number — it's computed at request/build time (`computePrices()` / `getBuildPricing()`), sourced from either a live KV-backed admin panel snapshot or `pricing/defaults.ts`. The factory defaults carry an explicit code comment: *"Owner-confirmed rate (1405/10, version 3): flatbed/expert-escort base 4,500,000 + 100,000/km in-city, 45,000/km intercity, minimum invoice 4,500,000."* This **matches** Section 5's "Tehran flatbed base price: 4.5M toman [HISTORICAL]" almost exactly, but Section 5's second figure — "Tehran→Karaj base price: 12M toman [HISTORICAL]" — is **not** represented as a flat city-pair price anywhere in the current engine; the current model is base + per-km, not flat per-route pricing. **This needs explicit reconciliation before Phase 4 publishes or restates either figure** — either the 12M figure is stale and superseded by the per-km model, or it was always meant as an illustrative computed total for that specific route/distance. Do not assume either answer; the business owner (or the live admin-configured current value, which was not reachable this session) should confirm. No pricing claim was validated as currently correct and none should be published from this audit alone, per Section 5.

---

## 8. Section 4 historical baseline — reconciliation status

Section 4's historical GSC snapshot, query list, and landing-page performance data **remain [HISTORICAL]** — they were **not** refreshed to [VERIFIED] this session (GSC access blocked, §1). The sitemap URL-count discrepancy (74 historical vs. 103 current source-declared, §3) and the pricing-figure discrepancy (§7) are the two concrete, actionable items that a current GSC pull and a live-pricing check would resolve. Everything else in Section 4 should be treated as a comparison baseline only, not current fact, until Search Console access is restored.

---

## 9. Prioritized issue list

Ranked by expected effect on qualified Tehran/Karaj leads (Principle A), given everything found this session:

1. **(Local SEO, content-ops, not code)** Fill in `config/site.ts`'s empty `streetAddress` and confirm/connect a Google Business Profile — both are currently zero local-pack signal strength regardless of any technical SEO quality elsewhere. *Requires business-owner input; not a code fix Phase 1 can resolve.*
2. **(Pricing/content accuracy)** Reconcile the Section 5 "12M toman Tehran→Karaj" historical figure against the current per-km pricing engine before any Phase 2/4 content references either number. *Requires business-owner confirmation per Section 5's own rule.*
3. **(Conversion/trust)** No visible social proof exists yet (§7). Collecting and displaying a small number of real, specific customer reviews (with schema added only once real review data exists, per the repo's own stated policy) would likely move the needle on quote-to-booking conversion more than further technical tuning, given the technical audit already shows 0 errors.
4. **(Verification, not a fix)** Restore GSC/analytics access and re-run a live crawl to confirm the items in §3 marked [LIMITATION] (redirect chains, mobile usability, Core Web Vitals field data, actual live HTTP status codes, live sitemap URL count vs. the historical 74). The static audit found 0 technical errors, but that is necessarily a partial picture until live checks confirm the deployed site matches the source.
5. **(Coverage depth)** Priority-2/3 areas (Karaj, Pardis/Bumehen, Eslamshahr/Shahriar, Imam airport) currently have one coverage page each, vs. neighborhood-level depth for Tehran's four quadrants (§4). Worth a deliberate Phase 2 decision (expand depth vs. leave as-is), not a defect.

No issue above requires or implies a website change in this phase — all are handed to Phase 2 onward per their approval rules.

---

## 10. Acceptance criteria check (Section 8)

| Criterion | Status |
|---|---|
| Every page type and technical item listed in Section 8 has a documented finding, including "no issue found" | **Met.** Every item in §3's table has an explicit finding — either a verified result or an explicit [LIMITATION] with its exact cause. |
| No production change has been made | **Met.** Only read operations were performed against the repository and (attempted) against the live site/connectors; no file under version control was modified; no CMS/admin action was taken. |
| Every finding cites its evidence source | **Met.** Each finding above cites a file path (and where useful, a line/section) or names the tool call and its literal error/output. |

**Phase 1 status: COMPLETE, with explicitly documented access limitations** (live site network access and Search Console/Bing Webmaster data were both unavailable this session — see §1). This is not a silent gap: Section 8's own Risk note anticipates exactly this ("incomplete tool access... must be flagged, not worked around with assumptions"), and every affected item is named individually in §3 rather than assumed.

---

## 11. Handover for the next agent / session

**Before starting Phase 2:**
1. Re-run a live crawl of `sirvankhodrobar.ir` once network access to that domain is available from the execution environment (this session could reach the general internet but not this specific domain — check egress/firewall rules first, this may not be a site-side problem at all).
2. Reactivate or renew the Searchata connector plan (https://searchata.com/upgrade) and pull a current GSC snapshot to replace the Section 4 historical baseline; specifically confirm (a) current sitemap-discovered URL count vs. the historical 74 vs. this session's source-declared 103, and (b) current query/landing-page performance vs. the Section 4 list.
3. Get business-owner confirmation on the Section 5 pricing reconciliation (§7/§8) before Phase 2 or Phase 4 references either historical price.
4. Get business-owner input on the missing `streetAddress` (§5) and current Google Business Profile status/access.
5. Optional, lower priority: read blog article bodies for a content-depth/quality pass (not done this session, §4); confirm current live-admin pricing values against `pricing/defaults.ts` once the admin panel or its KV store is reachable.

**What does NOT need to be redone:** the static technical audit (§3) is solid and reproducible — re-run `node scripts/seo-audit.mjs` after any future content/code change as a fast regression check, but there is no need to re-read the source files already covered here (routing map, robots.ts, sitemap.ts, schema.ts, config/site.ts, lib/track.ts, lib/analytics-action.ts) unless they change.
