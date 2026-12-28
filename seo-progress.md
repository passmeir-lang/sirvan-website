# SEO Progress — Sirvan (سیروان)

> Tracks phase status for the master plan in `seo-audit.md`.

| Phase | Name | Status | Detail doc | Last updated |
|---|---|---|---|---|
| 1 | Discovery and Audit | **COMPLETE** (with documented access limitations — live site network access and Search Console/Bing data were unavailable this session) | `seo-work/phase-01-audit.md` | 2026-12-27 |
| 2 | SEO Strategy & Keyword-to-Page Architecture | **COMPLETE** (paper strategy only — no live changes; 4 new open questions raised, see below) | `seo-work/phase-02-keyword-page-map.md`, `seo-work/phase-02-strategy.md` | 2026-12-27 |
| 3 | Technical SEO Implementation | **COMPLETE** (1 low-priority tooling enhancement explicitly deferred, not blocking — see Phase 3 summary below) | `seo-work/phase-03-technical-audit.md`, `seo-work/phase-03-implementation-log.md` | 2026-12-28 |
| 4 | Content Architecture & On-Page Implementation | NOT_STARTED | — | — |
| 5 | Local SEO & Google Business Profile Optimization | NOT_STARTED | — | — |
| 6 | Conversion Rate Optimization | NOT_STARTED | — | — |
| 7 | Validation / QA | NOT_STARTED | — | — |
| 8 | Measurement / Reporting | NOT_STARTED | — | — |
| 9 | Ongoing Operations / Handover | NOT_STARTED | — | — |

## Phase 2 summary

