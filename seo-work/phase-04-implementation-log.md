# Phase 4 — Implementation Log (sirvankhodrobar.ir)

**Branch:** `seo/phase4-content-architecture` (off `seo/phase3-technical-fixes` @ `2ff124f`, itself on top of `main` @ `3157cdd`). `main` untouched throughout. Nothing deployed.
**Spec:** `seo-audit.md` §11 + the business owner's Phase 4 Execution Prompt (Decisions 4–7, Workstreams A–E, guardrails).
**Companion docs:** `seo-work/phase-04-content-audit.md` (findings), `seo-work/phase-04-content-plan.md` (plan + final status).

Each work unit below followed the mandated cycle: read current source → compare to the Phase 2 keyword-page map → write a before-state record → implement the smallest safe change → re-run `node scripts/seo-audit.mjs` → check `git diff`/`git status` → commit on its own with a rationale-bearing message. Every run of the audit script this session reported the same baseline: **107 routes (17 static + 92 data-driven), 0 ERROR / 0 WARN** — confirmed unchanged after all 6 commits.

---

## Work unit 1 — Commit `9d4cb41`

- **Workstream:** A (Tehran commercial pages).
- **Page(s):** `content/cities.ts` — `shargh-tehran` and `shomal-tehran` hub entries (`/coverage/shargh-tehran/`, `/coverage/shomal-tehran/`).
- **Before:** both hubs had only 1 `localFaqs` entry each, vs. `gharb-tehran`'s 5 — a content-depth gap at the hub level (distinct from Phase 2's neighborhood-sub-page-count framing).
- **Change:** added 4 FAQ entries to each hub (response-time, neighborhoods-covered, tow-truck-vs-flatbed guidance, night-dispatch), reusing only each hub's own established `responseTime`/landmarks fields and the sitewide 24/7 + night-rate policy already published elsewhere in the same file. No new areas, prices, or guarantees invented.
- **Guardrails checked:** no price numbers; no URL/nav/canonical change; no fabricated claims; wording checked against `gharb-tehran` to avoid near-duplicate phrasing.
- **Verification:** audit script 107/0/0; `git diff --stat` showed only `content/cities.ts`, 32 insertions; `git status` clean otherwise.

## Work unit 2 — Commit `3aa0cfd`

- **Workstream:** B (Karaj distinction, Decision 4).
- **Page:** `content/routes.ts` — `tehran-karaj` entry (`/routes/tehran-karaj/`).
- **Before:** FAQs read generically, overlapping with `/coverage/karaj/`'s local-service framing rather than carrying a distinct intercity/relocation angle.
- **Change:** sharpened the route's FAQs toward relocation/one-time-move and dealer-delivery-adjacent intent (point-to-point intercity transport), using only already-established route facts.
- **Guardrails checked:** no price numbers; `/coverage/karaj/` and `/routes/tehran-karaj/` both preserved, neither merged/redirected/deleted, per Decision 4.
- **Verification:** audit script 107/0/0; diff scoped to the intended FAQ text only.

## Work unit 3 — Commit `d29d2b8`

- **Workstream:** B (Karaj distinction, Decision 4), part 2.
- **Pages:** `content/routes.ts` (`tehran-karaj`) and the `karaj` entry in `content/cities.ts` (`/coverage/karaj/`).
- **Before:** no explicit cross-link helping a reader (or search engine) understand the two pages are deliberately different, intent-distinct pages rather than duplicates.
- **Change:** added reciprocal, intent-labelled internal links between `/routes/tehran-karaj/` and `/coverage/karaj/` so each page points to the other for the reader who wants the *other* intent (local Karaj service vs. Tehran↔Karaj intercity move).
- **Guardrails checked:** no URL/canonical change; no price numbers.
- **Verification:** audit script 107/0/0; acceptance check from the content plan met — title+H1+first paragraph alone now distinguishes the two pages.

## Work unit 4 — Commit `f6af50a`

