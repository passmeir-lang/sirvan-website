# Phase 6 — Conversion Rate Optimization (CRO) Implementation Log

**Branch:** `seo/phase6-cro`, cut from `seo/phase5-local-seo-gbp` @ `fef0f45b9f41d377762d865b09f4814275b13bd9` (Phase 5's final commit). `main` untouched by this phase.
**Companion docs:** `seo-work/phase-06-cro-audit.md`, `seo-work/phase-06-cro-plan.md`.

## 1. Change implemented

**Commit `74c2d5bd4f21a9b6fb3a8acae544670d2226ef86`** — feat(analytics): add lead-submit click-attempt counter (Phase 6 CRO measurement fix)

**Cites:** Audit Finding M2 — the `lead-submit` click (fired client-side by the existing `SourceTracker` listener on the estimator's submit button) was being sent to `/api/event` and then silently discarded twice server-side: `functions/api/event.ts`'s `ALLOWED` set did not include it (rewritten to `"other"`), and `lib/contact-summary.ts`'s `CONTACT_EVENTS` allowlist (consumed by the admin dashboard) did not include it either, so it could never have reached `LeadsAdmin.tsx` even if the first gap were fixed alone.

**Files changed (3 files, 12 insertions, 1 deletion):**
- `functions/api/event.ts` (+3) — added `"lead-submit"` to `ALLOWED`.
- `lib/contact-summary.ts` (+3/-1) — added `"lead-submit"` to `CONTACT_EVENTS` and `emptyContactCounts()`.
- `components/admin/LeadsAdmin.tsx` (+7) — new dashboard card, "تلاش برای ثبت فرم" (form-submit attempts), beside the existing "ثبت فرم درخواست" (server-confirmed recorded forms) card.

**Nature of the change:** purely additive new counter. Touches no existing counter, no pricing, no business claim, and not the lead-save path itself (`functions/api/lead.ts`/`server/leads.ts` are unmodified). The click was already being sent before this change; the fix only stops the server/dashboard from throwing it away.

## 2. Validation — independently re-run this session (branch HEAD unchanged at `74c2d5bd`)

| Check | Command | Result |
|---|---|---|
| Type-check | `npx tsc --noEmit` | Clean — zero errors |
| Contact/UX test suite | `npx tsx scripts/contact-ux-tests.mts` | `PASS 77; FAIL 0` — contact tracking, protected dashboard, pagination, stored forms and mobile UX |
| Route/content integrity | `node scripts/seo-audit.mjs` | 107 indexable routes (17 static + 92 data-driven), `0 ERROR — 0 WARN` — unchanged from the Phase 3/4/5 baseline |
| Lint | `npx next lint` | "No ESLint warnings or errors" |

All four results were independently re-executed and observed in this session (not re-asserted from the prior commit message alone), and all four match what that commit message claimed.

## 3. Recommended but NOT implemented this session

Full rationale and scoped proposals for each are in `seo-work/phase-06-cro-plan.md` §2-3. Summary:

| Item | Why not now |
|---|---|
| Reviews / social-proof display | Operational, not code — requires the business owner to collect real reviews first (Principle D/F forbids fabricating them) |
| Wire `estimate-start` / `estimate-done` / `quote-request` events (Finding M1) | Touches the shared `useEstimatorState.ts` hook + 2 display components; Section 13 requires staging validation before a CTA/form-adjacent change, and no staging/live URL is reachable from this environment |
| Persist per-placement `detail` field (Finding M3) | A genuine 3-file KV-schema-shaping change (`functions/api/event.ts`, `server/contact-stats.ts`, `LeadsAdmin.tsx`); scoped and documented, deliberately not shipped unreviewed |
| Desktop header WhatsApp entry point | Real observation, but not cited by any Phase 1 finding — Section 13 requires a Phase 1 citation for an implemented CRO change |
| Pricing reconciliation (12M toman Tehran→Karaj vs. per-km engine) | Not a CRO action; governed by Section 5's owner-confirmation rule, untouched this session |

## 4. Before/after measurement

**[LIMITATION], unresolved, carried from Phase 1 §1:** live KV-stored analytics values and the live site itself remain unreachable from this execution environment (domain-specific TLS reset, re-tested this session — general internet egress works). No before/after click-to-call or form-completion number can be reported. Section 13's "Before/after click-to-call and form-completion observations where measurable" deliverable is therefore not measurable this session; this is stated explicitly rather than estimated or fabricated.

## 5. Acceptance criteria (Section 13) — check

- "Every CRO change cites the friction point it addresses" — satisfied: the one implemented change cites Finding M2, both in its own commit message and here.
- "No trust signal, testimonial, or guarantee is fabricated" — satisfied: no trust-signal, testimonial, or guarantee content was created or altered this session.

## 6. Scope confirmation

- No price or pricing logic changed.
- No URL created, merged, redirected, or deleted.
- No unverified business claim introduced.
- No merge, push, or deployment performed this session. `main` untouched.
- Phase 7 not started.
- Two untracked files in the working tree (`1000054500.jpg`, `1000054501.jpg`, `docs/article-image-prompts.md`, all dated 2026-12-24/25 — before this session) are unrelated to Phase 6 and were left untouched and uncommitted.
