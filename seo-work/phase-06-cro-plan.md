# Phase 6 — Conversion Rate Optimization (CRO) Plan

**Companion to:** `seo-work/phase-06-cro-audit.md`. Every item below cites the audit section/finding it comes from — none is a generic best practice applied without evidence (Section 13's own rule).

## 1. Implemented this session (low-risk, additive, reversible)

| # | Change | Cites | Risk | Why safe to implement now |
|---|---|---|---|---|
| 1 | Add `"lead-submit"` to `functions/api/event.ts`'s `ALLOWED` set; add it to `lib/contact-summary.ts`'s `CONTACT_EVENTS`/`emptyContactCounts()`; add a 5th dashboard card in `components/admin/LeadsAdmin.tsx` ("تلاش برای ثبت فرم") | Audit Finding M2 | Low | Purely additive (new counter, new card); touches no existing counter, no pricing, no claim, no lead-save path; the click was already being sent by the existing `SourceTracker` listener before this change — the fix only stops the server/dashboard from discarding it. Validated: `tsc --noEmit` clean, `npx tsx scripts/contact-ux-tests.mts` 77/77 pass, `node scripts/seo-audit.mjs` 107/0/0 unchanged, `next lint` clean. |

Full diff and validation evidence: `seo-work/phase-06-implementation-log.md`.

## 2. Recommended, NOT implemented this session — ranked

### 2.1 Reviews / social proof (highest expected impact, per Phase 1 §9 item 3 — unchanged ranking)
**Action needed:** operational, not code — the business owner collects a small number of specific, real customer reviews (names/initials + a concrete detail, not generic praise) and the team then displays them (and, only once real review data exists, adds `Review`/`AggregateRating` schema, per the repo's own already-written policy in `docs/SEO-GSC-CHECKLIST.md`). **This cannot be implemented by this agent in this session** — doing so without real review data would violate Principle D/F (fabricated testimonials), which this project's guardrails and the user's explicit instruction both forbid. No code change is proposed here; flagging for owner action is the correct and complete deliverable for this item.

### 2.2 Wire up `estimate-start` / `estimate-done` / `quote-request` (Audit Finding M1)
**Proposed, scoped change for a dedicated follow-up session:**
- `useEstimatorState.ts`: fire `track("estimate-start")` once per session the first time a visitor picks a service or enters an origin (not on every keystroke — a single `useRef` guard, same pattern already used for `autoOpenedRef`/`routeSeq`).
- `EstimateReceipt.tsx`: fire `track("estimate-done")` once when `estimate` first becomes non-null in the `priced` state for the current origin/destination/service combination.
- `QuoteRequest.tsx`: fire `track("quote-request")` once `submitCallback()` receives `response.ok && data?.ok === true` (mirroring the already-correct "only count a real success" pattern `functions/api/lead.ts` and `EstimateReceipt`'s own phone-callback use).
**Why not now:** touches the shared `useEstimatorState.ts` hook plus two display components; Section 13's Risk ("a CTA or form change can break lead capture if not tested in staging first") and Approval Requirement ("staging validation required") call for this to be its own reviewed change with a staging check this session's environment cannot perform (no live/staging URL reachable — Audit §1). Low complexity, but deliberately deferred rather than rushed.
**Expected benefit once shipped:** for the first time, a real estimate-funnel (start → priced → quote request → call/WhatsApp/lead) becomes visible on the existing dashboard, directly serving this session's "estimate form completion and lead quality" priority.

### 2.3 Persist and surface the per-placement `detail` field (Audit Finding M3)
**Proposed, scoped change for a dedicated follow-up session:**
- `functions/api/event.ts`: read `body.value.detail`; bump a second, clearly-delimited mirror key (e.g. a `~`-delimited suffix, distinct from the existing `|`-delimited campaign-mirror convention so `contact-stats.ts`'s existing campaign-mirror filter does not need to change behavior) alongside the existing `source`-only bump.
- `server/contact-stats.ts`: add a second read pass (or extend the existing one) that surfaces `{event, source, detail, count}` for the new key shape, without changing what the existing `{event, source, count}` shape returns (so `lib/contact-summary.ts`'s existing `summarizeContacts()` keeps working unmodified).
- `components/admin/LeadsAdmin.tsx`: a new, clearly-labelled breakdown table (e.g. "کلیک به تفکیک محل دکمه" — clicks by button placement), additive to the existing cards/table, not replacing them.
**Why not now:** a genuine three-file, KV-schema-shaping change; this audit intentionally stopped at identifying and documenting it rather than shipping an unreviewed schema change with no staging environment to validate against.
**Expected benefit once shipped:** answers "which CTA placement (hero / sticky bar / header / estimator / blog) actually drives calls and WhatsApp clicks," which is not answerable from any data the system collects today, even after items 2.1/2.2 above.

### 2.4 Desktop header WhatsApp entry point (Audit §4, observation only — no Phase 1 citation)
**Not recommended for prioritized action.** This is a real but minor, un-cited-by-Phase-1 observation (desktop users beyond the hero/CtaBand sections see no WhatsApp link in the persistent header/footer). Logged for completeness only, per Section 13's explicit rule that a CRO change must tie to a Phase 1 finding, not a generic best practice. If the owner wants this pursued, it would be a one-component, near-zero-risk addition (mirroring the existing `MobileNav` drawer's WhatsApp link pattern) — but it is not ranked above items 2.1-2.3 without an owner request.

### 2.5 Pricing reconciliation (Audit §6, Phase 1 §7 bullet 6 / §9 item 2 — unchanged, re-flagged not re-opened)
**Not a CRO action.** Requires business-owner confirmation of whether the historical "12M toman Tehran→Karaj" figure is superseded by the current per-km engine or was always an illustrative total for a specific distance. No content or pricing change is proposed by this plan; this item is repeated here only so a reader of the CRO plan alone is not missing it.

## 3. Explicitly rejected — not a recommendation

- **Fabricating reviews, ratings, testimonials, or "X customers served" counters** to close the social-proof gap faster than real data allows. Forbidden by Principle D/F and by the user's explicit instruction; also already correctly refused by the existing codebase and its own documentation.
- **Reducing lead-form required fields further.** Already at the minimum (phone only) on all three forms; no Phase 1 finding supports removing the phone field itself (it is the only way the business can call the lead back).
- **Changing the `tel:`/WhatsApp number, hours, or response-time claims.** Centralized, NAP-consistent, and already corrected once before (Phase 1 §5) for an indefensible claim — no new change is proposed or needed here.
- **Any price or pricing-logic change.** None of the items above require one; Section 5 and the user's explicit instruction both prohibit it without separate approval, which was not sought or given this session.

## 4. Acceptance criteria check (Section 13)

- "Every CRO change cites the friction point it addresses" — the one implemented change (§1) cites Audit Finding M2 directly, both here and in its own commit message. Every recommend-only item above cites either a Phase 1 section/item number or is explicitly marked as not Phase-1-sourced and therefore not actioned.
- "No trust signal, testimonial, or guarantee is fabricated" — confirmed; no trust-signal content was created or altered this session (§2.1 is a recommendation for the owner, not an implementation).
