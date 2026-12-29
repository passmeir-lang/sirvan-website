# Phase 4 — Content Audit (sirvankhodrobar.ir)

**Spec:** `seo-audit.md` Section 11 ("PHASE 4 — CONTENT ARCHITECTURE AND ON-PAGE IMPLEMENTATION"), plus the business owner's separate "PHASE 4 EXECUTION PROMPT" (Decisions 4-7, Workstreams A-E, guardrails).
**Run date:** 2026-12-28
**Branch:** `seo/phase4-content-architecture` (off `seo/phase3-technical-fixes` @ `2ff124f`, on top of `main` @ `3157cdd`; `main` untouched)
**Scope this session:** Workstream A (Tehran commercial pages) only. Workstreams B (Karaj), C (dealer-delivery cluster), D (other local coverage incl. south Tehran, Pardis/Bumehen), E (intercity/informational) were not started — see `seo-work/phase-04-content-plan.md` for why and what's next.

## 0. Evidence classification key
(same convention as Phases 1-3)
- **[VERIFIED]** — confirmed directly this session (source read).
- **[HISTORICAL]** — carried from Phase 1 §4, not re-checked.
- **[IMPLEMENTED]** — a change made and committed this session.
- **[LIMITATION]** — access/tooling unavailable; documented, not resolved.

Per-page fields follow the brief's required audit schema: URL, page type, primary keyword/intent, secondary themes, existing title/meta/H1/heading structure, current content structure, existing internal links, Phase 1/2 findings, historical GSC performance [HISTORICAL], main weaknesses, recommended changes, evidence/confidence.

---

## 1. `/` (Homepage)

- **Page type / intent:** Commercial, broad Tehran brand entry point.
- **Title/meta [VERIFIED, app/page.tsx]:** `کفی خودروبر تهران | ۰۹۱۰۲۵۵۷۰۹۲ | قیمت قبل از تماس | سیروان` / description leads with "قیمت کفی خودروبر تهران را قبل از تماس ببینید". Both within `TITLE_MAX`(66)/`DESCRIPTION_MAX`(160) per `lib/seo.ts`.
- **H1/structure:** `<Hero>` component (H1 not in the page file itself — confirmed as an accepted pattern in Phase 1 §3 for Hero/Estimator/ComparisonEngine components). Sections: WhySirvan, HomeServices, HomeTariff, RecentJobs, TrustBadges, CustomerStories, HomeCoverage, car-type segment grid, "why flatbed" + estimator CTA, HowItWorks, route grid, FAQ (5 of `generalFaqs`), blog teaser (3 posts), ExpertHomeSection, ExpertCtaBanner, CtaBand.
- **Internal links:** to `/khodrobar/`, all 10 `/khodrobar/[segment]/`, `/estimate/`, `/pricing/`, 8 of 11 `/routes/[slug]/`, `/faq/`, 3 `/blog/[slug]/`, expert section/CTA.
- **Phase 2 finding revisited:** §2 flagged "Medium — overlaps with /khodrobar/ on 'خودروبر تهران' general intent" and recommended cross-linking without duplicating titles. **[VERIFIED] Already satisfied in the live source** — the homepage title leads with the phone number/price-transparency hook and a broad Tehran frame; `/khodrobar/`'s title (`حمل خودرو با کفی | لوکس، صفر، تصادفی و برقی | سیروان`) leads with the car-type-variety hook. No duplicate title/description; no action needed.
- **Historical GSC [HISTORICAL]:** 276 impr / 13 clicks / pos 24.81 (Phase 1 §4).
- **Weaknesses found:** none requiring a content change. The page is already dense, well-linked, schema-complete (`itemListSchema`), and differentiated from its nearest cannibalization risk.
- **Recommended change this session:** none. **Status: audited, no issue found.**
- **Evidence/confidence:** [VERIFIED] direct read of `app/page.tsx` (full file) this session.

## 2. `/khodrobar/`

