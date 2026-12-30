# Phase 9 — Open Issues and Owner-Decision Register

Consolidates every unresolved item from `seo-audit.md` Section 19 and Phases 5, 6, and 8. Nothing here is resolved by assumption — matching this session's explicit guardrail.

| # | Item | Origin | Priority | Dependency | Owner action required | Acceptance criteria |
|---|---|---|---|---|---|---|
| 1 | Confirm Tehran flatbed base price (4.5M toman) and Tehran→Karaj base price (12M toman) are still current, and under what conditions each applies | `seo-audit.md` §19 | High (pricing/legal) | None | Written confirmation | Owner confirms in writing; no price text changes until then |
| 2 | Confirm the exact list of genuinely operated service areas beyond Tehran, Karaj, Pardis, Bumehen | `seo-audit.md` §19 | High | None | Written confirmation | Owner-confirmed list; blocks any new area page/claim |
| 3 | GBP service-area-business retry attempt | `seo-audit.md` §19; Phase 5 §4/§2 Q9 | Medium | None (owner's own Google account) | Owner attempts `business.google.com/create` SAB flow, or declines | Outcome reported either way |
| 4 | CMS/hosting/domain/backup ownership and access list | `seo-audit.md` §19 | High — **blocks Phase 9 final sign-off** | None | Owner supplies the access/credentials list | Satisfies Section 16's Approval Requirement |
| 5 | Confirm damaged/non-operational-vehicle transport, and any other service beyond the two primary services, is actually offered | `seo-audit.md` §19 | Medium — feeds the Qualified Inquiry definition ("genuine service currently offered") | None | Written confirmation | Service list confirmed |
| 6 | `config/site.ts` `streetAddress`: Option A (leave empty) vs. Option B (add, schema/verification-only, never displayed) | Phase 5 §4, Open Question 8 | Low-medium | None | Owner decides A or B | Decision recorded; implemented only after approval |
| 7 | Approval to create Divar, Neshan Places, and Balad business profiles under the owner's own accounts | Phase 5 §3, Open Question 10 | Medium-high | None (external, owner verification) | Owner creates accounts using the exact published NAP | Profiles live; URLs added to `lib/schema.ts` `sameAs` |
| 8 | Karaj-specific FAQ facts (breakdown spots, neighborhoods beyond میدان توحید/فردیس, anything locally distinctive) | Phase 5 §5, Open Question 11 | Low-medium | None | Owner supplies facts | FAQ updated without invented claims |
| 9 | Implement Phase 6 Finding M1 (estimate-funnel events) together with Phase 8 Finding M5/Gap G3 (lead-submit table columns) | Phase 6 M1; Phase 8 M5/G3 | High business value | Owner approval to implement (not yet given) | Staging-validated; Phase 7-style re-validation before any merge |
| 10 | Implement Phase 6 Finding M3 / Gap G2 (persist per-placement `detail`) | Phase 6 M3 | Medium | Owner approval to implement | Staging-validated |
| 11 | Gap G5 — raise the admin dashboard's day-range cap from 60 to up to 400 days | Phase 8 M7/G5 | Low risk / medium value | Owner approval (still a deferred code change under this project's guardrails, despite low risk) | Staging-validated; no schema change |
| 12 | Gap G6 — Confirmed Order / Qualified Inquiry data field and workflow | Phase 8 §1 KPI table; this session | High | **Partially resolved this session**: operational definitions now owner-approved (see `seo-work/phase-09-measurement-schedule.md` §1). Still open: where/how this is recorded — a status field on `LeadRecord`? Who sets it (owner, staff, automated)? Via the existing admin dashboard or elsewhere? | Owner approves a specific field/workflow design before any implementation begins |
| 13 | Gap G7 — reactivate the Searchata/GSC connector plan | Phase 1 §1; re-confirmed every phase since | Highest — zero code risk | None | Owner/billing action at `https://searchata.com/upgrade` | GSC data flows again; Section 4 baseline can move from [HISTORICAL] to [VERIFIED] |
| 14 | Gap G4 — page-level internal analytics (`path` storage) | Phase 8 M6/G4 | Low priority, likely superseded by #13 | None | No action requested now | Revisit only if GSC access remains blocked long-term |

**Items 1, 2, 4, 5 are from `seo-audit.md` Section 19 and predate this session** — carried forward unresolved, not newly discovered. **Item 12 is the only item partially advanced this session** (definitions approved; implementation mechanism still open). No other item changed status this session.
