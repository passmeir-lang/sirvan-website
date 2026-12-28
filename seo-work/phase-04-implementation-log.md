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

## Items AWAITING_APPROVAL

None. No page in this session's scope required a new or changed price-adjacent claim, so nothing was marked `AWAITING_APPROVAL` in content.

## Deferred work and reasons

- **Workstream E (intercity/informational pages):** not started. Lowest priority per the owner's stated execution order (A→B→C→D→E); its own guardrail is "touch minimally, protect existing organic value." By the time Workstreams A–D were complete and verified, remaining session budget was spent on required documentation rather than a rushed, under-reviewed pass on pages that already carry organic traction. Deferring carries no regression risk — nothing in E was touched.
- **The other 7 `/services/[slug]/` pages** and the 12 `/coverage/.../[neighborhood]/` pages beyond `jonub.ts`'s comparison: not individually content-audited this session (low cannibalization risk per Phase 2 §2 / already confirmed non-boilerplate in Phase 1 §3). Candidates for a future maintenance pass, not blockers.
- **The duplicate-title/description check gap** for data-driven routes' real `generateMetadata()` output (`seo-work/phase-03-technical-audit.md` §3): a Phase 3 tooling item, not re-opened here; still deferred.

## Files changed this session

- `content/cities.ts` (3 commits: `9d4cb41`, `56cc6a4`, plus review-only reads elsewhere)
- `content/routes.ts` (commits `3aa0cfd`, `d29d2b8`)
- `content/segments.ts` / its `tahvil-khodro-sefr-nemayandegi` rendering usage (commit `f6af50a`)
- `content/expert/landings.ts` and `app/expert/[slug]/page.tsx` (commit `602f602`)
- `seo-work/phase-04-content-audit.md`, `seo-work/phase-04-content-plan.md`, `seo-work/phase-04-implementation-log.md` (new/updated, this documentation pass)
- `seo-progress.md` (updated: Phase 4 row, Phase 4 summary, open-questions resolution notes, next-agent section)

## Next action

Execute Workstream E (intercity/informational pages) per `seo-work/phase-04-content-plan.md`'s plan: spot-check 2–3 of the highest-impression `/routes/[slug]/` pages for clear, low-risk defects only; fix only what is found, otherwise document "audited, protected, no change." Re-run `node scripts/seo-audit.mjs` after. Then re-evaluate Phase 4 against Section 13's acceptance criteria before considering it COMPLETE. Do not begin Phase 5. Do not merge to `main`.
