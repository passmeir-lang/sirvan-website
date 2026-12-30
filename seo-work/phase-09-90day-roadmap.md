# Phase 9 — 90-Day Operations Roadmap

**Companion to:** `seo-work/phase-09-operations-handover.md`. Structured per `seo-audit.md` Section 16's Days 1-30/31-60/61-90 framework, dated from this session's actual date (2026-12-29) and re-prioritized per this session's explicit instruction: Tehran first, Karaj second; qualified inquiries and confirmed orders over raw traffic; high-intent organic opportunities; conversion measurement and lead quality; sustainable content/technical maintenance.

**Sequencing basis (not invented this session):** Tehran is already the project's Priority-1 area and Karaj a Priority-2 area in the existing keyword-page map (`seo-work/phase-02-keyword-page-map.md`); Karaj's thin-FAQ content gap is already logged as a deferred Priority-2 item (`seo-work/phase-05-local-seo-strategy.md` §5). This roadmap continues that existing prioritization, it does not introduce a new one.

## Days 1-30 — Dec 29, 2026 → Jan 27, 2027: Stabilize

1. **(Zero code risk, highest value)** Reactivate the Searchata/GSC connector plan (G7) — unlocks real clicks/impressions/CTR/position, Tehran priority pages first.
2. **(Owner decisions — blocking, no code change implied)** Obtain owner answers to the open register (`seo-work/phase-09-owner-decision-register.md`): current pricing validity (Section 19 Q1); full genuine service-area list (Q2); GBP retry decision (Q3); CMS/hosting/domain/backup ownership (Q4); damaged-vehicle/other-service confirmation (Q5); `streetAddress` schema option A/B; Divar/Neshan/Balad citation approval; Karaj-specific FAQ facts; the Confirmed-Order data-field/workflow mechanism (the *definition* is approved; the *mechanism* is not yet).
3. Confirm Phase 7 QA remains clean (already 0 ERROR/0 WARN as of 2026-12-29) — re-run only if any approved change lands this window.
4. Start the monthly reporting cadence now, using only genuinely available data: internal KV click/lead counts, labeled per `seo-work/phase-09-measurement-schedule.md`'s evidence key. No GSC-dependent figure is reported until #1 lands.

## Days 31-60 — Jan 28 → Feb 26, 2027: First full cycle, conditional on Days 1-30 approvals

5. **If GSC reactivated (#1):** produce the first real Phase-8-style report against the Section 4 historical baseline, Tehran priority pages first, Karaj second.
6. **If citations approved:** owner creates Divar/Neshan/Balad profiles under their own accounts (external, their own phone/ID verification — this project prepares exact NAP text only); once any profile is live, add its URL to `lib/schema.ts`'s `sameAs` array as a small, staging-validated, low-risk commit.
7. **If GBP retry approved:** owner attempts the service-area-business flow at `business.google.com/create`; report the outcome either way.
8. **If Karaj facts supplied:** close the Karaj thin-FAQ gap — content-only change, staging-validated, Section 18 guardrails apply if any service-area wording is touched.
9. **If owner approves G5:** raise the admin dashboard's day-range cap from 60 to (up to) 400 days — low risk, additive, no schema change, staging-validated.
10. **If owner approves a Confirmed-Order field/workflow design:** scope (design only, or implement if explicitly authorized at that point) a status field on `LeadRecord` reflecting the now-approved Qualified Inquiry / Confirmed Order definitions. Not started this session — approval of the *definitions* is not approval of the *implementation*.

## Days 61-90 — Feb 27 → Mar 28, 2027: Second cycle, full handover review

11. Second monthly Phase-8-style report; begin comparing Tehran vs. Karaj performance once real GSC data exists, preserving Tehran-first prioritization.
12. Complete at least one full local-SEO/content maintenance cycle: review any live Divar/Neshan/Balad listings for accuracy; confirm the Karaj content fix (if shipped) is holding.
13. Review the full access/credentials/rollback handover package with the business owner and obtain the Section 16 Approval Requirement sign-off — this is the one item that cannot be scheduled with certainty, since it depends entirely on the owner supplying information this project does not have (`seo-work/phase-09-operations-handover.md` §4/§5/§8).
14. Re-run Phase 7-style validation checks as routine maintenance against whatever was actually shipped in Days 1-90, to confirm no regression.

**No date above claims a measured business outcome** (lead volume, conversion rate, ranking change) — every date is a scheduled *activity*, not a projected result, per this session's guardrail against inventing conversion data or unverified claims.
