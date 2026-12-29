# Pre-Merge Integration Audit — `seo/phase3-technical-fixes` + `seo/phase4-content-architecture` → `main`

**Run date:** 2026-12-29
**Scope:** Read-only audit. No merge, push, deploy, or Phase 5 work authorized or performed. All three branches (`main`, `seo/phase3-technical-fixes`, `seo/phase4-content-architecture`) are preserved exactly as found.

## 0. Evidence classification key
(same convention as Phases 1-4)
- **[VERIFIED]** — confirmed directly this session (source read, git command, script run, reproducible evidence).
- **[HISTORICAL]** — carried from an earlier phase doc, not re-checked.
- **[ESTIMATE]** — a reasoned approximation, not a direct measurement.
- **[HYPOTHESIS]** — a plausible but unconfirmed inference.
- **[LIMITATION]** — access/tooling/evidence gap; documented, not resolved.

---

## 1. Repository state

**Current branch / HEAD [VERIFIED]:** `seo/phase4-content-architecture` @ `43a6b62e14c4b84c3a42be1bcc07fbf5205caedd`.

**Branch head SHAs [VERIFIED, `git rev-parse`]:**
| Branch | HEAD SHA |
|---|---|
| `main` | `3157cdd969590b3d59d70185811f6f945c38cbaa` |
| `seo/phase3-technical-fixes` | `2ff124fbfd76f52030bd7ca68dd0db5419030ea7` |
| `seo/phase4-content-architecture` | `43a6b62e14c4b84c3a42be1bcc07fbf5205caedd` |

**Working tree status [VERIFIED, `git status --short`]:** 3 untracked files, none tracked/modified: `1000054500.jpg`, `1000054501.jpg`, `docs/article-image-prompts.md`. These are pre-existing and unrelated to Phase 3/Phase 4/this audit — Phase 4's own `seo-work/phase-04-implementation-log.md` (Session 2 header) already documents them as "left untouched and unstaged throughout" prior work. They were not created, modified, or touched by this audit.

---

## 2. Branch dependency verification

**Merge-base evidence [VERIFIED, `git merge-base`]:**
| Pair | Merge base | Interpretation |
|---|---|---|
| `main` ↔ `phase3` | `3157cdd...` (= `main` HEAD) | `phase3` branched directly from `main`'s current HEAD; `main` is a strict ancestor of `phase3`. |
| `main` ↔ `phase4` | `3157cdd...` (= `main` HEAD) | `main` is also a strict ancestor of `phase4` (as expected, since `phase4` descends from `phase3`). |
| `phase3` ↔ `phase4` | `2ff124f...` (= `phase3` HEAD) | `phase3` is a strict ancestor of `phase4` — `phase4` contains **every** `phase3` commit in its ancestry. |

**Conclusion: [VERIFIED]** The three branches form one strictly linear chain:

```
main (3157cdd) → phase3 (+2 commits: 51027f1, 2ff124f) → phase4 (+11 commits: 9d4cb41 … 43a6b62)
```

There is **no divergence** anywhere in this chain — `main` has not moved since `phase3` was cut, and `phase3` has not moved since `phase4` was cut. `phase4` was developed on top of `phase3`, not independently from `main`; its only relationship to `main` is transitive, through `phase3`.

**Commits unique to `phase3` (on top of `main`) [VERIFIED, `git log`]:** `51027f1` (seo-audit.mjs slug-regex fix), `2ff124f` (Phase 3 docs).

**Commits unique to `phase4` (on top of `phase3`) [VERIFIED, `git log`]:** `9d4cb41`, `3aa0cfd`, `d29d2b8`, `f6af50a`, `602f602`, `56cc6a4`, `d4ee6af`, `068711d`, `4893b92`, `6cc6cd7`, `43a6b62` (11 commits — 6 content, 1 doc, 1 doc-addendum, 1 content (Eslamshahr fix), 1 session-2 doc, 1 final-report doc).

**Single merge vs. sequential merge — answered with evidence, not assumed:** Because the chain is strictly linear with no divergence, merging `phase4` alone into `main` (fast-forward) is **mathematically identical** to merging `phase3` into `main` and then `phase4` into `main` — `phase4`'s tree already equals the tree that a two-step merge would produce, because `phase4`'s ancestry already passes through every commit `phase3` has and every commit `main` has. This was not just reasoned but **directly tested** (Section 5 below): merging `phase3` then `phase4` into a disposable branch cut from `main` fast-forwarded twice and landed on exactly `phase4`'s own SHA (`43a6b62`). A single `git merge --ff-only seo/phase4-content-architecture` into `main` achieves the same end state in one step.