- **Workstream:** C (dealer-delivery/inspection cluster, Decision 6), part 1 of 3.
- **Page:** `content/segments.ts` (or equivalent) — `tahvil-khodro-sefr-nemayandegi` segment (`/khodrobar/tahvil-khodro-sefr-nemayandegi/`).
- **Before:** the page's copy used inspection-service language, blurring the line with `/expert/dealer-delivery/` even though this page's mandated intent is new-vehicle delivery **without** inspection.
- **Change:** removed the inspection-service framing from this segment's copy; added a genuine contextual link to `/expert/dealer-delivery/` for readers who do want an inspection.
- **Guardrails checked:** no price numbers; no URL change; no unverified operational detail added.
- **Verification:** audit script 107/0/0; 2 files changed, 40 insertions / 22 deletions (content file + its rendering usage).

## Work unit 5 — Commit `602f602`

- **Workstream:** C (dealer-delivery/inspection cluster, Decision 6), part 2 of 3.
- **Pages:** `content/expert/landings.ts` — `dealer-delivery` entry (`/expert/dealer-delivery/`) and `app/expert/[slug]/page.tsx` (rendering).
- **Before:** `dealer-delivery`'s "I'm not present" section described customers as "at work or living in another city," which duplicated `/expert/dealer-to-home/`'s actual (intercity) territory and blurred the in-city/intercity split Decision 6 requires.
- **Change:** replaced the "or lives in another city" clause with "or cannot personally be present at the dealership for any reason," preserving the legitimate in-city scenario while removing the intercity overlap; added a new optional `contextLinks` field (same shape as `content/segments.ts`'s existing pattern) with one entry pointing to `/expert/dealer-to-home/`; rendered it in the shared `[slug]` template; added `dealer-delivery` to `dealer-to-home`'s own `relatedSlugs` so the link is reciprocal.
- **Guardrails checked:** no price numbers; no URL/nav change; no new FAQ schema entries; an earlier uncommitted attempt that accidentally retyped unrelated Persian lines (byte-level diff invisible to the eye) was discarded with `git checkout` and redone with position-based, ASCII-anchored edits touching only the intended lines.
- **Verification:** audit script 107/0/0; `npx tsc --noEmit` exit 0; diff reviewed line-by-line — only the intended lines changed in `content/expert/landings.ts` and `app/expert/[slug]/page.tsx`.

## Work unit 6 — Commit `56cc6a4`

- **Workstream:** D (other local coverage / south Tehran, Decision 7).
- **Page:** `content/cities.ts` — `jonub-tehran` hub entry (`/coverage/jonub-tehran/`).
- **Before:** 1 `localFaqs` entry, same thinness level shargh-tehran/shomal-tehran had before work unit 1.
- **Change:** added the same 4-question pattern (response-time, neighborhoods-covered, tow-truck-vs-flatbed, night-dispatch), reusing only landmarks/facts already present in this exact entry's own `metaDescription`/`landmarks`/`intro` fields (Shoosh Square, Nazi-abad, Yaftabad, South Terminal, Cheragh Bargh car market, Azadegan highway, Tehran–Qom/Tehran–Saveh freeway approaches) and the sitewide policies used in work unit 1 — no new areas invented.
- **Additional audit finding (no code change):** `content/neighborhoods/jonub.ts` compared entry-by-entry against `gharb.ts`/`shargh.ts`/`shomal.ts` — every file's entries average 3 scenario blocks and 3 FAQs each; `jonub.ts`'s single entry (`yaftabad-azadegan`) matches that per-entry depth exactly. The documented asymmetry with comparators is in **entry count** (1 vs. 3–5), not content quality, and per Decision 7's explicit instruction against mass-producing near-duplicate neighborhood pages, no new entry was created.
- **Additional verification (no code change):** confirmed the `pardis-boomehen` entry in `content/cities.ts` is untouched this session — full landmarks/scenarios/FAQ set intact, not thinned, per the Decision 5 protection requirement.
- **Guardrails checked:** no price numbers; no URL/nav change; no fabricated claims.
- **Verification:** audit script 107/0/0; `git diff --stat` showed only `content/cities.ts`, 16 insertions.

---

## Session 2 — Owner-Approved Execution (2026-12-29)

Continuing on the same branch. Mandatory bootstrap re-verified directly: branch is `seo/phase4-content-architecture` (confirmed via `git branch --show-current`), off `seo/phase3-technical-fixes` @ `2ff124f`, on top of `main` @ `3157cdd` (`main` unmoved — re-confirmed by `git rev-parse main`). 7 prior Phase 4 commits confirmed present (`9d4cb41`…`d4ee6af`). Working tree at session start had one pre-existing uncommitted change (`seo-progress.md`, the owner-review addendum paragraph) and one pre-existing untracked deliverable (`seo-work/phase-04-owner-review.md`) from a prior read-only review pass — both inspected, found to be legitimate in-scope prior work, and committed as-is in Work unit 7. Two untracked files unrelated to this project pass (`1000054500.jpg`, `1000054501.jpg`) and one unrelated doc (`docs/article-image-prompts.md`) were left untouched and unstaged throughout.

The business owner's Decisions 1–5 were applied: Decision 1 (invoice/chassis matching) — APPROVED; Decision 2 ("most common request" claim) — APPROVED; Decision 3 (soft rim straps) — APPROVED; Decision 4 (Eslamshahr/Shahriar FAQ) — APPROVED, FIX NOW; Decision 5 (Workstream E) — APPROVED, RUN NOW.

## Work unit 7 — Commit `068711d` (documentation, no content change)

- Staged and committed the pre-existing `seo-work/phase-04-owner-review.md` (from an earlier read-only review pass this same day) together with its matching `seo-progress.md` addendum paragraph, already written but uncommitted. Verified both describe the same review and contain no pricing/URL/claim change before committing. No source or content file touched.

## Work unit 8 — Commit `4893b92`

- **Workstream:** B (Eslamshahr/Shahriar FAQ, Decision 4 — FIX NOW).
- **Page:** `content/cities.ts` — `eslamshahr-shahriar` hub entry (`/coverage/eslamshahr-shahriar/`).
- **Investigation first:** read the entry's full content and the shared template `app/coverage/[slug]/page.tsx`. Found `localFaqs: []` — confirmed empty. **Correction to the prior review's framing, verified by reading `lib/price-faqs.ts` and `pricing/data/city-tariffs.ts` directly:** the page was not rendering with *zero* FAQs — `eslamshahr-shahriar` is in `COVERAGE_TARIFF_CITIES`, so `coveragePriceFaq()` auto-generates a price FAQ merged in via `mergePriceFaq()`. The gap was specifically the absence of locally-specific FAQs every other hub has.
- **Change:** added 5 FAQs reusing only this entry's own fields (`responseTime`, `landmarks`, the intro's intercity-transport statement) plus two sitewide policies already published identically on sibling hubs (night-rate table; official waybill for intercity transport). Topics: response time, coverage area, tow-vs-flatbed guidance, night dispatch, intercity transport.
- **Guardrails checked:** no price/time/area/capability invented beyond existing fields and sitewide policy; useful to a real service decision, not word-count padding; place names kept page-specific to avoid literal duplication (the question *types* mirror the established 4-question pattern already used on 4 sibling hubs — a pre-existing pattern, flagged for transparency, not a new issue); Tehran-first tier unchanged; FAQPage schema is auto-generated from this same data by the existing `FaqAccordion`/`faqSchema()` mechanism — no new schema code needed.
- **Verification:** `node scripts/seo-audit.mjs` → 107 routes (17 static + 92 data-driven), 0 ERROR / 0 WARN. `npx tsc --noEmit` → clean. `npm run lint` → no warnings/errors. `git diff --stat` → `content/cities.ts` only, 22 insertions / 1 deletion; no pricing/URL/redirect/canonical file touched.