- **Page type/intent:** Commercial, flatbed-specific service pillar.
- **Title/meta [VERIFIED]:** `حمل خودرو با کفی | لوکس، صفر، تصادفی و برقی | سیروان`; description explains the wheel-clamping/no-ground-contact mechanism, not price.
- **H1:** "کفی خودروبر — حمل خودرو با کفی، بدون یک متر حرکت روی زمین" — one H1, intent-aligned.
- **Structure:** dark hero with 3 `TrustChip`s, 4 real proof photos (`proofPhotos`) linking to `/gallery/`, "why flatbed" 3-card section, 10-segment grid linking every `/khodrobar/[segment]/`, pricing-logic-in-words section (links to `/estimate/` and `/pricing/`, no numbers in this file), 8-route grid, FAQ (`flagshipService.faqs`), CtaBand.
- **Internal links:** all 10 segments, `/estimate/`, `/pricing/`, 8 of 11 routes, `/gallery/`.
- **Phase 2 §3.1 cannibalization check (vs. `/services/expert-flatbed/` and 9 `/expert/[slug]/` pages):** no overlap found — this page does not mention expert/inspection services at all; that intent lives entirely on `/services/expert-flatbed/` (see §4 below), which is the correct split per Phase 2's own proposed resolution.
- **Historical GSC [HISTORICAL]:** 91 impr / 0 clicks / pos 24.52.
- **Recommended change this session:** none. **Status: audited, no issue found.**
- **Evidence/confidence:** [VERIFIED] direct read of `app/khodrobar/page.tsx` (full file).

## 3. `/services/`

- **Page type/intent:** Navigational directory for the 8 services.
- **Title/meta [VERIFIED]:** `خدمات خودروبر سیروان | کفی، یدککش و امداد خودرو تهران` — distinct from `/khodrobar/` and homepage.
- **Structure:** H1 + one short paragraph pointing to `/compare/` for service selection help, then `<ServicesGrid />` (renders all 8 services via `content/services.ts`), CtaBand. Low content depth, matching Phase 2's "keep as directory" recommendation — intentional, not a thin-content defect.
- **Internal links:** `/compare/`, all 8 services via `serviceHref()`.
- **Recommended change this session:** none — directory pages are supposed to be light; the `/compare/` cross-link already resolves the "which service do I need" question the brief worries about. **Status: audited, no issue found.**
- **Evidence/confidence:** [VERIFIED] direct read, full file (44 lines).

## 4. `/services/expert-flatbed/`

- **Page type/intent:** Commercial — the single canonical description of the expert-assisted (inspection + flatbed) service.
- **Title/meta [VERIFIED]:** `حمل خودرو همراه با کارشناس | کارشناسی در محل + کفی خودروبر`.
- **H1:** "حمل خودرو همراه با کارشناس — پیش از اینکه امضا کنید".
- **Structure (full file read, 327 lines):** hero with real proof photo, `expertBenefits` cards, `InspectionTimeline`, full `InspectionChecklist` (checklist item count shown, not hidden), `InspectionReportPreview`, `ExpertTeamGrid`, `ExpertTrustGrid`, a comparison table (plain transport vs. expert-assisted) that explicitly cross-links to `/compare/` for the fuller comparison, a "how is price calculated" section using `pricingFactors` (words/factors only — no number literals in this file) plus `legalNotes` (explicit stated limitations), and — critically — a "خرید شما از کدام نوع است؟" grid linking to **all 9** `/expert/[slug]/` landings via `landingHref()`.
- **Phase 2 §3.1 cannibalization check:** **[VERIFIED] Already fully resolved in the live source**, exactly matching Phase 2's proposed (paper-only) resolution: this page is the parent/canonical description; every `/expert/[slug]/` landing is reachable from here and is scenario-specific, not duplicated content. No change needed.
- **Historical GSC [HISTORICAL]:** 6 impr / 2 clicks / pos 6.5 — best average position of any tracked page.
- **Recommended change this session:** none. **Status: audited, no issue found — this is the strongest-executed page checked this session.**
- **Evidence/confidence:** [VERIFIED] direct read, full file.

## 5. `/pricing/`

