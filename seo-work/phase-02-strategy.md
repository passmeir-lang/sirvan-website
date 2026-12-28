# Phase 2 — SEO Strategy & Keyword-to-Page Architecture (sirvankhodrobar.ir)

Status: DRAFT proposal only. No URL created, merged, redirected, deleted, or modified. No price published or changed. Companion document: `seo-work/phase-02-keyword-page-map.md` (full per-URL table, 107 routes).

## 1. Executive summary

The existing 107-route site already has a largely sound hub/spoke architecture: homepage → service hub (/khodrobar/) → 10 car-type segments; /coverage/ → 8 area hubs → 12 neighborhoods; /routes/ → 11 destination pages; /expert/ → 9 scenario landings; /blog/ → 34 informational posts. Business priority (Tehran flatbed first, Karaj second, intercity third, informational fourth) maps cleanly onto this structure, with one significant exception: the Karaj cluster is split across two pages (/coverage/karaj/ and /routes/tehran-karaj/) that both target essentially the same commercial query, and this is exactly where the owner-confirmed Tehran→Karaj base price (12M toman) would need to live. That split is the single highest-priority item for Phase 2 to resolve on paper, and it is resolved below as a proposal, not an implementation.

A second recurring pattern is a 3-to-4-way split between a `/khodrobar/[segment]/` commercial page, an `/expert/[slug]/` commercial page, and one or more informational blog posts, all covering "zero-km car from dealer" / "showroom or auction pickup" intent. These are flagged per-cluster below rather than resolved by guessing, since resolving them changes which page should rank for a commercial query — exactly the kind of decision Section 9 of seo-audit.md reserves for this phase "on paper," with live resolution deferred to Phase 4.

## 2. Priority keyword clusters → preferred target URL

Per Task D (one preferred URL per major cluster) and the Phase 2 brief's priority order:

