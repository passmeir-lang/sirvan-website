# Phase 9 — Recurring Measurement and Reporting Schedule

**Companion to:** `seo-work/phase-08-measurement-audit.md` and `seo-work/phase-08-kpi-framework.md`. Uses only data sources genuinely available today; does not upgrade any [HISTORICAL] figure to [VERIFIED] without a live check.

## 0. Evidence classification key
(same convention as Phases 1-8) — **[VERIFIED]**, **[HISTORICAL]**, **[ESTIMATE]**, **[HYPOTHESIS]**, **[UNVERIFIED / ACCESS-LIMITED]**.

## 1. Owner-approved operational definitions (binding, this session)

> **Qualified Inquiry:** A request for a genuine service currently offered by Sirvan, with a valid contact method and sufficient information to assess whether the requested service can be fulfilled.
>
> **Confirmed Order:** A service request that has been explicitly confirmed by the customer and accepted by Sirvan. A phone click, WhatsApp click, form submission, or contact attempt alone must never be counted as a confirmed order.

These definitions are now authoritative for every report this schedule produces. They are **definitions**, not yet a **data field** — no part of the current schema (`LeadRecord` or the KV stat counters) automatically applies them (see §2).

## 2. What each definition means for today's actual data

| Term | Can today's system apply this automatically? | What exists today | Gap |
|---|---|---|---|
| Qualified Inquiry | **No — requires manual judgment per saved lead.** A saved `LeadRecord` (`name?, phone, service?, city?, note?, ...`) is the closest proxy: it has a valid contact method (`phone`, already normalized) and the `service`/`city`/`note` fields may contain enough detail to assess fulfillability — but nothing today checks that `service` matches something genuinely offered, or that enough detail was actually given. | The 180-day lead list in the existing admin dashboard (`components/admin/LeadsAdmin.tsx`) already shows phone/service/city/note per lead — an owner/staff member can review that list against the definition manually, today, with zero code change. | No automatic flag; a manual review workflow is a process recommendation, not a measurement that can be reported as a count without that review happening. |
| Confirmed Order | **No — no field exists anywhere in the schema.** | Nothing. `LeadRecord` has no status field (won/lost/contacted/booked), confirmed again in Phase 8 §1.4. | This is Gap **G6**. The definition is now approved; the *field and workflow* to record it (who marks an order confirmed, and where) is a separate, still-open decision — see `seo-work/phase-09-owner-decision-register.md` item 12. Not implemented this session, per guardrail against implementing deferred code changes without separate approval. |

## 3. KPI table (supersedes Phase 8's version with the now-approved definitions applied)

| KPI | Data source available today | Status |
|---|---|---|
| Organic clicks / impressions / CTR / avg. position | Google Search Console (external) | **[HISTORICAL] only** — Section 4's 28-day snapshot; GSC/Searchata access still blocked. |
| Phone / WhatsApp conversion attempts | `call` / `whatsapp` KV counters | **[VERIFIED] today**, reported as *attempts*, never as qualified inquiries or orders. |
| Saved lead-form count | `lead` KV ground-truth counter | **[VERIFIED] today** as a raw count of submissions. |
| Qualified inquiries (per the approved definition) | Manual review of the saved-lead list against §1's definition | **Partially measurable** — requires a human review step each reporting period; cannot be reported as an automatic count. |
| Estimate-funnel progression | `estimate-start`/`estimate-done`/`quote-request` | **Not measurable** — never fired client-side (Phase 6 M1) and absent from the dashboard's event allowlist even if fired (Phase 8 M5/G3). |
| Confirmed orders (per the approved definition) | None | **Not measurable at all today** — see §2. |

## 4. Reporting cadence (Section 16)

- **Weekly**, while active implementation work is ongoing.
- **Monthly**, once the project stabilizes (first candidate window: Days 31-60 of `seo-work/phase-09-90day-roadmap.md`).
- **Quarterly**: content-accuracy review (pricing/service-area language) tied to the same cadence as Section 16's content-maintenance task.

## 5. Report template

| Metric | Measurement window | [VERIFIED] current value | [HISTORICAL] baseline (Section 4) | Change | Notes / limitations |
|---|---|---|---|---|---|

- No "Change" cell is computed until a current [VERIFIED] value exists for that window — no impact claim before GSC/live access is restored.
- Click-count rows are always labeled approximate, KV-sourced, not deduplicated by unique visitor (matches the existing dashboard's own UI disclosure).
- The `lead` row is reportable as [VERIFIED], source-level, today.
- Qualified-inquiry rows must state whether the manual review (§2) was actually performed for that period; an un-reviewed lead count must not be relabeled a qualified-inquiry count.
- No Confirmed Order row may appear in any report until G6's field/workflow is approved and built.