- **Page type/intent:** Commercial/trust — tariff transparency.
- **Title/meta [VERIFIED]:** title and description are generated at build time from `computePrices()`/`getBuildPricing()` (live pricing engine), not literal numbers typed into content — i.e. the page's own source file contains **zero hardcoded price literals**; every number renders from `PriceTables`/`StartingPrices` components fed by the pricing engine.
- **Structure:** H1, intro paragraph, `StartingPrices`, jump-link nav to 5 anchored sub-sections, `PriceTables`, an explicit "تعهدهای ما دربارهٔ قیمت" (pricing commitments) list already covering the trust points Phase 1 §7 praised (final price before dispatch, no hidden fees, official waybill, honest refusal), a link to `/reviews/`, and an estimator CTA band.
- **Guardrail check:** per the Phase 4 brief's strict pricing rule, this is the single most price-sensitive page in the whole site. **No price number was touched, added, or evaluated for change this session** — and none needed to be, since the page already "explains pricing logic in words" exactly as the guardrail requires, with no reconciliation gap in the *content* layer (the 4.5M/12M historical-figure reconciliation question from Phase 1 §7/§8 is a pricing-engine/business question, not a content-architecture one, and stays untouched and unresolved here, same as Phase 2/3 left it).
- **Historical GSC [HISTORICAL]:** 9 impr / 0 clicks / pos 64.67 — worst average position of any tracked page, but **not** a content-architecture defect found this session; no safe word-level change was identified that would plausibly move this without touching price-adjacent claims.
- **Recommended change this session:** none identified that doesn't risk the pricing guardrail. **Status: audited, no issue found; flagged as high-risk-to-touch, deliberately left alone.**
- **Evidence/confidence:** [VERIFIED] direct read, full file (132 lines).

## 6. `/estimate/`

- **Page type/intent:** Tool/lead page, pre-purchase commercial intent.
- **Title/meta [VERIFIED]:** `برآورد آنلاین قیمت کفی خودروبر و یدککش | خودروبر سیروان`.
- **Structure:** dark header band with live `KafiPriceChip`, the `<Estimator />` interactive component, and a 3-card "trust and guide links" band explaining in words how the estimate is computed (real driving distance, car type/condition, dispatch time; final price confirmed by an expert before dispatch) and cross-linking to `/khodrobar/`, `/services/expert-flatbed/`, `/compare/`, `/pricing/`, `/coverage/`, `/faq/`, and the blog post `hazine-kafi-khodrobar`.
- **Guardrail check:** like `/pricing/`, every number on this page comes from the live `computePrices()`/`Estimator` engine, not from static content. No price literal exists in this file to touch.
- **Historical GSC [HISTORICAL]:** 17 impr / 1 click / pos 13.
- **Recommended change this session:** none. **Status: audited, no issue found.**
- **Evidence/confidence:** [VERIFIED] direct read, full file (123 lines).

## 7. Tehran coverage hubs — `content/cities.ts` (`/coverage/gharb-tehran/`, `/coverage/shargh-tehran/`, `/coverage/shomal-tehran/`, `/coverage/jonub-tehran/`)

