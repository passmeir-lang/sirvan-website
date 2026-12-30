# Phase 7 — Validation / QA Report

**Project:** Sirvan Vehicle Transport — https://sirvankhodrobar.ir/
**Spec:** `seo-audit.md`, Section 14 ("PHASE 7 — VALIDATION AND QUALITY ASSURANCE")
**Run date:** 2026-12-29
**Branch:** `seo/phase6-cro` (continued, not re-cut) @ HEAD `4a1d2e00a2ded6b367541bbb80bd5b44a4b9954a`. `main` untouched.
**Scope:** validate the cumulative source state of Phases 3-6 against `main`; no new CRO implementation; no merge/push/deploy.

## 0. Evidence classification key

- **[VERIFIED]** — confirmed directly this session (source read, test run, script output).
- **[LIMITATION]** — access/tooling gap; documented, not resolved.

## 1. Scope of cumulative change under test (Phases 3-6 vs `main`)

`git diff main...HEAD --stat` (11 files, 564 insertions, 6 deletions):

| File | Phase | Nature |
|---|---|---|
| `components/admin/LeadsAdmin.tsx` | 6 | Admin-only dashboard card (not customer-facing) |
| `content/cities.ts` | 5 | FAQ content only (airport coverage page) |
| `functions/api/event.ts` | 6 | Additive allowlist entry |
| `lib/contact-summary.ts` | 6 | Additive allowlist entry |
| `seo-progress.md`, `seo-work/*.md` (7 files) | 5, 6 | Documentation only |

**[VERIFIED]** No technical-SEO-critical file (`lib/schema.ts`, `app/robots.ts`, `app/sitemap.ts`, `public/_redirects`, any canonical-handling code) appears in this diff — confirmed by a targeted name-only grep returning zero matches. Phases 3-6 made zero changes to the technical-SEO surface Phase 3 originally audited; Phase 7 therefore re-validates that surface against the same baseline, not a changed one.

## 2. QA checklist (Section 14 Exact Tasks) — every item explicitly resolved

| # | Task | Result | Evidence |
|---|---|---|---|
| 1 | Re-crawl; confirm no new broken links/redirect errors/indexability regressions | **PASS (source-level)** | `node scripts/seo-audit.mjs`: 107 routes, 0 ERROR / 0 WARN — covers `link-broken`, `orphan`, `sitemap-admin/slash/missing`, `robots-admin/sitemap`, `headers-admin`, `noindex-conflict`. **[LIMITATION]** no live crawl possible (domain-specific TLS reset, unchanged since Phase 1 §1). |
| 2 | Validate structured data with a schema testing tool | **[LIMITATION]** | No external schema-testing tool (e.g. Rich Results Test) reachable from this environment. Source-level only: `seo-audit.mjs`'s `schema-missing` check (presence of `<JsonLd>`, not schema.org structural validation) — 0 findings; `lib/schema.ts` confirmed unchanged since Phase 3. |
| 3 | Confirm forms submit successfully and leads are actually received | **[LIMITATION], partial source-level PASS** | `functions/api/lead.ts` / `server/leads.ts` (the lead-save path) are absent from the Phase 3-6 diff vs `main` — untouched by any phase including Phase 6. `contact-ux-tests.mts` (77/77 pass) exercises these code paths at the test-harness level. No live production submission was made or could be made this session. |
| 4 | Confirm analytics/conversion tracking still fire correctly | **PASS (source-level)**, **[LIMITATION] (live)** | `contact-ux-tests.mts` 77/77 pass, explicitly covering contact tracking. `functions/api/event.ts` / `lib/contact-summary.ts` re-read directly: the Phase 6 `lead-submit` addition follows the exact same allowlist/array shape as every pre-existing event, no syntax break, no duplicate key. Live KV counter values remain unreachable — cannot confirm a real click increments the live dashboard this session. |
| 5 | Cross-check mobile rendering specifically (Principle E) | **PASS (no new regression risk)**, **[LIMITATION] (live)** | None of Phases 3-6's changes touch any CTA, navigation, or layout component — the only non-doc files changed are an admin-only dashboard card and two server-side allowlists (no UI) plus FAQ text content (no markup change). Phase 6's own audit already confirmed all customer-facing tap targets are ≥44px at the source level; nothing touched those components since. Live-device/viewport confirmation remains blocked, unchanged since Phase 1 §3. |
| 6 | Compare before/after Search Console/analytics (only once enough time has passed) | **Correctly deferred, not attempted** | Per Section 14's own rule against premature impact claims. No Search Console access this session either (Phase 1 §1 limitation, unchanged). Deferred to Phase 8 by design, not an oversight. |

