# Phase 3 — Technical SEO Audit (sirvankhodrobar.ir)

**Spec:** `seo-audit.md`, Section 10 ("PHASE 3 — TECHNICAL SEO IMPLEMENTATION")
**Run date:** 2026-12-28
**Branch:** `seo/phase3-technical-fixes` (created from `main` @ `3157cdd`; `main` is untouched)
**Preconditions checked:** Phase 1 (`seo-work/phase-01-audit.md`) and Phase 2 (`seo-work/phase-02-strategy.md`, `seo-work/phase-02-keyword-page-map.md`) are COMPLETE per `seo-progress.md`. Phase 2's four new open owner-confirmation questions (Karaj cannibalization, Pardis/Bumehen tiering, dealer-delivery cluster, south-Tehran coverage) are **not** addressed here — Phase 3 is scoped to technical SEO only, and those are strategic/content decisions explicitly reserved for the owner and Phase 4.

## 0. Evidence classification key
(same convention as Phase 1)
- **[VERIFIED]** — confirmed directly this session (source read, script run, reproducible evidence).
- **[HISTORICAL]** — carried from Phase 1 §4, not re-checked.
- **[LIMITATION]** — access/tooling unavailable this session; documented, not resolved.
- **[FIXED]** — a defect found this session with a verified, committed fix on the branch above.

## 1. Required inputs/access — status (unchanged from Phase 1)

Live website crawl, current GSC/Bing data, and rendered-DOM/CWV field data remain **[LIMITATION]** this session — the same network/connector restrictions documented in `seo-work/phase-01-audit.md` §1 were not re-tested and must be assumed still in effect. Everything below is **source-code evidence**, not live verification, and every finding says so explicitly. Nothing here claims a live technical condition is verified unless a live check actually ran (none did).

Read/write access to the repository was available and used.

---

## 2. Finding: route-count discrepancy (103 vs. 107) — ROOT CAUSE FOUND, FIXED

**Evidence:** Re-running `node scripts/seo-audit.mjs` at the start of this session reproduced Phase 1's exact figure: 103 routes (17 static + 88 data-driven), 0 ERROR / 0 WARN — identical to the Phase 1 run, confirming the script's logic and the content files were both unchanged since Phase 1 (consistent with `git status`/`git log`, which also showed no content commits between Phase 1 and this session). This ruled out "new content added after Phase 1" as the cause, despite Phase 2's note flagging recent `publishDate`/`dateModified` values. Direct inspection of `scripts/seo-audit.mjs`'s slug-extraction regex (`slugsOf()`, used for article/segment/city/route/expert-landing slugs) showed it requires an **unquoted** object key — `slug: "value"` — before matching. `content/articles/tehran-guides.ts` is the one content file in the repo written in **JSON-style quoted keys** (`"slug": "value"`, `"title": "value"`, …) instead of the TypeScript-object style every sibling file in `content/articles/` uses. The regex therefore silently extracted **zero** slugs from that file, even though it exports 4 real `BlogPost` entries (`tehranGuides`, confirmed by file content: `estelam-ghimat-khodrobar-tehran`, `ersal-location-khodrobar-bozorgrah-tehran`, and two more referenced in both files' `relatedPosts` fields and in `seo-progress.md`'s own Phase 2 handover note — `haml-khodro-be-tamirgah-tehran`, `haml-khodro-kam-ertefa-tehran`). 103 + 4 = 107, exactly matching Phase 2's manually-read count. This was reproduced with an inline Node script replicating the audit's own regex logic before any fix was applied, isolating the miss to this one file.

**Affected files:** `scripts/seo-audit.mjs` (the tool); `content/articles/tehran-guides.ts` (the file it missed). No page URL is affected — see Impact below.

**Severity:** Medium. The real, deployed site is not broken: `app/blog/[slug]/page.tsx`'s `generateStaticParams()` and `generateMetadata()` both read the real `posts` array from `content/blog.ts` (`posts = [...articles, ...seedPosts]`, where `articles` already correctly spreads in `tehranGuides` — confirmed by direct read of `content/blog.ts` and `content/articles/index.ts`), not the audit script's regex. So these 4 pages build, render, and get `pageMetadata()`-driven canonical/OG/robots tags exactly like every other blog post [VERIFIED by source]. The real defect is in the **audit tool's blind spot**, not the site: because these 4 routes were silently absent from the script's `indexable` set, its "0 orphans" and "0 broken internal links" results never actually covered them — a false sense of assurance, not a false positive. No live-site breakage is implied or claimed.