## Work unit 9 — Workstream C (owner's "Workstream E"): cannibalization cluster review — no code change required

- **Scope (Decision 5):** resolve the blog near-duplicate cluster (`seo-work/phase-02-strategy.md` §3.4); review intercity route pages for differentiation; fix demonstrable duplication; preserve correctly-distinct pages.
- **3.4a — `cheklist-tahvil-khodro` vs. `checklist-tahvil-khodro-be-khodrobar`:** read both in full. **[VERIFIED] Already genuinely differentiated.** First is a pre-*purchase* inspection checklist (buying a car); second is a pre-*shipment* checklist for handing your own car to a carrier before an intercity move. Different intent/audience/content; cross-linked, not overlapping. No rewrite needed.
- **3.4b — the "همراه با کارشناس" cluster:** read the 4 most central posts in full (`chera-ghabl-az-tahvil-karshenasi`, `mazaya-haml-khodro-hamrah-karshenas`, `khodro-ra-ghabl-az-haml-karshenasi-konim`, `tafavot-karshenasi-sefr-va-karkarde`). **[VERIFIED for these 4] Each answers a genuinely distinct question** (why inspect; benefits of bundling; when to inspect; new-car vs used-car methodology). No shared FAQ/paragraph text found. **[LIMITATION]** the "two more in the same topic family" Phase 2 mentioned without naming were not individually identified/re-read this session.
- **3.4c — `hazine-kafi-khodrobar` vs. `/pricing/`:** read in full. **[VERIFIED] Compliant** — explains price components only, defers the number to `/pricing/`/the estimator, zero hardcoded price literals.
- **Intercity route differentiation:** all 11 `content/routes.ts` entries target a distinct destination — inherently non-competing by construction. `tehran-karaj` vs `/coverage/karaj/` (the one real risk) was already resolved in Work units 2–3; re-confirmed. `tehran-shomal` lacks `faqs`/`whyFlatbed` (thinner than its siblings) — a content-depth gap, not duplication, so out of this workstream's mandate; left unchanged, noted (not silently dropped) for a future pass.
- **No code change required** — the logged cluster was already resolved (1 pair, prior session) or never actually duplicative (2 items, confirmed this session), a valid completion of "resolve the cluster." `node scripts/seo-audit.mjs` re-run: 107/0/0, unchanged.

