# Phase 3 — Technical SEO Implementation Log (sirvankhodrobar.ir)

**Branch:** `seo/phase3-technical-fixes` (off `main` @ `3157cdd`; `main` untouched; nothing deployed to production)

This log records every actual code change made during Phase 3, in commit order. It is the companion to `seo-work/phase-03-technical-audit.md`, which records findings/evidence/risk; this file records only what was *implemented*. Findings with no implemented fix (deferred or informational) are **not** repeated here — see the audit doc.

---

## Commit `51027f1` — fix(seo-audit): detect quoted-key BlogPost slugs (103 -> 107 routes)

**Corresponds to:** Audit §2 (route-count discrepancy), mandatory Phase 2 handover item #1.

**File changed:** `scripts/seo-audit.mjs` only. No content, URL, price, or business-copy file touched.

**Change made:**
1. `slugsOf()` regex: `/\bslug:\s*"([^"]+)"/g` → `/\bslug"?:\s*"([^"]+)"/g` — now matches both `slug: "x"` and `"slug": "x"` key styles.
2. The identical pattern inside the `servicesSrc` slug-matching loop received the same fix (2nd occurrence of the old pattern).
3. `seedSlugs` regex over `content/blog.ts`: `/^\s{4}slug:\s*"([^"]+)"/gm` → `/^\s{4}slug"?:\s*"([^"]+)"/gm` — same reasoning, different file's data shape.
4. Added a regression guard immediately after the `articleSlugs` computation: for every file under `content/articles/` (excluding `index.ts`) that matches `/BlogPost(\[\])?\s*=/` but for which `slugsOf()` now returns zero slugs, emit `add("ERROR", "slug-regex-miss", ...)` naming the file — so a *future* new key-writing style fails loudly instead of silently undercounting again.

**How it was applied:** First attempt used the `Edit` helper command with an exact `old_string`; it failed (`String to replace not found in file` — whitespace/formatting mismatch against the real file). Recovered by running an inline Node.js script via `Bash` that read the file into a string and did plain `.split(old).join(new)` replacements (verified occurrence counts: `n1: 2`, `n2: 1`) plus one anchor-based `.replace()` for the larger guard block (verified `anchor found: true`), then wrote the file back and verified `file changed: true`. A typo introduced by that scripted edit (`tehran-guides.tss` in a code comment) was corrected with a follow-up `sed -i 's/tehran-guides.tss/tehran-guides.ts/' scripts/seo-audit.mjs`.

**Verification:**
- `node scripts/seo-audit.mjs` before fix: `مسیرهای قابل ایندکس: 103 (ایستا 17، دادهمحور 88)`, 0 ERROR / 0 WARN.
- `node scripts/seo-audit.mjs` after fix: `مسیرهای قابل ایندکس: 107 (ایستا 17، دادهمحور 92)`, 0 ERROR / 0 WARN — confirms the fix recovers exactly the 4 missing `tehran-guides.ts` posts and triggers no new regression (the guard itself did not fire, since every article file now extracts at least one slug).
- `node scripts/seo-audit.mjs --json`: confirmed `indexable: 107`, `findings: []`.
- `git diff --stat` before commit: only `scripts/seo-audit.mjs` changed.
- `git log --oneline -3` after commit: `51027f1` (this fix) → `3157cdd` → `b80c8dd` (both pre-existing, untouched).
- `git status --short` after commit: working tree clean for tracked files; only pre-existing untracked files remain (`1000054500.jpg`, `1000054501.jpg`, `docs/article-image-prompts.md`, `seo-audit.md`, `seo-progress.md`, `seo-work/`).

**Risk assessment:** Low. Dev-tooling script only; not imported by the Next.js app itself (`app/**` never imports `scripts/seo-audit.mjs`), so this change has zero runtime effect on the built/deployed site. Confirmed no URL, canonical, price, or content file was touched.

**Approval required:** No — tooling-only fix, explicitly within Phase 3's "prepare fixes... document... implement" mandate for verified technical defects, and explicitly not a URL/pricing/content change of the kind requiring owner approval.

**Rollback:** `git revert 51027f1` on this branch if ever needed; `main` was never touched so no production rollback path is implicated.

---

## No other code changes made this session

All other Phase 3 findings documented in `phase-03-technical-audit.md` (§3 duplicate-title coverage gap, §4–§11 verified-clean areas, §12 informational note on stray image files) resulted in **no code change**: either because the audit found the existing implementation already correct (§4–§11), or because the fix is deferred to a follow-up session as a scoped, read-only addition (§3), or because the item is explicitly informational/out-of-scope for Phase 3 (§12). This is intentional — Phase 3's mandate is to fix *verified* technical defects, not to make speculative changes.