- **Page type/intent:** Local commercial, one hub per Tehran quadrant; template is `app/coverage/[slug]/page.tsx` (shared, [VERIFIED] no issue — canonical/metadata from `pageMetadata()`, live pricing via `StartingPrices`/`NeighborhoodTariff`, FAQ merges a live price-FAQ with each city's static `localFaqs`).
- **Before-state content-depth comparison [VERIFIED by direct read of `content/cities.ts`, all 4 quadrant entries, full file]:**

  | Hub | intro paragraphs | landmarks | localFaqs (before) |
  |---|---|---|---|
  | gharb-tehran | 2 | 5 | **5** |
  | shargh-tehran | 2 | 4 | **1** |
  | shomal-tehran | 2 | 4 | **1** |
  | jonub-tehran | 2 | 4 | **1** |

  gharb-tehran was visibly the richest hub; shargh-tehran, shomal-tehran, and jonub-tehran were **equally thin** at 1 FAQ each — this is a different finding from Phase 2's §4/§5b framing, which discussed thinness only in terms of *neighborhood sub-page count* (jonub has 1 child neighborhood vs. 3-5 for the others). At the **hub-page** level audited here, jonub-tehran was not uniquely thin; it matched shargh and shomal exactly.
- **[IMPLEMENTED] this session:** `localFaqs` for **shargh-tehran** and **shomal-tehran** were each expanded from 1 to 5 entries, using only facts already established elsewhere in the same file/site (the city's own `responseTime` field, its own `landmarks`, the sitewide 24/7 dispatch policy, and the sitewide night-rate-per-table policy already stated verbatim in `gharb-tehran`'s FAQs) — no new operational claim, no price number, no service-area expansion. See `seo-work/phase-04-implementation-log.md` for the commit record.
- **`jonub-tehran` deliberately NOT touched this session**, even though its hub-level FAQ count is identical to shargh/shomal's pre-fix state. Decision 7 (owner, binding) and Workstream D explicitly reserve south Tehran for a dedicated comparison against `content/neighborhoods/jonub.ts` (1 neighborhood sub-page vs. 3-5 for the other quadrants) — mixing a small hub-level FAQ tweak into Workstream A risked pre-empting that dedicated review and creating an inconsistent partial state. This is a sequencing choice, not an oversight — see the content plan's Workstream D section.
- **Historical GSC [HISTORICAL]:** no per-quadrant-hub figures were in the Phase 1 §4 landing-page list (only `/coverage/karaj/` and `/coverage/pardis-boomehen/` were tracked there); no current data available this session [LIMITATION].
- **Recommended remaining change:** gharb-tehran's own FAQ set could still be reviewed for genuine new questions (not done this session — already the richest, lowest priority); `content/neighborhoods/{gharb,shargh,shomal}.ts` (the 12 neighborhood sub-pages) were not individually content-audited this session beyond confirming (Phase 1 §3) they are not templated boilerplate — a full per-neighborhood pass is deferred, see content plan.
- **Evidence/confidence:** [VERIFIED] direct read of `content/cities.ts` (full file, 213 lines) and `app/coverage/[slug]/page.tsx` (full file, 207 lines) this session; [IMPLEMENTED] for the two hubs edited.

---

## 8. Not yet audited this session (explicitly deferred, not silently skipped)

- The other 7 `/services/[slug]/` pages (`haml-beynshahri`, `emdad-khodro`, `yadak-kesh`, `batri-be-dast`, `tamir-dar-mahal`, `rahasazi-va-winch`) — low individual cannibalization risk per Phase 2 §2, not named explicitly in Workstream A's page list, so not pulled into this session's scope.
- `content/neighborhoods/{gharb,shargh,shomal}.ts` neighborhood-level detail (12 pages) — hub-level only was audited/enriched this session.
- Everything in Workstreams B (Karaj), C (dealer-delivery 3-page cluster), D (south Tehran content/neighborhoods/jonub.ts, Pardis/Bumehen, Eslamshahr/Shahriar, airport), E (intercity routes, blog) — see `seo-work/phase-04-content-plan.md` for the queued work units and the evidence already gathered toward them (e.g. `content/expert/landings.ts` structure was partially read this session in preparation for Workstream C but no content change was made there).

---

## 9. Session 2 addendum (2026-12-29) — Decision 4 (FAQ) and Decision 5 (Workstream E) execution

- **`eslamshahr-shahriar` coverage hub:** [IMPLEMENTED] `localFaqs` expanded from 0 to 5 entries (commit `4893b92`). See `seo-work/phase-04-implementation-log.md` Work unit 8 for the full before/after and guardrail check.
- **Blog near-duplicate cluster and intercity routes (owner's Workstream E, Decision 5 — RUN NOW):** reviewed directly; see `seo-work/phase-04-content-plan.md` Session 2 addendum and `seo-work/phase-04-implementation-log.md` Work unit 9 for the full per-item findings. **No code change required** — the cluster was either already resolved in Workstream B or found non-duplicative on direct re-read. **[LIMITATION]** 2 blog posts Phase 2 referenced without naming were not individually re-identified this session.
- **Three owner-approved claims (Decisions 1-3):** invoice/chassis matching, "most common request," and soft rim straps re-read in their current page context and found already within the owner-approved boundary (no unsupported promise, percentage, or universal-availability claim attached) — no content edit required; documented as OWNER_APPROVED per the owner's instruction, not as independently audited facts.
- **Validation:** `node scripts/seo-audit.mjs` → 107 routes (17 static + 92 data-driven), 0 ERROR / 0 WARN, unchanged from Session 1.
