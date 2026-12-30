# Phase 8 — KPI Framework, Measurement-Gap Register, and Recommended Next Actions

**Companion to:** `seo-work/phase-08-measurement-audit.md`. Every gap below cites the audit finding it comes from.

## 1. KPI definitions — by business-outcome area requested this session

| Area | KPI | Current data source | Status |
|---|---|---|---|
| Organic search | Clicks, impressions, CTR, average position | Google Search Console (external) | **[HISTORICAL] only** — Section 4's 28-day snapshot; GSC access still blocked (audit §1.7). No current figure exists to report. |
| Commercial landing-page performance | Per-page clicks/impressions/CTR/position | Google Search Console (external); no page-level breakdown exists in the internal system (audit Finding M6) | **[HISTORICAL] only**, same blocker as above; internal analytics cannot substitute for this even once estimate-funnel events are wired, because `path` is never stored server-side today. |
| Qualified inquiries | A real contact attempt that reached the business | Saved `LeadRecord` (`lead` event — ground truth, ✅ measurable today) + manually-judged `call`/`whatsapp` clicks (❌ NOT measurable — a click is not a qualified inquiry) | **Partially measurable.** Only the saved-form count is a real inquiry count. Per this session's explicit instruction, a `call`/`whatsapp` **click** is never reported as a qualified inquiry — it is an attempt indicator only. |
| Phone / WhatsApp conversion attempts | Click-through count on call/WhatsApp CTAs | `call` / `whatsapp` KV counters, per source/day | **Measurable today**, labeled explicitly as *attempts*, not completed calls/chats (matches the dashboard's own existing disclosure text). |
| Estimate submissions | Funnel: estimate started → priced → quote requested | `estimate-start` / `estimate-done` / `quote-request` — allowed server-side, **never fired client-side** (Finding M1) and **not in the dashboard's event allowlist** even if fired (Finding M5/M1 extension) | **Not measurable today.** Two separate fixes are needed before this KPI can exist, both deferred — see §3. |
| Confirmed orders | A booking that actually happened | No field anywhere in `LeadRecord` or the KV schema records an order outcome | **Not measurable at all, by design today.** This requires a new, owner-approved data field/process, not a reporting change — see §3. |

## 2. Reporting framework (per Section 15's recommended cadence)

Propose a recurring report, **weekly during active work, monthly once stable** (per Section 15), using this shape for every row:

| Metric | Measurement window | [VERIFIED] current value | [HISTORICAL] baseline (Section 4) | Change | Notes / limitations |
|---|---|---|---|---|---|

- Every report **states its measurement window explicitly** and never computes a "change" cell until a current, VERIFIED value actually exists for that window — per Section 15's acceptance criteria, no impact claim before GSC/live access is restored.
- Click-count rows (call, WhatsApp, lead-submit, pageview) may be reported from the internal dashboard today, explicitly labeled as approximate, KV-sourced, and not deduplicated by unique visitor (matching the dashboard's own UI disclosure).
- Lead-count rows (`lead`) may be reported today as a real, ground-truth figure (ok to label **[VERIFIED]**, source-level).
- Organic/search rows (clicks, impressions, CTR, position) and any page-level figure stay **[HISTORICAL]** until GSC/Searchata access is restored — this report template must not silently upgrade them.

## 3. Measurement-gap register (consolidated — Phase 6 + Phase 8 findings)

| # | Gap | Origin | Business impact if closed | Implementation risk |
|---|---|---|---|---|
| G1 | `estimate-start`/`estimate-done`/`quote-request` never fired client-side | Phase 6 Finding M1 | High — makes the estimate funnel visible for the first time | Medium — touches shared `useEstimatorState.ts` hook + 2 display components; needs staging validation |
| G2 | Per-placement `detail` not persisted server-side | Phase 6 Finding M3 | Medium — answers *which CTA placement* drives clicks | Medium — 3-file KV-schema-shaping change |
| G3 | `lead-submit` missing from per-source/per-day tables (only in summary cards) | Phase 8 Finding M5 | Low-medium — refines G1's eventual value; without this, channel/day-level attempt-vs-completion comparison stays impossible even after G1 ships | Low — same file (`LeadsAdmin.tsx`), additive columns, same pattern already used for the existing columns |
| G4 | No page/path-level breakdown in internal analytics (`path` sent, never stored) | Phase 8 Finding M6 | Low priority — GSC (G7) answers this more directly and more completely once restored | Medium — would require a new KV key dimension; not recommended as a duplicate effort while G7 remains the better fix |
| G5 | Admin dashboard query capped at 60 days vs. 400-day KV retention | Phase 8 Finding M7 | Medium — unlocks ~11-13 months of already-collected trend data with zero new tracking | Low — raise `MAX_DAYS` and the UI's day-selector options; no schema change |
| G6 | No "qualified inquiry" or "confirmed order" outcome field anywhere in the system | Phase 8 audit §1.4/§1 KPI table | High — this is the business's actual success measure (Section 2) and it cannot be reported today | Requires an owner decision on process/field design before any code is written — explicitly not scoped or implemented this session |
| G7 | GSC/Searchata connector plan inactive; Section 4 baseline never refreshed | Phase 1 §1, re-confirmed every phase since including this one | Highest — unlocks real clicks/impressions/CTR/position/page-performance project-wide | None (external, not a code change) — owner/plan action only |
| G8 | Live KV counter values, live Core Web Vitals, live mobile-device rendering unreachable from this execution environment | Phase 1 §1, re-confirmed | N/A — blocks verifying any of the above numbers live | None (environment/network, not a code change) |

## 4. Recommended next actions — prioritized by business impact vs. implementation risk

1. **(Highest impact, zero code risk)** Reactivate the Searchata/GSC connector plan (G7) — the single highest-value action available; it is external and requires no code change, no staging validation, and no approval beyond the plan renewal itself.
2. **(High impact, process-only, zero code risk)** Business owner defines what "qualified inquiry" and "confirmed order" should mean operationally (G6) — e.g., a simple status field on saved leads (contacted/booked/lost) — so a future session has an owner-approved spec to implement against, rather than guessing. **Not implemented this session.**
3. **(Medium impact, low risk)** Raise the admin dashboard's day-range cap to use the already-retained 400 days of KV data (G5) — small, additive, no schema change; good candidate for a quick, low-risk follow-up once approved.
4. **(High impact once G7/G6 land, medium risk)** Staging-validated session to wire G1 (M1) and extend G3 (lead-submit table columns) together, so the estimate funnel is visible both in aggregate and by source/day from day one.
5. **(Medium impact, medium risk)** G2/M3 — persist the per-placement `detail` field.
6. **(Low priority, likely superseded by G7)** G4 — internal page-level analytics; do not pursue unless GSC access turns out to remain blocked long-term.

All six items above are **recommendations only** — none were implemented, and no analytics architecture, pricing, or business-logic change was made this session, per this session's explicit instruction.
