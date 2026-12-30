# Phase 9 — Ongoing Operations, Maintenance, Knowledge Transfer, and Handover

**Project:** Sirvan Vehicle Transport — https://sirvankhodrobar.ir/
**Spec:** `seo-audit.md`, Section 16 ("PHASE 9 — ONGOING OPERATIONS, MAINTENANCE, KNOWLEDGE TRANSFER, AND HANDOVER")
**Session date:** 2026-12-29. **Branch:** `seo/phase6-cro` (continued, not re-cut) @ HEAD `c3aa3974d5a608fd67d02db36c9cf9c8a63cc4ba`, unchanged this session. `main` untouched. **No source/code file is changed by this phase** — documentation and process design only, per this session's explicit instruction and guardrails.
**Owner-approved inputs this session:** Qualified Inquiry and Confirmed Order operational definitions (quoted verbatim in `seo-work/phase-09-measurement-schedule.md` §1).

## 0. Evidence classification key
- **[VERIFIED]** — confirmed directly this session (source read, git output).
- **[HISTORICAL]** — carried from an earlier phase doc, not re-checked.
- **[OWNER-REPORTED]** — stated by the business owner; not independently verifiable from the repository.
- **[NOT AVAILABLE]** — required for this phase's own acceptance criteria but not obtainable from this repository or this session; owner input required, not fabricated.

## 1. Required inputs and access — status (Section 16)

| Required input | Status |
|---|---|
| Everything accumulated in Phases 1-8 | **[VERIFIED]** — all 19 Phase 1-8 documents present in `seo-work/`, reviewed this session (see list in `seo-progress.md`). |
| Confirmed, current access credentials list (CMS, hosting, domain registrar, Search Console, analytics, GBP) | **[NOT AVAILABLE]**. No credential, account-ownership, or hosting/backup detail has been supplied to this project in any phase to date. This is the same gap already logged in `seo-audit.md` Section 19 ("Confirm current CMS/hosting access, backup frequency, and who owns the domain and hosting account") — still open. This phase cannot invent or assume any of these facts; see §5 and §6 below. |

## 2. Recurring maintenance calendar (Section 16 tasks, with owner/cadence columns added this session)

| Task | Cadence | Data source needed | Current status | Owner |
|---|---|---|---|---|
| Re-crawl for broken links, redirect errors, indexability regressions, sitemap/robots.txt errors | Monthly | Site crawl (`scripts/seo-audit.mjs` or equivalent) | Tooling exists in-repo (Phase 1/3); last run baseline is [HISTORICAL] | **TBD — owner to assign** |
| Re-check Core Web Vitals, mobile usability | Monthly | PageSpeed Insights / CrUX (external) | **[NOT AVAILABLE]** — no live network access from this environment, logged since Phase 1 §1 | TBD |
| Review clicks, impressions, CTR, avg. position per priority area | Weekly (active) / Monthly (stable) | Google Search Console via Searchata | **Blocked** — Searchata plan inactive (G7); Section 4 baseline still [HISTORICAL] | TBD |
| Review priority pages for outdated claims, stale pricing, service-area accuracy | Quarterly | Manual review against `config/site.ts` / `content/*.ts` + owner confirmation | Can start today; **pricing/service-area confirmation itself is [NOT AVAILABLE]** — Section 19 Q1/Q2 open | TBD |
| Review GBP for new reviews/Q&A/listing accuracy | Monthly | Google Business Profile | **Not applicable yet** — no GBP exists (Phase 5 §4, [OWNER-REPORTED]) | TBD |
| Verify click-to-call, forms, and conversion tracking still fire correctly | Monthly | Same checks as Phase 7 | Can run today using the existing Phase 7 validation method; no blocker | TBD |
| Produce the Phase 8-style report | Monthly once stable | Internal KV dashboard + GSC (once restored) | See `seo-work/phase-09-measurement-schedule.md` | TBD |

**All "Owner" cells are intentionally unfilled** — assigning a named person is a business decision this project cannot make unilaterally; it is carried into the owner-decision register (`seo-work/phase-09-owner-decision-register.md`).

## 3. Change log and documentation