**Changes absent from one branch but present in the other:** None in the "orphaned work" sense — `phase3`'s 2 commits are a strict subset of `phase4`'s ancestry (every `phase3` commit is also in `phase4`). There is no content on `phase3` that is missing from `phase4`, and no content on `phase4` that conflicts with or reverts anything from `phase3` (see Section 3).

**Conflict likelihood if merged into `main` now:** Zero, confirmed by direct test, not estimated — see Section 5. `main`'s HEAD has not moved since `phase3` was branched, so there is no new upstream commit on `main` to conflict with either branch.

---

## 3. Integration risk assessment

**Full diff, `main` → `phase4` (includes `phase3`) [VERIFIED, `git diff --stat 3157cdd..43a6b62`]:** 19 files changed, 2508 insertions(+), 33 deletions(-):

| File | Changed by | Nature |
|---|---|---|
| `scripts/seo-audit.mjs` | phase3 | slug-regex fix (dev tooling only) |
| `app/expert/[slug]/page.tsx` | phase4 | renders optional `contextLinks` block |
| `app/khodrobar/[segment]/page.tsx` | phase4 | renders optional `contextLinks` block |
| `content/cities.ts` | phase4 | FAQ enrichment, 4 hubs |
| `content/expert/landings.ts` | phase4 | copy edit + `contextLinks` field + `relatedSlugs` edit |
| `content/routes.ts` | phase4 | `tehran-karaj` copy/FAQ edit + `contextLinks` field |
| `content/segments.ts` | phase4 | copy edit + `contextLinks` field |
| `seo-progress.md`, `seo-audit.md`, 10 `seo-work/*.md` files | both | documentation only |

**Technical SEO regressions — [VERIFIED] none.** `node scripts/seo-audit.mjs` on the merged test state (Section 5) reports the same baseline both `phase3` and `phase4` each independently reported throughout their own sessions: **107 routes (17 static + 92 data-driven), 0 ERROR, 0 WARN.**