**Recommended fix:** Make `slugsOf()` (and the two other regexes built on the same assumption: the `serviceRoutes` loop and `seedSlugs` in `content/blog.ts`) accept both key styles, and add a guard that turns a future miss into a visible ERROR instead of a silent omission.

**Risk:** Low. Dev-tooling-only change; touches no URL, price, or business copy.

**Validation method:** `node scripts/seo-audit.mjs` before/after; diff of its reported route count and ERROR/WARN count.

**Approval required:** No (tooling fix only, no URL/content/price change) — implemented this session, see `phase-03-implementation-log.md`.

**Status: [FIXED]** on branch `seo/phase3-technical-fixes`, commit `51027f1`. Script now reports **107 routes (17 static + 92 data-driven), 0 ERROR, 0 WARN**. Per the "do not silently overwrite or reconcile historical counts" instruction: this document records *both* historical figures (Phase 1's 103, Phase 2's 107) and explains why they differed — it does not retroactively edit Phase 1's or Phase 2's own documents.

---

## 3. Finding: audit script cannot check title/description duplication on ANY dynamic content page — pre-existing limitation, not caused by this session

**Evidence:** `scripts/seo-audit.mjs`'s duplicate-title/description check (`titles`/`descs` maps) only scans literal `title:`/`description:` string values inside `app/**/page.tsx` files. For the 6 dynamic route types (`/blog/[slug]/`, `/khodrobar/[segment]/`, `/coverage/[slug]/`, `/routes/[slug]/`, `/expert/[slug]/`, `/services/[slug]/`), the real title/description text lives in `content/*.ts` data and is only materialized at build time through each page's `generateMetadata()` — the static scanner never sees it. This means duplicate-title/description detection has effectively **never** covered 92 of the site's 107 routes (the data-driven ones), independent of the regex bug in §2.

**Affected files:** `scripts/seo-audit.mjs` (scope gap); all `content/*.ts` data files (92 routes).

**Severity:** Medium (detection-coverage gap; no evidence of an actual duplicate was found or is claimed — this is a blind spot, not a confirmed defect).

**Recommended fix (not implemented this session — scope/time):** A follow-up check that imports (or regex-scans) each content array (`services`, `segments`, `cities`+`neighborhoods`, `routes`, `expertLandings`, `posts`) directly and runs the same duplicate-title/duplicate-description hash check against their `title`/`metaTitle`/`description`/`metaDescription` fields, the same way `titles`/`descs` already work for static pages.

**Risk:** Low to add (read-only check); zero risk to the live site.

**Validation method:** Run the new check; manually spot-check any flagged pair against the live rendered `<title>`/`<meta name="description">` once live access is restored.

**Approval required:** No (an additional read-only audit check). **Deferred to next session** — see handover in `seo-progress.md`.

---

## 4. Indexability, canonical tags, meta robots — [VERIFIED, no issue found]

**Evidence:** `scripts/seo-audit.mjs` (now fixed, §2) reports 0 `canonical-missing`, 0 `canonical-absolute`, 0 `noindex-conflict` across all 107 routes, re-run after the fix. Direct source read confirms: `lib/seo.ts`'s `pageMetadata()` and `canonicalPath()` are the single source of canonical/meta construction for every page that isn't the root layout; `canonicalPath()` enforces a leading and trailing slash on every path, matching `next.config.mjs`'s `trailingSlash: true` — the exact class of bug (`canonical` missing a trailing slash → duplicate-URL signal to Google) that `lib/seo.ts`'s own header comment says it was built to prevent. `app/layout.tsx` sets the global default `robots: { index: true, follow: true }`; the only override is `/privacy/` (`index: false`, intentional — a legal page with no search value, which is also why it is deliberately excluded from `app/sitemap.ts`).

**Affected files:** `lib/seo.ts`, `app/layout.tsx`, `app/privacy/page.tsx`, all `app/**/page.tsx`.

