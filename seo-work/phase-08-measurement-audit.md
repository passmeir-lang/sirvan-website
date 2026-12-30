# Phase 8 — Measurement & Reporting: Infrastructure Audit

**Project:** Sirvan Vehicle Transport — https://sirvankhodrobar.ir/
**Spec:** `seo-audit.md`, Section 15 ("PHASE 8 — MEASUREMENT, REPORTING, AND CONTINUOUS IMPROVEMENT")
**Run date:** 2026-12-29
**Branch:** `seo/phase6-cro` (continued, not re-cut) @ HEAD `c3aa3974d5a608fd67d02db36c9cf9c8a63cc4ba` at session start. `main` untouched. **No source/code file is changed by this phase** — audit and reporting only, per this session's explicit instruction.

## 0. Evidence classification key

- **[VERIFIED]** — confirmed directly this session (source read).
- **[HISTORICAL]** — carried from an earlier phase doc, not re-checked.
- **[ESTIMATE]** — a reasoned approximation, not a direct measurement.
- **[HYPOTHESIS]** — a plausible but unconfirmed inference.
- **[UNVERIFIED / ACCESS-LIMITED]** — cannot be checked from this environment this session.

## 1. Existing measurement infrastructure — audit

### 1.1 Client-side tracking (`lib/track.ts`) — [VERIFIED]
First-party, cookie-free, no user ID. `captureSource()` reads `utm_source`/`utm_campaign`/`utm_medium` or classifies `document.referrer` against a known-domain map (divar, sheypoor, instagram, telegram, whatsapp, neshan, balad, google, bing, yandex, aparat, rubika, eitaa), stored once per session in `sessionStorage`. `track(event, detail)` sends `{event, detail, source, campaign, path}` to `/api/event` via `sendBeacon` (fallback `fetch keepalive`); never throws, never blocks the click.

### 1.2 Server-side event receiver (`functions/api/event.ts`) — [VERIFIED]
`ALLOWED` set: `pageview, call, whatsapp, instagram, estimate-start, estimate-done, quote-request, lead-submit`. Anything else becomes `"other"`. The literal event `"lead"` is explicitly rejected from client input (anti-double-count — real leads are counted server-side only, from saved records). Bumps a KV counter keyed `stat:<day>:<event>:<source>`, plus a `|<campaign>`-suffixed mirror key when a campaign is present. Always returns 204, even if KV is unreachable — the counter can never break the page.

**[VERIFIED, new finding this session]** The payload's `path` field is read by `track()` and sent over the wire, but `functions/api/event.ts`'s handler never reads or stores it — only `event`, `source`, and `campaign` reach the KV key. **No page/path-level breakdown is possible from this internal analytics system today**, regardless of which events are wired.

### 1.3 KV key scheme and retention (`server/leads.ts`) — [VERIFIED]
- `lead:<inverted-timestamp>:<id>` — one record per saved contact-request form, kept **180 days** (`LEAD_TTL_SECONDS`).
- `stat:<day>:<event>:<source>` — daily click counters, kept **400 days** (`STAT_TTL_SECONDS`).
- `bumpStat()` is a non-atomic read-then-write increment — the code's own comment accepts occasional undercounting as fine for a channel-comparison use case, not for precise accounting.
- Day boundary is `Asia/Tehran` (`todayKey()`), not UTC — correct for this business's actual operating timezone.

### 1.4 Lead persistence (`functions/api/lead.ts`) — [VERIFIED]
The only public write endpoint: 4KB body cap, honeypot (`company` field) with a *fake success* response for bots, phone-normalization (handles Persian/Arabic digits, `+98`/`0098`/bare-`98` prefixes), a 2-minute per-phone dedupe window, and a real counter bump (`stat:<day>:lead:<source>`) on genuine saves only. Notification delivery (`context.waitUntil(notifyLead(...))`) is explicitly decoupled from save success — a Resend/Telegram outage cannot fail the customer's form submission.

`LeadRecord` fields: `name?, phone, service?, city?, note?, source?, campaign?, path?, id, createdAt, country?`. **[VERIFIED] There is no status field** (e.g. won/lost/contacted/booked) anywhere in this schema — the system records that an inquiry arrived, not what happened to it afterward.

