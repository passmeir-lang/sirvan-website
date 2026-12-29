# Phase 4 — Content Plan (sirvankhodrobar.ir)

**Based on:** `seo-work/phase-04-content-audit.md` (this session's findings) + Phase 2 keyword-page map/strategy + owner Decisions 4-7.
**Branch:** `seo/phase4-content-architecture`. **Status at time of writing:** Workstream A audited (1 work unit implemented: `content/cities.ts` shargh/shomal FAQ enrichment, commit `9d4cb41`). Workstreams B-E planned below, to be executed in order, each as its own inspect → implement → verify → commit cycle.

---

## Workstream A — Tehran commercial pages (status: AUDITED, 1 work unit implemented)

| Page | Finding | Action |
|---|---|---|
| `/` | No issue found | None |
| `/khodrobar/` | No issue found | None |
| `/services/` | No issue found (directory page, intentionally light) | None |
| `/services/expert-flatbed/` | No issue found — strongest page site-wide | None |
| `/pricing/` | No issue found; high-risk to touch (pricing guardrail) | None |
| `/estimate/` | No issue found; numbers are build-time, no literals to touch | None |
| `content/cities.ts` coverage hubs (gharb/shargh/shomal/jonub-tehran) | shargh-tehran and shomal-tehran hub-level `localFaqs` were thin (1 entry vs gharb's 5) | **[DONE]** expanded both to 5 entries, commit `9d4cb41`. jonub-tehran deliberately deferred to Workstream D (Decision 7 scope). |

**Remaining optional A items (low priority, deferred unless time remains):** the other 7 `/services/[slug]/` pages were not individually audited (low cannibalization risk per Phase 2 §2); `content/neighborhoods/{gharb,shargh,shomal}.ts` neighborhood-level sub-pages (12 pages) were not individually content-audited beyond Phase 1's confirmation they aren't boilerplate.

---

## Workstream B — Karaj distinction (Decision 4)

**Target pages:** `/coverage/karaj/` (primary commercial Karaj landing) and `/routes/tehran-karaj/` (must carry a distinct intercity/relocation-focused intent).

**Plan:**
1. Read `app/coverage/[slug]/page.tsx` rendering for the `karaj` entry in `content/cities.ts`, and `app/routes/[slug]/page.tsx` rendering for the `tehran-karaj` entry in `content/routes.ts` — full source, not excerpts.
2. Compare titles, meta, H1, intro copy, and FAQs between the two to check for intent overlap (both currently exist per the guardrail — decision already made not to merge/redirect/delete; the task is to verify/sharpen the *distinction*, not to create or remove anything).
3. If `/coverage/karaj/` reads as generic local-coverage copy rather than "we come to you in Karaj for any car trouble," and/or `/routes/tehran-karaj/` doesn't clearly read as "moving/relocating a car between Tehran and Karaj, point-to-point intercity transport," draft minimal copy adjustments to sharpen each page toward its intended intent — using only already-established facts (response times, existing route distance/landmark facts from Phase 1, sitewide policies). No price numbers, no URL/nav changes.
4. Implement as its own commit (one unit per page, or combined if the diff is small and tightly related — judgment call made at implementation time based on actual diff size).
5. Verify: `node scripts/seo-audit.mjs` (expect 107/0/0 unchanged), `git diff`, `git status`.

**Acceptance check:** after the change, a reader should be able to tell from title+H1+first paragraph alone which page they're on (local Karaj service vs. Tehran↔Karaj intercity move) without reading the whole page.

---

## Workstream C — Dealer-delivery / inspection 3-page cluster (Decision 6)

**Target pages:**
- `/khodrobar/tahvil-khodro-sefr-nemayandegi/` — new-vehicle delivery, **no inspection**.
- `/expert/dealer-delivery/` — in-city delivery **with expert inspection**.
- `/expert/dealer-to-home/` — intercity delivery **with expert inspection**.

**Plan:**
1. Read all three pages' full source (the `[segment]` entry in `content/segments.ts` or wherever `tahvil-khodro-sefr-nemayandegi` lives, and the two `content/expert/landings.ts` entries for `dealer-delivery`/`dealer-to-home`) plus their shared template(s) (`app/khodrobar/[segment]/page.tsx`, `app/expert/[slug]/page.tsx`).
2. Map each page's current copy against its mandated distinct intent (no-inspection dealer pickup vs. in-city expert-inspected delivery vs. intercity expert-inspected delivery) and flag any near-duplicate paragraphs/FAQs across the three.
3. Where duplication is found, rewrite the duplicated passage(s) to be specific to that page's actual distinguishing fact (presence/absence of inspection; in-city vs. intercity distance/scope) rather than generic "dealer car delivery" boilerplate repeated three times.
4. Add genuine contextual internal links between the three where a reader would plausibly want the other option (e.g. the no-inspection delivery page linking to the expert-inspected version for buyers who want a checked car) — only if not already present; do not change URLs or remove existing links.
5. Do **not** add unverified operational details (lead times, specific depot locations, etc.) beyond what's already stated elsewhere in the site.
6. Implement as one commit per page (3 commits) or one combined commit if changes are small and interdependent (decide at implementation time); verify audit script + diff + status after each.

**Acceptance check:** reading all three pages back to back, each one's unique selling point (inspection: yes/no; scope: in-city/intercity) is unmistakable and no paragraph reads as copy-pasted from another.

---

## Workstream D — Other local coverage, incl. south Tehran (Decision 7), Pardis/Bumehen protection

**Target:**
- `content/neighborhoods/jonub.ts` vs. `{shargh,gharb,shomal}.ts` — the dedicated comparison Decision 7 calls for (jonub has 1 neighborhood sub-page vs. 3-5 for other quadrants; this is framed as under-documentation, not a real coverage gap).
- `content/cities.ts` `jonub-tehran` hub FAQ (currently 1 entry, same as shargh/shomal were before Workstream A's fix) — now in scope here per the deferral noted in the audit.
- Pardis and Bumehen (`/coverage/pardis-boomehen/` or equivalent) — protect, do not reduce prominence or content.
- Other existing local areas per the Decision 5 priority order (Tehran → Karaj → other existing local areas, protecting Pardis/Bumehen → intercity/informational).

**Plan:**
1. Read `content/neighborhoods/jonub.ts` and at least one comparator (`shomal.ts`, already read in Phase 1/this session's context) full source side by side.
2. Determine whether jonub.ts's single neighborhood entry can be enriched with genuine, verifiable detail (matching the depth of one comparator entry) without inventing a new neighborhood sub-page (Decision 7 explicitly warns against mass-producing near-duplicate neighborhood pages — so the fix is depth-of-existing-entry, not quantity-of-entries, unless evidence shows the business genuinely serves multiple distinct named south-Tehran neighborhoods with real operational differences).
3. Expand `jonub-tehran`'s `localFaqs` in `content/cities.ts` the same way shargh/shomal were handled in Workstream A (reuse established facts only), bringing it to parity.
4. Read the Pardis/Bumehen page in full to confirm nothing there needs touching (protect = verify no regression, not necessarily add content) — only make a change if an actual thinness/quality defect is found; otherwise document "audited, protected, no change" same as several Workstream A pages.
5. Implement each piece as its own commit; verify after each.

**Acceptance check:** jonub-tehran's hub FAQ count and neighborhood-entry depth no longer read as a hierarchy below the other three quadrants, without new URLs or fabricated specificity; Pardis/Bumehen content is unchanged or improved, never thinned.

---

## Workstream E — Intercity / informational pages (minimal touch)

**Target:** remaining `/routes/[slug]/` pages (besides `tehran-karaj`, handled in B), and any purely informational pages (e.g. certain `/blog/[slug]/` posts, `/faq/` if not already covered).

**Plan:**
1. Spot-check 2-3 of the highest-impression intercity route pages (per Phase 1 §4 historical GSC data, labelled [HISTORICAL]) for obvious thinness or metadata issues only — this workstream is explicitly "touch minimally, protect existing organic value."
2. Only act if a page has a clear, low-risk defect (e.g., missing/weak meta description, a broken internal link) — do not restructure or significantly rewrite pages that already have organic traction, per guardrail.
3. Any historical performance figures cited in copy or notes must be labelled [HISTORICAL].
4. If no low-risk defect is found on inspection, document "audited, protected, no change" and move on — this workstream is the lowest priority and the most likely to be left as audit-only if time runs out.

---

## Execution order for remainder of this session

1. Workstream B (Karaj) — next immediate action.
2. Workstream C (dealer-delivery cluster).
3. Workstream D (south Tehran / jonub parity, Pardis/Bumehen protection check).
4. Workstream E (intercity spot-check) — only if time/scope remains.
5. Write `seo-work/phase-04-implementation-log.md` incrementally after each commit (not deferred to the end) and finalize it last.
6. Update `seo-progress.md` with the Phase 4 row + summary section.
7. Produce the Final Report per Section 14, with an honest IN_PROGRESS/COMPLETE determination against Section 13's acceptance criteria.


---

## Final status (end of session, 2026-12-28)

- **Workstream A (Tehran commercial pages):** DONE (audited). Homepage, /khodrobar/, /services/, /services/expert-flatbed/, /pricing/, /estimate/ all audited, no issue found. One implemented fix: shargh-tehran + shomal-tehran hub `localFaqs` enriched 1->5 (commit `9d4cb41`).
- **Workstream B (Karaj distinction, Decision 4):** DONE. `/routes/tehran-karaj/` FAQs sharpened toward relocation/dealer-delivery intent (commit `3aa0cfd`); reciprocal, intent-distinct linking added between `/routes/tehran-karaj/` and `/coverage/karaj/` (commit `d29d2b8`). Acceptance check (title+H1+first paragraph alone distinguishes the two pages) met on re-read.
- **Workstream C (dealer-delivery/inspection 3-page cluster, Decision 6):** DONE. `/khodrobar/tahvil-khodro-sefr-nemayandegi/` had inspection-service language removed, contextual link to `/expert/dealer-delivery/` added (commit `f6af50a`). `/expert/dealer-delivery/` tightened to in-city-only scope, reciprocal contextual link to `/expert/dealer-to-home/` added (commit `602f602`). `/expert/dealer-to-home/` itself re-read after both fixes: already reads unambiguously intercity ("خریدهاید از شهر دیگری", "بارنامهی رسمی در مسیر بینشهری"), already carries `dealer-delivery` in its own `relatedSlugs` (added by commit `602f602`) — audited, no further change needed. All three pages now read as distinct on title+audience+first-paragraph alone.
- **Workstream D (other local coverage, south Tehran, Pardis/Bumehen protection, Decision 7):** DONE.
  - `jonub-tehran` hub `localFaqs` enriched 1->5, matching gharb/shargh/shomal hub depth (commit `56cc6a4`).
  - `content/neighborhoods/jonub.ts` re-examined against all three comparators at the *entry* level (not just file-level): gharb.ts and shargh.ts each have 3 neighborhood entries x 3 scenarios x 3 FAQs; shomal.ts has 5 entries x 3 scenarios x 3 FAQs each; jonub.ts has 1 entry x 3 scenarios x 3 FAQs. **Finding:** jonub.ts's one existing entry (`yaftabad-azadegan`) is already at full per-entry depth parity with every comparator entry — the gap is purely in *entry count* (how many distinct named sub-areas are documented), not content quality. Per Decision 7, this is treated as the resolved business reality (south Tehran coverage is operationally comparable; the asymmetry is in documentation count), and per the explicit guardrail against mass-producing near-duplicate neighborhood pages, **no new neighborhood entry was created**. No action taken beyond the hub-level FAQ fix already committed.
  - Pardis/Bumehen (`pardis-boomehen` entry in `content/cities.ts`): re-confirmed untouched this session — full landmarks/scenario/FAQ set intact, not thinned, not deprioritized.
- **Workstream E (intercity/informational pages):** NOT STARTED — deliberately deferred. This is the explicitly lowest-priority workstream ("touch minimally, protect existing organic value"); by the point Workstreams A-D were complete, the remaining session budget was prioritized toward documentation (implementation log, `seo-progress.md` update) over a rushed, un-auditable pass on pages with existing organic traction. **No regression risk**: nothing in E was touched, so no existing value was put at risk. Recommended as the first item for a follow-up session (see `seo-work/phase-04-implementation-log.md` "Next action").

## Session 2 addendum (2026-12-29) — Workstream E executed per owner Decision 5 (RUN NOW)

- **Blog near-duplicate cluster (`seo-work/phase-02-strategy.md` §3.4):** re-investigated directly against live source.
  - 3.4a (`cheklist-tahvil-khodro` vs `checklist-tahvil-khodro-be-khodrobar`): [VERIFIED] already genuinely differentiated (pre-purchase vs pre-shipment checklists) — no change needed.
  - 3.4b (4 identified "همراه با کارشناس" posts): [VERIFIED for these 4] each answers a distinct question; no shared FAQ/paragraph text found. **[LIMITATION]** 2 further posts Phase 2 referenced in the same topic family without naming them were not individually re-identified/re-read this session — carried forward as a named follow-up item in `seo-work/phase-04-final-validation.md`, not silently dropped.
  - 3.4c (`hazine-kafi-khodrobar` vs `/pricing/`): [VERIFIED] compliant — price components explained in words only, zero hardcoded price literals.
- **Intercity route pages (`content/routes.ts`, all 11 entries):** each targets a distinct destination by construction. `tehran-karaj` vs `/coverage/karaj/` was already resolved in Workstream B (commits `3aa0cfd`, `d29d2b8`); re-confirmed intact. `tehran-shomal` found to lack `faqs`/`whyFlatbed` present on its siblings — a content-depth gap, not duplication/cannibalization, therefore outside this workstream's mandate; left unchanged, logged for a future pass.
- **Outcome: no code change required.** The cluster was either already resolved (1 pair, Workstream B) or found non-duplicative on direct re-read (the other identified items) — a valid completion of "resolve the cluster," not a skip. `node scripts/seo-audit.mjs` re-run after: 107 routes, 0 ERROR / 0 WARN, unchanged.
- **Workstream E status: DONE (reviewed; no change needed on the items identified).** The 2-post identification gap from 3.4b is the one open item carried to `seo-work/phase-04-final-validation.md`.