**Severity:** None (verified correct). **Risk:** N/A. **Validation method already applied:** static source scan + manual read of the shared helper. **Live cross-check still [LIMITATION]** — a `curl -sI` against the deployed canonical headers was not possible this session (same restriction as Phase 1 §1); treat as source-verified, not live-verified.

---

## 5. Sitemap — [VERIFIED, no issue found]

**Evidence:** `app/sitemap.ts` builds its rows directly from the same content arrays used to render the pages (not from static-analysis), deduplicates by `canonicalPath()`, and explicitly excludes `/privacy/` (noindex — would be a contradictory signal in the sitemap) with that reasoning documented in the file's own comment. All four admin path prefixes (`/admin/`, `/api/admin/`, `/pricing-admin/`, `/dashboard/pricing/`) are absent, confirmed both by direct read and by the audit script's `sitemap-admin` check (0 hits). `scripts/seo-audit.mjs`'s `sitemap-missing` check (0 hits after the fix) confirms every static route is present.

**Severity:** None. **Live cross-check still [LIMITATION]**: the actual deployed `sitemap.xml` URL count was not fetched this session; Phase 1 historical note said "74 URLs" from an older build — re-verifying the live count once network access is restored is a carry-forward item, not a new Phase 3 task (see `seo-progress.md`).

---

## 6. Structured data (JSON-LD) — [VERIFIED, no issue found]

**Evidence:** `lib/schema.ts` emits a single, `@id`-linked graph (`Organization`, `WebSite`, `AutomotiveBusiness`/`LocalBusiness`) once in `app/layout.tsx`, plus per-page `Service`, `Article`, `BreadcrumbList`, `ItemList`, `WebPage`/`ContactPage`/`AboutPage` schemas built from the same `site`/content data rendered on the page (no schema describes content the user can't see — the file's own header comments state this as a hard rule). `content/testimonials.ts` is deliberately empty and no `AggregateRating`/`Review` schema is emitted anywhere, consistent with Principle F (no fake reviews) and with `docs/SEO-GSC-CHECKLIST.md`'s explicit instruction never to expect one. `/faq/` emits its own `FAQPage`+`BreadcrumbList` via `FaqAccordion` (not from `app/faq/page.tsx` directly) — a documented, intentional exception in the audit script, not a gap.

**Severity:** None. **Live cross-check (Rich Results Test, actual rendered `<script type="application/ld+json">`) still [LIMITATION]**.

---

## 7. Admin / private page protection from indexing — [VERIFIED, no issue found]

**Evidence:** Confirmed, independently, all 5 documented defense-in-depth layers exist in source for all four admin prefixes (`/admin/`, `/api/admin/`, `/pricing-admin/`, `/dashboard/pricing/`):
1. `app/robots.ts` — `disallow` on all four.
2. `public/_headers` — `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` + `no-store` cache headers on all four, plus a separate matching block in `functions/_middleware.ts`'s `withPrivateHeaders()`.
3. `functions/_middleware.ts` — unauthenticated requests to an admin page are 302-redirected to `/` with the same noindex/no-store headers attached to the redirect response itself (so even the redirect response isn't cached or indexed).
4–5. Cloudflare Access + JWT validation (`server/access.ts`) — out of this session's read-only repo scope to verify live, but the call-site (`verifyAccess()`) exists and gates the redirect in layer 3.

**Severity:** None. **Live cross-check (`curl -sI` against `/admin/pricing/` for the actual `X-Robots-Tag` header, per `docs/SEO-GSC-CHECKLIST.md` §0) still [LIMITATION]**.

---

## 8. Images, lazy loading, CLS — [VERIFIED, good practice found]

**Evidence:** `scripts/optimize-images.mjs` generates AVIF/WebP/JPEG at four clamped widths (never upscaled past the source's native width) at build time, because `next.config.mjs` sets `images.unoptimized: true` (required for static export on Cloudflare Pages). `components/media/SirvanImage.tsx` (the project's one base image primitive, used by `PhotoFigure` and gallery components) renders a `<picture>` with AVIF/WebP sources and a JPEG `<img>` fallback, sets explicit `width`/`height` (prevents layout shift), and sets `loading`, `decoding`, and `fetchPriority` from a single `priority` prop — `eager`/`sync`/`high` only for the one LCP-candidate image per page (e.g. `components/sections/Hero.tsx` passes `priority`), `lazy`/`async`/`auto` everywhere else. This is a textbook-correct CWV pattern. `public/_headers` gives `/images/*` and `/fonts/*` a 1-year immutable cache.

**Severity:** None. **Live cross-check (actual Lighthouse/PSI/CrUX scores) still [LIMITATION]**, per Phase 1 §1 and `docs/SEO-GSC-CHECKLIST.md` §5. The only engineering risk already flagged by the codebase itself (`app/layout.tsx` comment, repeated in `docs/SEO-GSC-CHECKLIST.md` §5): the homepage's current LCP element is a **text headline**, not an image — if a hero image is ever added above it, this advantage disappears. No action needed now; flagging so it isn't reintroduced unknowingly in Phase 4/6 content or CRO work.

---

## 9. Font loading — [VERIFIED, intentional strategy, no issue found]

**Evidence:** `app/layout.tsx` calls React's `preload()` for `Estedad[wght].woff2` only (the heading font, which the code comment states colors the homepage's LCP element) and deliberately does **not** preload `Vazirmatn` (the body font), to avoid spending mobile bandwidth on two font files during first paint. This matches `docs/SEO-GSC-CHECKLIST.md` §5's own note and Principle E (mobile-first, since mobile generated ~80% of historical organic clicks per Phase 1 §4 [HISTORICAL]).