---

## Items AWAITING_APPROVAL

None from this session's code changes. The eslamshahr-shahriar FAQ fix (Work unit 8) used only pre-existing, already-published facts.

Carried over from the prior owner-review and now resolved by the business owner's Decisions 1–3: the three previously-unflagged claims (invoice/chassis matching, "most common request," soft rim straps) are OWNER_APPROVED as of this session — see `seo-work/phase-04-final-validation.md` for the full record. They are owner-confirmed business facts, not independently audited technical/operational facts.

## Deferred work and reasons

- **`tehran-shomal` content depth** (missing `faqs`/`whyFlatbed`): identified in Work unit 9; not a duplication issue, out of this session's mandate; candidate for a future content-depth pass.
- **The other 7 `/services/[slug]/` pages** and the 12 neighborhood pages beyond `jonub.ts`'s comparison: still not individually content-audited (unchanged from session 1).
- **The duplicate-title/description check gap** for data-driven routes (`seo-work/phase-03-technical-audit.md` §3): still a Phase 3 tooling item.
- **Two unnamed posts** in Phase 2's "6-post expert cluster" note: not individually identified/re-read — see Work unit 9, 3.4b.

## Files changed this session

Session 1: `content/cities.ts` (`9d4cb41`, `56cc6a4`), `content/routes.ts` (`3aa0cfd`, `d29d2b8`), `content/segments.ts` (`f6af50a`), `content/expert/landings.ts` + `app/expert/[slug]/page.tsx` (`602f602`), docs (`d4ee6af`).

Session 2: `seo-work/phase-04-owner-review.md` + `seo-progress.md` addendum (`068711d`); `content/cities.ts` `eslamshahr-shahriar` `localFaqs` (`4893b92`); this documentation pass — `seo-work/phase-04-content-audit.md`, `seo-work/phase-04-content-plan.md`, `seo-work/phase-04-implementation-log.md`, `seo-work/phase-04-owner-review.md` (follow-up section), `seo-work/phase-04-final-validation.md`, `seo-progress.md` (committed separately; see final report for hash).

## Next action

Phase 4's mandatory scope (Workstreams A–E as re-scoped by the owner's Decisions 1–5) is now complete; see `seo-work/phase-04-final-validation.md` for the full acceptance-criteria determination. Recommended next: (1) owner review of the two lower-priority re-confirmation items in the prior owner-review §8 (restated warranty FAQ on `/routes/tehran-karaj/`; response-time/night-dispatch claims now repeated in FAQ form on 3 more pages); (2) a future content-depth pass on `tehran-shomal` and the 7 unaudited `/services/[slug]/` pages. **Do not begin Phase 5. Do not merge to `main`. Do not deploy.**