| # | Cluster (Persian) | Priority | Preferred URL | Confidence |
|---|---|---|---|---|
| 1 | خودروبر تهران (general) | P1 | / (homepage) | [VERIFIED — existing GSC landing page with most impressions] |
| 2 | کفی خودروبر تهران (flatbed-specific) | P1 | /khodrobar/ | [VERIFIED] |
| 3 | حمل خودرو همراه با کارشناس (expert-assisted) | P1 | /services/expert-flatbed/ (description) + /expert/[slug]/ (9 scenario variants) | [VERIFIED structure; HYPOTHESIS on exact division of labor between the two — see §3.1] |
| 4 | امداد خودرو / یدک کش / باتری به دست / تعمیر در محل / وینچ (roadside assistance family) | P1 | One dedicated service page each (5 pages, §2 of keyword-page-map) | [VERIFIED — already well-separated, low risk] |
| 5 | خودروبر کرج / حمل خودرو تهران به کرج | **P2** | **/coverage/karaj/** (proposed primary — see §3.2) | [HYPOTHESIS — proposal pending owner confirmation] |
| 6 | خودروبر اسلامشهر، شهریار، پردیس، بومهن، فرودگاه امام | P2 | Respective /coverage/ pages (4 pages) | [VERIFIED — no conflict] |
| 7 | حمل خودرو بینشهری (general intercity) | P3 | /services/haml-beynshahri/ | [VERIFIED] |
| 8 | حمل خودرو تهران به [مشهد/شمال/اصفهان/شیراز/تبریز/اهواز/رشت/کرمان/قم/کیش] | P3 | Each respective /routes/[slug]/ page (10 pages, excluding tehran-karaj) | [VERIFIED] |
| 9 | خودروهای خاص (لوکس، اسپرت، صفر، تصادفی، خاموش، برقی، کلاسیک، نمایشگاهی، سنگین) | P1 | Each respective /khodrobar/[segment]/ page (10 pages) | [VERIFIED, one sub-cluster flagged — §3.3] |
| 10 | محلههای تهران (۱۲ محله در ۴ منطقه) | P1 | Each respective /coverage/[neighborhood]/ page | [VERIFIED] |
| 11 | راهنما و آموزش حمل خودرو (informational) | P4 | Distributed across 34 blog posts, each linking to its `relatedService` commercial page | [VERIFIED structure; 3 near-duplicate pairs flagged — §3.4] |

Every cluster above has exactly one preferred primary URL, satisfying Task D and the first acceptance criterion. Sub-pages (segments, neighborhoods, routes, expert landings) are treated as distinct clusters in their own right, not as competitors to their hub page, because each targets a materially different query (a specific car type, neighborhood, destination city, or service scenario) — this is the intended architecture, not an unresolved conflict.

## 3. Cannibalization conflicts and proposed resolutions (Task E)

### 3.1 /services/expert-flatbed/ vs. /expert/[slug]/ (9 pages) — Medium risk
Both describe "transport + inspection." Proposed resolution (paper only): `/services/expert-flatbed/` stays the single canonical description of the expert-assisted service (what it is, what's included, pricing factors); each `/expert/[slug]/` page stays a scenario-specific landing (dealer, showroom, auction, zero-km, used, luxury, imported) that answers "how does this apply to my exact situation" and links back to `/services/expert-flatbed/` as the parent. No content change in this phase; documented so Phase 4 does not need to re-investigate.

### 3.2 /coverage/karaj/ vs. /routes/tehran-karaj/ — High risk, highest priority to resolve
Both pages target "خودروبر کرج" / "حمل خودرو تهران به کرج" and both are plausible homes for the owner-confirmed 12-million-toman Tehran→Karaj base price. Historical GSC data favors /coverage/karaj/ (43 impressions / 3 clicks / position 19.81 vs. no distinct historical data found for /routes/tehran-karaj/ in the Phase 1 landing-page list — [LIMITATION]).

**Proposed resolution (paper only, not implemented):** Designate `/coverage/karaj/` as the primary commercial target for the Karaj cluster and the natural home for the Tehran→Karaj base-price context, because the Phase 2 brief names "Karaj and surrounding areas" as its own Priority 2, separate from "intercity routes" (Priority 3) — Karaj is architecturally a *local-area coverage* destination, not a generic intercity route, even though it is reached by a specific route. `/routes/tehran-karaj/` would be narrowed to a distinct angle (e.g., one-way relocation / long-distance-style moves, matching the pattern of the other 10 route pages) and would internally link to `/coverage/karaj/` for general local-dispatch intent, rather than both pages competing for the same query. **This reclassifies `/routes/tehran-karaj/` from P3 to P2** for prioritization purposes, since it still serves the Karaj business goal even under a narrowed angle.

This is a proposal, not a resolved fact: the business owner has not been asked to confirm this specific page-role split, only the two base prices themselves. It is logged as an open question in §5.

### 3.3 /khodrobar/tahvil-khodro-sefr-nemayandegi/ vs. /expert/dealer-delivery/ vs. /expert/dealer-to-home/ — High risk
Three commercial pages target "zero-km car delivered from the dealership." Proposed resolution (paper only): the segment page covers plain flatbed transport of a newly-delivered car with no inspection service; `/expert/dealer-delivery/` adds in-city expert inspection before transport; `/expert/dealer-to-home/` adds expert inspection for an intercity dealer-to-buyer scenario (this is also the page already cross-linked from `/routes/tehran-mashhad/`, confirming intercity intent). Each should state its distinguishing feature (no inspection / in-city inspection / intercity inspection) prominently so they don't compete for the same exact query phrasing. No content change made.

### 3.4 Blog near-duplicates — Medium/High risk
- `cheklist-tahvil-khodro` (cluster "کفی خودروبر") vs. `checklist-tahvil-khodro-be-khodrobar` (cluster "حمل خودرو بینشهری") — both are pre-handover checklists. Proposed differentiation: the first = general local handover checklist (any transport), the second = intercity-specific handover checklist (documents, insurance, long-distance specifics). Needs a content read-through to confirm the current text actually holds this line; not verified this session [LIMITATION].
- The 6-post "همراه با کارشناس" cluster (`chera-ghabl-az-tahvil-karshenasi`, `mazaya-haml-khodro-hamrah-karshenas`, `khodro-ra-ghabl-az-haml-karshenasi-konim`, `tafavot-karshenasi-sefr-va-karkarde`, plus two more in the same topic family) all funnel toward `/services/expert-flatbed/` — low individual risk if each answers a genuinely distinct question, but worth a single read-through pass in a later phase to confirm no two posts answer the same question in near-identical words.
- `hazine-kafi-khodrobar` (informational, "how is flatbed pricing calculated") sits immediately adjacent to `/pricing/` — must never state a specific current price; must always defer the actual number to `/pricing/` or `/estimate/`.

## 4. Missing commercial pages and unnecessary overlap (Task F)

**Potential gaps (ESTIMATE/HYPOTHESIS — not verified against actual demand or owner confirmation):**
- No dedicated page exists purely for "Tehran-to-Karaj one-way relocation" distinct from both /coverage/karaj/ and /routes/tehran-karaj/ — but per §3.2 this is being resolved by repositioning the existing route page, not by adding a new one, consistent with the "no new city/area page just to cover a keyword" rule in `docs/SEO-GSC-CHECKLIST.md`.
- /routes/tehran-shomal/ is the thinnest route page (no `faqs`/`whyFlatbed` fields populated unlike its 10 siblings) — a content-depth gap, not a missing page. Flagged for Phase 4, not Phase 2 action.
- jonub-tehran has only 1 neighborhood page vs. 3–5 for the other three Tehran quadrants (§5a of the keyword-page-map) — could reflect genuinely thinner real operational coverage in south Tehran, or an incomplete content file. **Do not create new neighborhood pages to balance this** without owner confirmation that the coverage is real (Principle F: no artificial near-duplicate location pages).

**Unnecessary overlap:** none of the 107 routes appears to be a true duplicate that should be removed — every near-duplicate pair identified in §3 is a case for *clarifying differentiation on paper*, not deletion, consistent with the "No URL is deleted, redirected, or modified during this phase" constraint.

## 5. Open questions requiring business-owner confirmation (Task I/stop condition)

Cumulative with the 5 items already logged in `seo-progress.md` from Phase 1:

6. **Karaj page-role split (§3.2):** Does the owner agree that `/coverage/karaj/` should be the primary page for Karaj commercial intent and pricing context, with `/routes/tehran-karaj/` narrowed to a distinct long-distance/relocation angle? This was not asked in the Phase 2 brief (which confirmed the *prices* but not *which page* should host them) and is proposed here, not decided.
7. **Priority-list divergence:** The Phase 2 brief's 4-tier priority list (Tehran → Karaj & surrounding → intercity routes → informational) does not explicitly place Pardis/Bumehen the way Section 3 of `seo-audit.md` does (Section 3 gives Pardis/Bumehen their own Priority 3, separate from Karaj). This document followed the Phase 2 brief's wording and folded Pardis/Bumehen, Eslamshahr/Shahriar, and the airport into "Karaj and surrounding areas" (P2). If the owner intends Section 3's original tiering instead, re-prioritizing those 3 coverage pages to P3 is a one-line change to this document, not a structural one.
8. **Dealer-delivery/dealer-to-home/zero-km-segment split (§3.3):** Confirm the three pages' proposed differentiation (no inspection / in-city inspection / intercity inspection) matches how the business actually delivers these services operationally.
9. **jonub-tehran neighborhood coverage (§4):** Confirm whether south Tehran genuinely has narrower operational coverage than the other three quadrants, or whether `content/neighborhoods/jonub.ts` is simply an unfinished file.

Items 1–5 from Phase 1 (12M Karaj price validity — now addressed by the Phase 2 brief's owner-confirmed figures, though *which page* hosts it remains item 6 above; exact street address; GBP existence/access; live-network re-check; Searchata/GSC reactivation) remain open and are not duplicated here — see `seo-progress.md`.

## 6. Explicit evidence-fabrication guardrail (Task J)

No Iranian search-volume numbers were invented anywhere in this phase. All keyword "demand" judgments above are based on: (a) the site's own historical GSC query/impression/click data [HISTORICAL], (b) the business's own stated priority order [VERIFIED, owner-stated in Phase 2 brief], and (c) semantic/structural analysis of the site's own existing content [VERIFIED by direct source read]. No Semrush or other foreign-market keyword database was consulted or cited as Iranian demand evidence.

## 7. Acceptance criteria check

- Every existing indexable route accounted for: **Met** — 107 routes classified in the companion map; count discrepancy vs. the Phase 1 audit's 103 is documented, not hidden.
- Every major commercial keyword cluster has a preferred URL: **Met** — §2 table.
- No recommendation relies on fabricated search-volume data: **Met** — §6.
- No URL deleted, redirected, or modified during this phase: **Met** — all actions in this document are proposals; no file under `app/`, `content/`, or routing config was changed.
- All unresolved business assumptions documented: **Met** — §5, plus inline [HYPOTHESIS]/[LIMITATION] tags throughout the companion map.

## 8. Handover note

Next agent/session should: (1) get explicit owner input on open questions #6–#9 above before touching the Karaj pages or the dealer-delivery cluster in Phase 3/4; (2) re-run `node scripts/seo-audit.mjs` to refresh the 103-route baseline against the current 107-route reality before Phase 3 technical work begins; (3) do a direct content read-through of `/compare/`, the 2 unread `tehranGuides` posts (`haml-khodro-be-tamirgah-tehran`, `haml-khodro-kam-ertefa-tehran`), and the two near-duplicate checklist blog posts, to confirm the differentiation proposed in §3.4 actually holds in the live text — these were not read in full this session [LIMITATION]. **Phase 3 is not started automatically per instruction.**