**Severity:** None.

---

## 10. JavaScript delivery / heavy client dependencies — [VERIFIED, one false-alarm ruled out]

**Evidence:** 36 files use `"use client"`. The one dependency heavy enough to matter for CWV, `maplibre-gl`, is used in exactly one client component, `components/map/RouteMap.tsx`, and it is already deferred correctly: `components/estimator/Estimator.tsx` loads it via `dynamic(() => import("@/components/map/RouteMap"), {...})`, keeping it out of the initial bundle for every page except when the user actually reaches the map step of `/estimate/`. A second map-like component, `components/map/IranMap.tsx` (used statically, i.e. not lazily, on `/coverage/`), was specifically checked because it looked like it might be a second maplibre-gl consumer loaded without deferral — direct read confirms it is **not**: it is a hand-rolled, dependency-free inline SVG (a simplified Iran outline with projected city points), so there is no heavy map library shipped on `/coverage/` at all. This is a verified non-issue, recorded so a future session doesn't re-raise it without re-checking.

**Severity:** None. **Live bundle-size measurement still [LIMITATION]** (would need an actual `next build` output or live network panel, per Phase 1 §1).

---

## 11. Pagination / data-driven route generation — [VERIFIED, no issue found]

**Evidence:** All 6 dynamic route segments (`app/{blog,routes,khodrobar,coverage,expert,services}/[slug]/page.tsx`) use `generateStaticParams()` fed directly from the same real content arrays rendered on the page (confirmed directly for `/blog/[slug]/`: `generateStaticParams() { return posts.map((p) => ({ slug: p.slug })) }`, reading the real merged `posts` export, not a regex-derived list). Because `output: "export"` (full static export, no ISR/pagination at request time), there is no stale-pagination or infinite-route-generation risk class to check — every data-driven page is a fixed, build-time-enumerated route. This also confirms §2's fix was necessary only for the **audit tool's** inventory, not for the real build, which was never missing these pages.

**Severity:** None.

---

## 12. Informational / out-of-scope observation (no action taken)

`git status` shows two untracked image files (`1000054500.jpg`, `1000054501.jpg`) and `docs/article-image-prompts.md` sitting at the repo root, outside `assets/images/` (the only directory `scripts/optimize-images.mjs` reads from). If these are meant to become site images, they will **not** be picked up by the AVIF/WebP build pipeline in their current location. This is flagged for the owner/next session to clarify intent — **not** acted on, since their purpose is unknown and Phase 3 is scoped to technical SEO, not asset triage.

---

## 13. Redirects (Cloudflare Pages `_redirects`) — [VERIFIED, no issue found]