- **[VERIFIED]** A documented history already exists, split across per-phase files: `seo-work/phase-0{1..8}-*.md` and three `*-implementation-log.md` files recording actual commits (Phase 3/4/5/6). This is the de facto change log today.
- **Recommendation, not implemented this session:** consolidate future changes into a single running `seo-work/CHANGELOG.md` (date, change, evidence, result, linked commit) so future sessions don't need to search multiple phase files. This is a documentation convention, not a code or pricing change, but is still logged here as a recommendation pending owner sign-off on the convention, consistent with this session's "documentation only" scope.

## 4. Access and ownership handover record

| Item | Status |
|---|---|
| CMS / site codebase | **[VERIFIED]** Git repository, branch `seo/phase6-cro` off `main`; GitHub/remote host not confirmed from local clone alone. |
| Hosting | **[HISTORICAL]** Cloudflare Pages (inferred from `functions/api/*` Pages Functions and `PRICING_KV` binding usage throughout the codebase) — account ownership, plan tier, and admin-access list **[NOT AVAILABLE]**. |
| Domain registrar | **[NOT AVAILABLE]** — not discoverable from source. |
| KV namespace (`PRICING_KV`) | **[VERIFIED, informational]** Bound via the Cloudflare Pages dashboard; no `wrangler.toml`/`.json` in-repo, so namespace identity/region/quota is **[NOT AVAILABLE]** from source (Phase 8 Finding M8). |
| Search Console / Bing Webmaster | **[NOT AVAILABLE]** — access routed through the Searchata connector, currently inactive (G7). |
| Google Business Profile | **Not applicable** — none exists today (Phase 5 §4). |
| Analytics (beyond the internal KV dashboard) | **[NOT AVAILABLE]** — none other than the first-party system audited in Phase 8 was found in this repository. |

This table is the honest current state, not a completed handover — it cannot be, because the underlying facts were never supplied to this project. It is carried into the owner-decision register as a standing open item.

## 5. Recovery and rollback procedures

- **[VERIFIED]** Code-level rollback: this project consistently uses feature branches (`seo/phase5-local-seo-gbp`, `seo/phase6-cro`, etc.) with an explicit, owner-authorized merge/integration-audit step before reaching `main` (`seo-work/pre-merge-integration-audit.md`). A `git revert`/branch-discard rollback is therefore always available for any change this project itself made, and has not needed to be exercised yet (no merges performed Phases 5-9).
- **[NOT AVAILABLE]**: live-site backup frequency/retention, and the Cloudflare Pages deployment-rollback procedure (e.g., "roll back to previous deployment" in the Pages dashboard) — both require dashboard access this session does not have and the owner has not described. This is Section 16's own required deliverable ("a verified rollback procedure document") and it **cannot be marked verified** until the owner either performs it once or describes the steps.

## 6. 90-day operating roadmap

See the dedicated deliverable: `seo-work/phase-09-90day-roadmap.md` (Days 1-30 / 31-60 / 61-90, dated against this session's actual calendar date, re-prioritized Tehran-first/Karaj-second per this session's explicit instruction).

## 7. Acceptance criteria mapping (Section 16)

| Acceptance criterion | Status |
|---|---|
| Every recurring task has an owner and a cadence | **Partially met** — cadences are defined (§2); named owners are explicitly left to the business owner to assign, not assumed. |
| Business owner (or successor) can locate credentials, change log, and rollback procedure without the original agent | **Not met.** Credentials/access list and a verified rollback procedure are [NOT AVAILABLE] (§4, §5) — this is an open blocker, not a silent gap. |
| The 90-day roadmap is dated and tied to real calendar dates once handed over | **Met** — see `seo-work/phase-09-90day-roadmap.md`. |

## 8. Approval requirement (Section 16, binding)

> "The business owner must confirm receipt and understanding of the access/credentials handover and the rollback procedure before this phase is marked complete."

**This condition is not yet satisfiable**, because the underlying credentials/access facts have never been supplied to this project (§1, §4). Phase 9 is therefore recorded in `seo-progress.md` as **complete at the documentation/process-design level**, with final sign-off **explicitly pending** the owner supplying §4's access list and confirming the rollback procedure. This is not a change to the Section 16 acceptance bar — it is a true report of where that bar currently stands.