### 1.5 Reporting surface — [VERIFIED]
- `server/contact-stats.ts`'s `readContactStats()` paginates the full KV keyspace for the requested day range (following every cursor, not stopping at 1,000 keys) and separately reconstructs `lead` counts from real saved records (ground truth), explicitly excluding campaign-mirror keys and the literal `"lead"` click-event key from the click-counter aggregation to avoid double counting.
- `lib/contact-summary.ts`'s `CONTACT_EVENTS = [pageview, call, whatsapp, lead, lead-submit, instagram]` is the allowlist the dashboard actually renders. **`estimate-start`, `estimate-done`, and `quote-request` are absent from this list** even though they are in `functions/api/event.ts`'s `ALLOWED` set — so even if a future fix fires these events client-side, they would still not reach the dashboard without also updating this file (see Finding M5 below; this directly extends Phase 6's Finding M1).
- `functions/api/admin/leads.ts` (`GET /api/admin/leads`): two views — `?view=stats&days=N` (`N` clamped to **1-60**, despite 400-day KV retention — see Finding M7) and `?view=leads&limit=N&cursor=...` (`N` clamped to 1-100, cursor-paginated). Protected by the same Cloudflare Access guard (`requireAdmin`) used for pricing admin.
- `components/admin/LeadsAdmin.tsx` renders: 5 summary cards (call clicks, WhatsApp clicks, saved lead forms, lead-submit attempts, pageviews) for a selectable 7/14/30/60-day window; a per-source table (columns: source, call, WhatsApp, form — **lead-submit is not a column here**); a per-day table (columns: day, call, WhatsApp, form, pageview — **lead-submit is not a column here either**); and a 180-day lead-record list (name, phone, service, city, source, timestamp, notification-delivery status). The panel's own UI copy is explicit and honest about limitations: "a click is not the same as a real call or message," "counting is approximate," "KV may lag."

### 1.6 Phase 6 `lead-submit` counter — re-confirmed scope — [VERIFIED]
Re-read this session: the fix (`functions/api/event.ts` `ALLOWED`, `lib/contact-summary.ts` `CONTACT_EVENTS`/`emptyContactCounts()`, one new `LeadsAdmin.tsx` summary card) is exactly as documented in `seo-work/phase-06-cro-implementation-log.md`. Confirmed additionally this session: it only reached the **summary-card** layer, not the per-source or per-day tables (Finding M5, new).

### 1.7 Google Search Console / external measurement — [UNVERIFIED / ACCESS-LIMITED], unchanged since Phase 1
The connected Searchata tool (GSC + Bing Webmaster) still requires an active plan (`https://searchata.com/upgrade`) — re-confirmed not reactivated. The Section 4 baseline (110 clicks / 1,693 impressions / 6.5% CTR / avg. position 14.61 over a historical 28-day window, plus per-query and per-landing-page figures) remains **[HISTORICAL]**, never refreshed to **[VERIFIED]** at any point across Phases 1-8. This is the single largest measurement gap in the entire project and is external to this repository's code.

### 1.8 KV namespace configuration visibility — [VERIFIED, informational]
No `wrangler.toml`/`wrangler.json` exists in this repository. The `PRICING_KV` binding referenced throughout (`context.env.PRICING_KV`) is therefore configured outside version control (the Cloudflare Pages dashboard) — this session cannot verify the live KV namespace's identity, region, or any dashboard-side quota/limit from source alone.

## 2. New findings this session (extend, do not duplicate, Phase 6's M1-M4)

| Code | Finding | Evidence |
|---|---|---|
| **M5** | `lead-submit` reaches the top-level summary cards but not the per-source or per-day breakdown tables in `LeadsAdmin.tsx` — cannot see *which channel/day* has a poor attempt-to-completion ratio. | `components/admin/LeadsAdmin.tsx` table column lists, re-read this session |
| **M6** | The tracking payload carries `path` (page-level signal) but `functions/api/event.ts` never stores it — no page/landing-page-level breakdown is possible from internal analytics, at all, for any event. | `lib/track.ts` line 116, `functions/api/event.ts` lines 60-72 |
| **M7** | The admin stats API caps queries at 60 days (`MAX_DAYS = 60`) even though the underlying KV counters are retained for 400 days — roughly 11-13 months of already-collected data is currently unreachable from the dashboard as built. | `functions/api/admin/leads.ts` `MAX_DAYS`, `server/leads.ts` `STAT_TTL_SECONDS` |
| **M8** (informational, not a gap) | KV binding configuration lives outside this repository (no wrangler config file) — expected for a Cloudflare Pages dashboard-managed binding, not a defect. | repository root listing, this session |

## 3. Data classification for this audit

- **[VERIFIED]** everything in §1 and §2 above — confirmed by direct source read this session.
- **[HISTORICAL]** the Section 4 GSC 28-day snapshot and its per-query/per-page figures — unchanged, not re-pulled (access still blocked, §1.7).
- **[ESTIMATE] / [HYPOTHESIS]:** none produced. No traffic, conversion, revenue, or lead-quality figure is estimated or guessed anywhere in this audit, per this session's explicit instruction.
- **[UNVERIFIED / ACCESS-LIMITED]:** live GSC/Bing data (§1.7); live KV counter values (same domain-specific network block logged since Phase 1 §1); live Core Web Vitals; live mobile-device rendering.

## 4. Explicit scope confirmation

- `estimate-start` / `estimate-done` / `quote-request` (Finding M1) were **not wired** this session.
- The per-placement `detail` field (Finding M3) was **not persisted** this session.
- No analytics architecture, pricing, or business-logic change was made.
- No click-attempt count (call, WhatsApp, lead-submit, or any other) is reported anywhere in this document as a successful call, a qualified lead, or a completed order — every count above is labeled as an *attempt* or *click*, matching the existing dashboard's own disclosure language.