**Evidence:** `public/_redirects` (the source file; `out/_redirects` is its build-copy output) defines exactly two active 301 rules, both for retired/merged URLs, with the business reason recorded in a comment above each: `/services/khodrobar/` and `/services/khodrobar` → `/khodrobar/` (301) — the service page was migrated to a dedicated pillar page; `/services/haml-motorsiklet/` and its no-trailing-slash variant → `/services/` (301) — the motorcycle-transport service page was removed (commit `5f27a63`) and, because the comment notes it carried 139 historical impressions, was redirected to the services index rather than left to 404, preserving link equity instead of discarding it. Both target URLs resolve to real, indexable pages (`/khodrobar/` and `/services/` are both in the 107-route inventory). No redirect loop or redirect chain (a redirect whose target is itself redirected) was found — both targets are final destinations. A third rule, `www` → apex, is present but **commented out** (not yet active); this is informational only, since whether `www` needs a redirect at all depends on DNS/Cloudflare domain configuration outside this repository, which is [LIMITATION] (no live access this session) — flagging so a future session checks whether `www.sirvankhodrobar.ir` resolves at all before deciding if this rule needs activating.

**Affected files:** `public/_redirects`.

**Severity:** None (verified correct); the commented-out `www` rule is a non-blocking informational note, not a defect.

**Risk:** N/A — no change made.

**Validation method:** Source read; cross-checked both redirect targets against the (now-corrected) 107-route indexable set.

**Approval required:** No action taken, so N/A. If a future session activates the `www` rule, that is a technical/infrastructure change, not a URL-structure change to the site's own pages, but should still be confirmed against live DNS first.

## 14. Internal link integrity / orphan pages — [VERIFIED against the corrected 107-route set]

**Evidence:** `scripts/seo-audit.mjs` contains two checks relevant here, both of which already ran against the corrected, post-fix 107-route inventory during this session's verification in §2 (the same `node scripts/seo-audit.mjs` run that reported `0 ERROR, 0 WARN` after commit `51027f1`): a `link-broken` check (flags any internal `href`/pattern-based link — both literal paths and dynamic route patterns — that does not resolve to a route in the indexable set or an admin path) and an `orphan` check (flags any indexable route, other than `/`, that no internal link anywhere in the source points to). Both reported zero findings against the corrected 107-route set, meaning the route-count fix in §2 did not surface any newly-orphaned or newly-broken-linking page, and no pre-existing orphan/broken-link issue exists as of this session. This directly satisfies the Phase 3 task-list item to "inspect internal links" and confirms the fix in §2 required no follow-up internal-linking work.

**Affected files:** `scripts/seo-audit.mjs` (checker, unmodified in this regard), all 107 routes (checked).

**Severity:** None.

**Risk:** N/A — no change made; this section documents verification only.

**Validation method:** Already-executed `node scripts/seo-audit.mjs` run (§2); no separate run was needed since the checks are part of the same script pass.

**Approval required:** No.

## 15. Carried-forward blocked items (unchanged from Phase 1 — not re-attempted this session)

- Live HTTP/crawl access to `sirvankhodrobar.ir` (canonical headers, redirect chains, actual `curl` checks from `docs/SEO-GSC-CHECKLIST.md` §0).
- Current Google Search Console / Bing Webmaster data (Searchata plan still needs reactivation per `seo-progress.md`).
- Real Core Web Vitals field/lab data (PageSpeed Insights / CrUX).
- Mobile-device-emulation usability testing.
- Live sitemap.xml URL count and Search Console sitemap status.

None of these were silently assumed verified; each is explicitly re-flagged as [LIMITATION] above and in `seo-progress.md`.

## 16. Explicitly NOT done this session (per Phase 3 scope and approval rules)

- No URL, redirect, canonical value, or page-merge change (Section 17 / Phase 3 approval requirement).
- No price, service-availability, or business-claim change.
- `/coverage/karaj/` vs. `/routes/tehran-karaj/`, the dealer-delivery 3-way split, and the other Phase 2 open questions are untouched — those are strategic/content decisions, not technical defects, and remain pending owner input (open questions #4–#7 in `seo-progress.md`).
- Nothing was deployed to production; no branch was merged to `main`.