## 3. Automated validation — re-run fresh this session (branch HEAD `4a1d2e0`)

| Check | Command | Result |
|---|---|---|
| Type-check | `npx tsc --noEmit` | Clean — zero errors |
| Contact/UX test suite | `npx tsx scripts/contact-ux-tests.mts` | `PASS 77; FAIL 0` — contact tracking, protected dashboard, pagination, stored forms and mobile UX |
| SEO/route integrity | `node scripts/seo-audit.mjs` | 107 routes (17 static + 92 data-driven), `0 ERROR — 0 WARN` |
| Lint | `npx next lint` | "No ESLint warnings or errors" |

## 4. Phase 6 analytics-change interference check (lead submission / persistence / pricing)

**[VERIFIED]** `functions/api/lead.ts`, `server/leads.ts` (lead persistence) and every pricing-engine file/page (`/pricing/`, `/estimate/` and their components) are **absent from the Phase 3-6 diff vs `main`** — untouched by any phase, including Phase 6. Phase 6's only code change (`74c2d5bd`) is scoped to exactly 3 files (`functions/api/event.ts`, `lib/contact-summary.ts`, `components/admin/LeadsAdmin.tsx`), none of which sit in the lead-save or pricing call path. The new `lead-submit` counter is additive and keyed independently of the `"lead"` event — `functions/api/event.ts` still explicitly rejects a client ever sending the literal event name `"lead"`, preventing double-counting, confirmed unchanged this session. **No interference found.**

## 5. Metadata / canonical / redirects / sitemap / robots / internal links / structured data — consolidated

All covered by `scripts/seo-audit.mjs`'s 0 ERROR / 0 WARN result (§3) except:
- **Redirects** (`public/_redirects`): manually re-read this session — unchanged since Phase 3, exactly 2 active 301s (`/services/khodrobar/` → `/khodrobar/`; `/services/haml-motorsiklet/` → `/services/`), both targets resolve to real indexable pages, no chains/loops. The commented-out `www`→apex rule is unchanged (informational, DNS-dependent, **[LIMITATION]**).
- **Structured data**: `lib/schema.ts` unchanged since Phase 3 (absent from the diff); the audit script's presence-only check found 0 gaps (see task 2 above for the schema-testing-tool limitation).

## 6. Findings by severity

- **ERROR-level regressions found: 0.**
- **WARN-level regressions found: 0.**
- **[LIMITATION], unchanged, carried forward, not newly introduced this session:** live site, live KV analytics, live Core Web Vitals, live mobile-device rendering, and an external schema-testing tool are all unreachable from this execution environment (domain-specific TLS reset; logged in Phase 1 §1 and re-confirmed in every phase since, including this one).

## 7. Rollback record

No regression was found this session; therefore no rollback was necessary or performed.

## 8. Explicitly not done this session (per instruction)

- No new CRO recommendation implemented.
- `estimate-start` / `estimate-done` / `quote-request` (Finding M1) not wired.
- Per-placement `detail` persistence (Finding M3) not implemented.
- No merge, push, or deploy. `main` untouched.
- Two pre-existing untracked files (`1000054500.jpg`, `1000054501.jpg`, `docs/article-image-prompts.md`, dated 2026-12-24/25, unrelated to this or any prior phase) preserved untouched and uncommitted.

## 9. Acceptance criteria (Section 14) — check

- "Every item on the QA checklist is explicitly passed or failed — no item left unchecked" — satisfied, see §2 (every row resolved to PASS and/or [LIMITATION], none left blank).
- "A regression found during QA is rolled back before being left live" — not applicable; no regression was found.