**Phase 3 fixes reverted/weakened by Phase 4 — [VERIFIED] none.** `phase3` touched exactly one file, `scripts/seo-audit.mjs`. `phase4` never touches that file (absent from `phase4`'s own diff — see §2 of this report). No overlap, so no possibility of Phase 4 silently undoing Phase 3's regex fix.

**Content vs. technical-implementation conflicts (e.g. `lib/seo.ts` assumptions) — [VERIFIED] none.** `lib/seo.ts` does not appear anywhere in the 19-file changed list for either branch. `canonicalPath()`/`pageMetadata()` (the functions Phase 3 verified) are untouched.

**Canonical / sitemap / robots / metadata / redirect conflicts — [VERIFIED] none.** None of `lib/seo.ts`, `lib/schema.ts`, `app/sitemap.ts`, `app/robots.ts`, `public/_redirects`, `next.config.mjs` appear in either branch's diff against `main`.

**Pricing value or pricing-config change anywhere in either branch's diff vs. `main` — [VERIFIED] none, confirmed explicitly.** A targeted scan of the code/content diff (`git diff 3157cdd..43a6b62 -- content/ app/ scripts/`) for any digit-plus-"تومان" pattern returned zero matches. No file under `pricing/`, and not `lib/price-faqs.ts`, appears in the changed-file list. The only pricing-adjacent diff lines are prose referring readers to the *online estimator* or *the price table* (e.g. "نرخ شب طبق جدول قیمتها اعمال...", "بازهٔ قیمت را میتوانید همین الان با برآوردگر آنلاین سایت ببینید") — none state a number. Notably, the old `content/segments.ts` FAQ ("هزینه کارشناسی یک مبلغ ثابت است...") already had no literal figure before Phase 4 touched it, and Phase 4's replacement text is equally number-free.
 - **[LIMITATION / pre-existing, not introduced by either branch]:** `content/articles/tahvil-khodro-sefr-nemayandegi.ts` (a blog post, slug `tahvil-khodro-sefr-az-nemayandegi`) **does** contain a literal price figure ("هزینه کارشناسی یک مبلغ ثابت ۳٬۵۰۰٬۰۰۰ تومانی است"). This file is **not** in either branch's diff against `main` (confirmed by the diff --stat above) — it already existed on `main` unchanged, before Phase 3 or Phase 4. It is out of scope for "does either branch change pricing" (the answer to that exact question is no), but is flagged here as a pre-existing fact worth the owner's attention in a future content pass, since it sits in a different place (and names a different number) than the owner-confirmed base prices in `seo-audit.md` §5.

**URL creation, deletion, merge, or redirect anywhere in either branch's diff — [VERIFIED] none, confirmed explicitly.** A targeted scan of the code/content diff for any added/removed/changed `slug:` key returned zero matches. No routing file (`app/sitemap.ts`, `app/robots.ts`, `public/_redirects`, any `page.tsx` route file beyond the two template files that only render an optional new paragraph) is touched.

**Unexpected/unapproved changes to business claims — [VERIFIED against Phase 4's own docs, not independently re-derived].** Phase 4 did introduce new assertions (invoice/chassis-number matching before loading; a "most common request types" claim on `/routes/tehran-karaj/`; soft rim straps as equipment; 5 new FAQs on `eslamshahr-shahriar`). All of these are recorded in `seo-work/phase-04-owner-review.md` and `seo-work/phase-04-final-validation.md` §4 as **Decisions 1–4, owner APPROVED**, each re-read in its current page context and confirmed to carry no percentage, guarantee, or universal-applicability claim beyond the approved scope. This audit did not re-derive owner approval from first principles — it is relying on the prior sessions' own documented approvals, which is consistent with the task's "already acted on" framing. No *additional*, previously-undocumented business claim was found in the diff beyond what Phase 4's own docs already disclose.

**Broken internal links introduced by either branch — [VERIFIED] none.** `scripts/seo-audit.mjs`'s `link-broken`/`orphan` checks ran against the full merged 107-route set in Section 5 and reported 0 ERROR / 0 WARN.

**Duplicate or conflicting metadata (titles/descriptions) introduced by either branch — [VERIFIED, with a carried-forward tooling caveat].** The audit script's duplicate-title/description check reported 0 ERROR/0 WARN on the merged state. However, per Phase 3's own finding (`seo-work/phase-03-technical-audit.md` §3, not resolved this session and not re-opened here — a pre-existing, documented tooling gap), that check only scans literal strings in `app/**/page.tsx` and has **never** covered the 92 data-driven routes' real `generateMetadata()` output — including every page either `phase3` or `phase4` touched. Direct reads of the changed `content/*.ts` entries (Section 3 diffs above) show each touched page kept a distinct `title`/`metaTitle`/`metaDescription` (no two touched entries share text) — a manual spot-check, not a substitute for the deferred tooling fix. **[LIMITATION, carried from Phase 3, not newly introduced.]**

---

## 4. Outstanding content follow-ups

### 4a. The two unidentified "همراه با کارشناس" blog posts

`seo-work/phase-02-strategy.md` §3.4 named 4 posts explicitly and said "plus two more in the same topic family": `chera-ghabl-az-tahvil-karshenasi`, `mazaya-haml-khodro-hamrah-karshenas`, `khodro-ra-ghabl-az-haml-karshenasi-konim`, `tafavot-karshenasi-sefr-va-karkarde`. `seo-work/phase-04-final-validation.md` §6/§11 confirms these 2 were never individually named or re-read in any phase.

**Search performed this session [VERIFIED]:**
- Grepped `karshenas` (Latin transliteration) across every file in `content/`: the only blog-post files matching are the 4 already named above. No fifth or sixth slug containing "karshenas" exists anywhere in the codebase.
- Grepped the Persian word `کارشناس` across all 23 files in `content/articles/`: 11 files mention it, but most only in passing (e.g. recommending an inspection, or an external link to an unrelated inspection-service website) — not as a dedicated "همراه با کارشناس" sub-topic.
- Checked the `relatedService`/`cluster` metadata fields on all 23 article files: all share `relatedService: "khodrobar"` and the generic cluster tag `"کفی خودروبر"` — these fields do not distinguish a "همراه با کارشناس" sub-family from the rest of the site's blog content.
- Checked which article files contain an actual link to `/services/expert-flatbed/` (the page Phase 2 said the whole 6-post cluster "funnels toward"): only 2 of the 4 named posts do so explicitly by that literal href (`khodro-ra-ghabl-az-haml-karshenasi-konim.ts`, `mazaya-haml-khodro-hamrah-karshenas.ts`) — the other 2 named posts don't either, by this literal test, showing the "funnels toward" description was approximate even for the named 4, not a strict rule to pattern-match against.
- Checked `relatedPosts`/cross-link graphs: `tahvil-khodro-sefr-az-nemayandegi` (a separate blog post, cluster `"کفی خودروبر"`, about zero-km dealer delivery combined with expert inspection) is referenced in the `relatedPosts` arrays of 3 of the 4 named cluster posts (`cheklist-tahvil-khodro.ts`, `chera-ghabl-az-tahvil-karshenasi.ts`, `tafavot-karshenasi-sefr-va-karkarde.ts`) and shares their exact theme (pre-delivery expert inspection + flatbed transport). This is the single strongest candidate found for one of the two unnamed posts. **[HYPOTHESIS — plausible, not confirmable from available evidence; Phase 2's own doc never names it as part of the 6, and it carries a different `cluster` label than a literal "همراه با کارشناس" tag would.]**
- One weaker, rejected candidate: `eshtebahat-rayej-tahvil-khodro.ts` contains a single one-directional link to `chera-ghabl-az-tahvil-karshenasi.ts`. This is too thin a connection (one link, one direction, no shared `relatedPosts` entry back) to call it a cluster member rather than an ordinary cross-link.

**Conclusion: [LIMITATION — explicit non-identification, per the task's instruction not to fabricate one.]** Available evidence in the repository identifies **one** plausible candidate (`tahvil-khodro-sefr-az-nemayandegi`) with real, multi-post cross-linking support, but does **not** support confidently naming a second post, nor does it let this audit assert the first candidate as certain. Both of Phase 2's "two more" posts remain unidentified with the evidence available. This does not block the merge: nothing in either branch's diff touches this cluster, and Phase 4 itself already logged this exact gap as a non-blocking follow-up, not a defect.

### 4b. `tehran-shomal` route content-depth gap

**Confirmed still present [VERIFIED by direct read of `content/routes.ts`].** The `tehran-shomal` entry (lines ~122–137) has `slug`, `title`, `destination`, `metaTitle`, `metaDescription`, `distance`, `duration`, `intro`, and `notes` — but **no `faqs` array and no `whyFlatbed` array**, fields every sibling route entry (e.g. `tehran-karaj`, read in full in Section 3's diff above) carries. This matches exactly what `seo-work/phase-02-strategy.md` §4 and `seo-work/phase-04-final-validation.md` §11 already documented; neither Phase 3 nor Phase 4 touched this entry (absent from both branches' diffs against `main`).

**Scope, precisely:** `tehran-shomal` is fully wired into the site's cross-cutting systems — it is in `POPULAR_ROUTE_SLUGS` (gets sitewide footer links), in `ROUTE_TARIFF_CITIES`/`ROUTE_PRICE_NOTES` (has pricing-table integration, no literal price), and in `RELATED_ROUTES` (both as a source and a target of related-route recommendations). The gap is narrowly the two optional on-page content blocks (`faqs`, `whyFlatbed`) that give a route page its depth — not a missing page, not a broken link, not a metadata or indexability defect.

**Risk level: Low.** It is a content-depth/thinness issue, not a duplication, technical, or indexability issue — `scripts/seo-audit.mjs` does not and should not flag it, since `faqs`/`whyFlatbed` are optional content fields, not structurally required ones.

**In scope for this audit: No.** Per the task's explicit instruction, this is characterized only — not fixed. No edit was made to `content/routes.ts`'s `tehran-shomal` entry.

---

## 5. Validation — disposable local test merge

**Test branch:** `seo/pre-merge-test-TEMP`, created from `main` [VERIFIED].

| Step | Result |
|---|---|
| `git checkout -b seo/pre-merge-test-TEMP main` | New branch created at `3157cdd` |
| `git merge seo/phase3-technical-fixes --no-edit` | **Fast-forward**, 0 conflicts, landed at `2ff124f` |
| `git merge seo/phase4-content-architecture --no-edit` | **Fast-forward**, 0 conflicts, landed at `43a6b62` (= `phase4`'s own HEAD exactly) |

No conflict occurred at any step, so no `git merge --abort` was needed.

**Commands run on the merged test state [VERIFIED]:**
| Command | Result |
|---|---|
| `node scripts/seo-audit.mjs` | `107 routes (17 static + 92 data-driven), 0 ERROR, 0 WARN` |
| `npx tsc --noEmit` | Clean — no output, no errors |
| `npm run lint` (`next lint`) | `✔ No ESLint warnings or errors` |

**Other `package.json` scripts considered, not run:** `build` (runs `pricing:snapshot` → `scripts/fetch-live-pricing.mjs`, a live network call — out of scope for a read-only local audit), `pages:deploy`/`kv:*` (deploy/cloud-infra commands — explicitly forbidden by this task), and the `check:pricing` family (`typecheck:pricing`, `test:yadak`, `test:estimator`, `validate:pricing`, `audit:pricing`, and related `test:*` scripts) — not run because neither branch's diff touches any pricing file (confirmed in Section 3), so they would add no incremental evidence to this specific merge-safety question. They remain available for a future, broader regression pass.

**Cleanup [VERIFIED]:**
```
git checkout seo/phase4-content-architecture   # Switched back cleanly
git branch -D seo/pre-merge-test-TEMP          # Deleted branch seo/pre-merge-test-TEMP (was 43a6b62)
```

**Post-cleanup confirmation [VERIFIED]:**
- `git branch` → only `main`, `seo/phase3-technical-fixes`, `seo/phase4-content-architecture` remain; no temporary branch.
- HEAD SHAs re-verified identical to Section 1's pre-task values: `main` = `3157cdd969590b3d59d70185811f6f945c38cbaa`; `phase3` = `2ff124fbfd76f52030bd7ca68dd0db5419030ea7`; `phase4` = `43a6b62e14c4b84c3a42be1bcc07fbf5205caedd`.
- `git status --short --branch` → only the same 3 pre-existing untracked files noted in Section 1, nothing else, until this audit's own two deliverable files were written after this point (see Section 6).

---

## 6. Conclusion and recommendation

### Overall conclusion: **READY_TO_MERGE**

**Basis:** Strictly linear, non-divergent ancestry (Section 2); a real local test merge completed with zero conflicts (Section 5); `seo-audit.mjs`/`tsc`/`lint` all clean on the merged state (Section 5); no pricing, URL, redirect, canonical, sitemap, or robots change in either branch's diff, confirmed by direct scan, not assumption (Section 3); every new business-claim assertion already carries documented owner approval from Phase 4's own records (Section 3). The two open items (Section 4) are both pre-existing, explicitly non-blocking, content-depth/identification gaps that neither branch worsened or touched — not new risks introduced by this merge.

### Recommended merge order and commands (NOT executed by this audit)

Since `phase4` already contains every `phase3` commit and `main` has not diverged, **one fast-forward merge of `phase4` is sufficient** — a separate `phase3` merge step first would reach the identical tree and is not necessary:

```bash
git checkout main
git fetch origin                              # re-confirm main hasn't moved upstream since this audit
git merge --ff-only seo/phase4-content-architecture
git push origin main
```

If the owner prefers an explicit, non-fast-forward merge commit for history-keeping instead of a fast-forward:

```bash
git checkout main
git merge --no-ff seo/phase4-content-architecture -m "Merge seo/phase4-content-architecture (includes seo/phase3-technical-fixes) into main"
git push origin main
```

Either is safe per this audit's evidence; neither was run here. After merging, the owner may optionally delete the now-fully-merged feature branches (`git branch -d seo/phase3-technical-fixes seo/phase4-content-architecture`) — left as the owner's call, not performed by this audit.

### Branch integrity confirmation

- `main`, `seo/phase3-technical-fixes`, and `seo/phase4-content-architecture` are all still at their original HEAD commits (Section 1 values, re-verified in Section 5).
- No temporary branch remains (`seo/pre-merge-test-TEMP` was deleted and confirmed absent).
- No merge, push, or deployment was performed. Phase 5 was not started.
- This audit's only filesystem changes are the two files named in the task: this report (new) and an additive entry in `seo-progress.md` (no other line in that file altered). Neither was committed — both remain uncommitted working-tree changes, alongside the 3 pre-existing, unrelated untracked files noted in Section 1.