- Built a complete inventory of all 107 currently-indexable routes directly from `content/*.ts` source files and `app/**/page.tsx` route definitions [VERIFIED by direct read] — see `seo-work/phase-02-keyword-page-map.md` for the full per-URL table (page type, primary/secondary keywords, intent, location, conversion goal, priority, cannibalization risk, recommended action, evidence).
- **Count discrepancy flagged, not hidden:** the Phase 1 static-audit script (`scripts/seo-audit.mjs`) last reported 103 routes (17 static + 88 data-driven); direct content inspection this session found 107. Several content files have very recent `publishDate`/`dateModified` values (up to 2026-12-23), suggesting content was added after the Phase 1 audit snapshot. Re-running the audit script is recommended before Phase 3.
- Mapped every priority keyword cluster (Tehran flatbed, Karaj & surrounding, intercity routes, informational) to exactly one preferred target URL — `seo-work/phase-02-strategy.md` §2.
- Identified and proposed paper-only resolutions for 4 cannibalization clusters, the most significant being `/coverage/karaj/` vs. `/routes/tehran-karaj/`, which both compete for the Karaj commercial query and are both plausible homes for the owner-confirmed 12M-toman Tehran→Karaj base price — `seo-work/phase-02-strategy.md` §3.
- No URL was created, merged, redirected, deleted, or modified. No price was published or changed — the two owner-confirmed base prices (4.5M toman Tehran flatbed; 12M toman Tehran→Karaj, both base prices only, never contradictory/interchangeable) were used strictly as given context, not republished as current/final, and not treated as resolving *which page* should host them (see new open question #6 below).
- No fabricated or foreign-market (Semrush, etc.) Iranian search-volume data was used anywhere in this phase.

## Phase 3 summary (session of 2026-12-28, branch `seo/phase3-technical-fixes`)

- Full writeup: `seo-work/phase-03-technical-audit.md` (12 findings, evidence/severity/fix/risk/approval-need per item). Change log: `seo-work/phase-03-implementation-log.md`.
- **103-vs-107 route-count discrepancy (Phase 2 handover item #1): root-caused and fixed, not reconciled retroactively.** `scripts/seo-audit.mjs`'s `slugsOf()` regex only matched unquoted TS object keys (`slug: "x"`); `content/articles/tehran-guides.ts` uses quoted JSON-style keys (`"slug": "x"`) and was silently skipped, undercounting by exactly its 4 posts (103 + 4 = 107, matching Phase 2's manual count). The real deployed site was never missing these pages — `content/blog.ts` and `app/blog/[slug]/page.tsx` always included them; only the audit tool's inventory was blind to them. Fixed in commit `51027f1` (also widened the same regex in the `servicesSrc` loop and `seedSlugs`, and added a `slug-regex-miss` regression-guard ERROR so a future key-style change fails loudly instead of silently undercounting again). Verified: `node scripts/seo-audit.mjs` now reports 107 routes (17 static + 92 data-driven), 0 ERROR / 0 WARN. **This note adds context; it does not edit or delete the 103/107 figures recorded above in the Phase 1/Phase 2 rows or summary — both historical figures stand as originally written.**
- Verified clean, no fix needed (source-code evidence only; live crawl/GSC/CWV field data still unavailable — see Open Items below, unchanged): canonical tags and trailing-slash consistency, meta-robots defaults and the `/privacy/` noindex exception, sitemap generation and its admin/noindex exclusions, structured data (`lib/schema.ts`, no fake reviews/ratings), all 4 admin-path layers of noindex/no-store/redirect protection, image lazy-loading/`<picture>`/CLS-safe sizing, font-preload strategy, the one `dynamic()`-deferred `maplibre-gl` usage (and confirmed `IranMap` on `/coverage/` is a dependency-free inline SVG, not a second undeferred map-library load), and static-export `generateStaticParams()` route generation (no pagination/ISR risk class applies).
- **Identified but deliberately deferred, not forgotten:** the duplicate-title/description check in `scripts/seo-audit.mjs` only scans literal strings in `app/**/page.tsx` and has never covered the 92 data-driven routes' real `generateMetadata()` output (audit doc §3) — needs a follow-up check reading `content/*.ts` arrays directly.
- **Redirects** (`public/_redirects`, Cloudflare Pages): verified clean — 2 active 301s, both for retired/merged URLs (`/services/khodrobar/` → `/khodrobar/`; `/services/haml-motorsiklet/` → `/services/`, preserving equity from a removed page's 139 historical impressions per its own comment), both targets resolve to real indexable pages, no redirect chains/loops. A `www`→apex rule exists but is commented out; left as-is (informational — depends on live DNS, which is [LIMITATION] this session).
- **Internal-link integrity / orphan pages:** confirmed covered — `scripts/seo-audit.mjs`'s existing `link-broken` and `orphan` checks already ran against the corrected 107-route set as part of the §2 fix verification (`0 ERROR, 0 WARN`), so no separate re-run or fix was needed here.
- **Deliberately deferred (not blocking Phase 3 completion):** the duplicate-title/description check still only scans literal strings in `app/**/page.tsx` and does not yet cover the 92 data-driven routes' real `generateMetadata()` output (audit doc §3) — a scoped, read-only tooling enhancement left for a future maintenance session.
- No URL, canonical, redirect, title, price, or business-claim was changed to implement any Phase 2 strategic recommendation (Karaj cannibalization, dealer-delivery differentiation, etc.) — those remain pending owner answers to open questions #4–#7, untouched this session, per the explicit "strategic recommendation, not implementation approval" instruction.
- All work on branch `seo/phase3-technical-fixes`; `main` untouched; nothing deployed to production.

## Open items blocking full verification of Phase 1 (see `seo-work/phase-01-audit.md` §1 and §11)

- [ ] Restore/verify outbound network access to `sirvankhodrobar.ir` from the execution environment (general internet egress worked; this specific domain's TLS handshake was reset).
- [ ] Reactivate the Searchata connector plan (https://searchata.com/upgrade) to pull current Google Search Console data and replace the `seo-audit.md` Section 4 historical baseline. Phase 2 was completed without this — all GSC figures used were explicitly HISTORICAL, never treated as current performance, per the Phase 2 brief's Task H.
- [x] ~~Business owner: confirm current pricing~~ — **Addressed by the Phase 2 brief**: both the 4.5M-toman Tehran flatbed base price and the 12M-toman Tehran→Karaj base price are now owner-confirmed as valid, separate base prices (not contradictory/interchangeable, not guaranteed final, not to be published/modified without further confirmation). Note: this confirms the *prices*, not *which single page* should host each — see new open question #6.
- [ ] Business owner: provide the office street address (`config/site.ts` `streetAddress` is currently empty) and current Google Business Profile access/status.

## Open Questions Requiring Business-Owner Confirmation (feeds `seo-audit.md` Section 19)

1. ~~Is the historical "12 million toman" Tehran→Karaj base price still accurate~~ — **Resolved by Phase 2 brief**: yes, owner-confirmed as a current base price, separate from the Tehran flatbed base price and from the per-km pricing engine question (how the engine reconciles with a flat historical figure was never technically re-verified — noted, not re-opened, since the owner has now simply confirmed both figures as valid inputs regardless of the engine's internal math).
2. What is the exact office street address, for the contact page and the `LocalBusiness` schema?
3. Does a Google Business Profile exist for this business today, and who has access to it?
4. **[NEW, Phase 2]** Should `/coverage/karaj/` be treated as the primary page for Karaj commercial intent and for the Tehran→Karaj pricing context, with `/routes/tehran-karaj/` narrowed to a distinct long-distance/relocation angle? (Proposed in `seo-work/phase-02-strategy.md` §3.2; not yet confirmed by the owner.)
5. **[NEW, Phase 2]** The Phase 2 brief's priority list folds Pardis/Bumehen, Eslamshahr/Shahriar, and the airport into "Karaj and surrounding areas" (P2); `seo-audit.md` Section 3 instead gives Pardis/Bumehen their own separate Priority 3. Which tiering should govern? (`seo-work/phase-02-strategy.md` §5, item 7.)
6. **[NEW, Phase 2]** Does the proposed differentiation between `/khodrobar/tahvil-khodro-sefr-nemayandegi/`, `/expert/dealer-delivery/`, and `/expert/dealer-to-home/` (no inspection / in-city inspection / intercity inspection) match how these services are actually delivered operationally? (`seo-work/phase-02-strategy.md` §3.3.)
7. **[NEW, Phase 2]** Does south Tehran (`jonub-tehran`) genuinely have narrower operational coverage than the other three Tehran quadrants (it has 1 neighborhood sub-page vs. 3–5 for the others), or is `content/neighborhoods/jonub.ts` simply incomplete? (`seo-work/phase-02-strategy.md` §4.)

## Next agent should start at

Phase 3 is **COMPLETE**. Phase 4 is **not** started automatically, per explicit instruction, and should not begin on the Karaj pages, the dealer-delivery cluster, or the south-Tehran coverage pages until the business owner answers open questions #4–#7 above — those are strategic/content decisions, not technical ones, and nothing in Phase 3 resolved them. Optional, non-blocking housekeeping before or during Phase 4: implement the deferred duplicate-title/description check for the 92 data-driven routes (`seo-work/phase-03-technical-audit.md` §3) as a low-priority tooling enhancement. Continue working on an isolated branch (a fresh branch off `seo/phase3-technical-fixes` or `main` as appropriate) for any Phase 4 work; never deploy to production; never change pricing, service availability, or business claims without explicit confirmation.
