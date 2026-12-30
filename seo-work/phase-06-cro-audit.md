# Phase 6 — Conversion Rate Optimization (CRO) Audit

**Project:** Sirvan Vehicle Transport (خودروبر سیروان) — https://sirvankhodrobar.ir/
**Spec:** `seo-audit.md`, Section 13 ("PHASE 6 — CONVERSION RATE OPTIMIZATION (CRO)")
**Run date:** 2026-12-29
**Branch:** `seo/phase6-cro`, cut from `seo/phase5-local-seo-gbp` @ `fef0f45b9f41d377762d865b09f4814275b13bd9` (Phase 5's final commit; Phase 5's own changes are untouched by this branch).
**Scope instruction (verbatim, this session):** execute Phase 6 only; do not merge/push/deploy; do not start Phase 7+; do not change prices or pricing logic without explicit approval; do not invent conversion data or claim improvements without measurement evidence; do not introduce unverified business claims; preserve existing SEO/technical safeguards. User priorities for this phase: qualified phone calls and WhatsApp inquiries; estimate form completion and lead quality; conversion friction across mobile and desktop; clarity of service information and pricing communication; existing event tracking and measurement reliability.

## 0. Evidence classification key

- **[VERIFIED]** — confirmed directly this session (source read, test run, script output).
- **[HISTORICAL]** — carried from an earlier phase doc, not re-checked.
- **[ESTIMATE]** — a reasoned approximation, not a direct measurement.
- **[HYPOTHESIS]** — a plausible but unconfirmed inference.
- **[LIMITATION]** — access/tooling gap; documented, not resolved.

## 1. Required inputs — status

| Required input (Section 13) | Status |
|---|---|
| Completed Phase 1 conversion-friction findings | **[VERIFIED]** Read `seo-work/phase-01-audit.md` §7 (Conversion findings), §9 (Prioritized issue list). Cited by item number throughout this audit. |
| Write access to CTA/form templates and components | **[VERIFIED]** Full repository write access confirmed via the implemented change in §5 below. |
| Live site / live analytics access | **[LIMITATION], carried from Phase 1 §1 unchanged.** `curl https://sirvankhodrobar.ir/` from this session still fails (`HTTP 000` / connection reset) — re-tested this session, same result as Phase 1. General internet egress was not re-tested but Phase 1 already established it works; this is domain-specific. No live click-through rate, live Core Web Vitals, or live collected `/api/event` counter values could be read this session (the KV data itself lives on Cloudflare's edge, which this environment cannot reach). Every finding below is sourced from the actual shipped source code, not from assumed behavior or from live analytics numbers. |

## 2. Methodology

Phase 1 already established (and this session re-confirmed) that live site, GSC, and live-KV-analytics access are all blocked in this environment. This audit is therefore a **source-code conversion-path audit**: every CTA, form, and tracking call was read directly from the component/route/Worker-function source that ships to production, cross-checked against the two things that actually show this data to the business owner today — `server/contact-stats.ts` (the KV reader) and `components/admin/LeadsAdmin.tsx` (the dashboard that renders it). This is the same class of evidence Phase 3's technical audit used (static source analysis), applied to the conversion path instead of technical SEO.

## 3. Click-to-call — audit (Section 13 task 1)

**[VERIFIED] Present, above the fold, on every commercial surface, with a consistent `tel:` link and first-party click tracking:**

| Surface | Component | Tap target | Analytics marker |
|---|---|---|---|
| Hero (homepage) | `components/sections/Hero.tsx` | `min-h-[52px]` full-width pill | `call-click-hero` |
| Header (mobile, <1024px) | `components/shared/Header.tsx` | `min-h-11` (44px) pill | `call-click-header` |
| Header (desktop, ≥1024px) | `components/shared/Header.tsx` | `min-h-11` filled button | `call-click-header` |
| Mobile drawer | `components/shared/MobileNav.tsx` | `min-h-12` (48px) | `call-click-drawer` |
| Mobile sticky bottom bar | `components/shared/StickyActionBar.tsx` | `min-h-[52px]` pill, 44% of a two-column dock | `call-click-bottom-nav` |
| Emergency banner | `components/shared/EmergencyBanner.tsx` | inline, `hidden sm:inline-block` | `call-click-banner` |
| CTA band (repeated after every major page section) | `components/shared/CtaBand.tsx` → `CallButton` | `min-h-11`, `size="lg"` variant adds height | `call-click` (default) |
| `/contact/` | `app/contact/page.tsx` → `CallButton` | `size="lg" showNumber` | `call-click` (default) |
| Estimator result panel | `components/estimator/EstimateReceipt.tsx` | `min-h-[52px]` | `call-click-estimate` |
| Blog in-article CTA | `components/pricing/PriceFirstCta.tsx` → `CallButton` | `showNumber`, `analytics="call-click-blog-{variant}"` | per-variant |

All tap targets meet or exceed the 44×44px minimum (WCAG 2.5.5 / Apple HIG) — `CallButton`'s own base class is `min-h-11` (44px) and every placement above either uses that default or a taller `min-h-12`/`min-h-[52px]` variant. **This matches, and goes beyond, Phase 1 §3's `[LIMITATION]` note that only flagged this as unverified live** — the source-level guarantee is now explicit here rather than inferred.

**Functional:** every instance resolves through the single `telLink()` helper in `config/site.ts` (the Phase 1 §5-confirmed NAP single source of truth) — there is no second, divergent phone number anywhere in the CTA surfaces read this session.

**No gap found here.** This directly reinforces Phase 1 §7's finding ("Strong, consistent CTA architecture") rather than contradicting it — nothing in this session's deeper read changed that conclusion.

## 4. WhatsApp / other contact channels (Section 13 task 3)

**[VERIFIED]** WhatsApp is the second conversion channel and is surfaced prominently on every major conversion surface: `StickyActionBar` (mobile, 56% of the bottom dock — the larger of the two slots), `CtaBand` (every page section repeat), `MobileNav` drawer, `/contact/`, `LeadForm`'s both success and error states (as a fallback path), and `EstimateReceipt`. `waLink()` (also centralized in `config/site.ts`) optionally carries a pre-filled message built from the user's actual form inputs (`EstimateReceipt`, `QuoteRequest`) so the handoff from web to WhatsApp loses no context — a genuine friction reducer, not a generic suggestion.

**[VERIFIED — minor, not actioned this phase]** The **desktop header** (`components/shared/Header.tsx`, ≥1024px layout) renders only the call button; there is no WhatsApp entry point in the persistent header or footer for a desktop visitor who has scrolled past the hero/CtaBand sections. `components/shared/Footer.tsx` was checked directly — no WhatsApp reference exists there either. This is a real, verifiable observation, but it is **not tied to a Phase 1 §7/§9 finding** — Phase 1 did not flag header/footer WhatsApp coverage specifically — so per Section 13's own rule ("every CRO recommendation must tie back to a specific friction point observed in Phase 1, not a generic best practice applied blindly") it is logged here as an **observation for the Plan doc's recommend-only list**, not implemented in this phase.

**Telegram:** `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID` (per `docs/LEAD-ALERTS-AND-MOBILE-CTA.md`, confirmed in the earlier session) are used only to notify the **business owner** of a new lead — Telegram is not offered to customers as a contact channel anywhere in the audited components. Correct and consistent with "channels actually used by the business" (Section 13) — no customer-facing Telegram channel should be invented.

## 5. Quote/estimate forms and lead capture — audit (Section 13 task 2)

**[VERIFIED] Minimal-friction design, already in place, not a gap:**
- `LeadForm` (`components/shared/LeadForm.tsx`): **one required field** (mobile phone); name/service/city/note are optional. Code comment states the rationale directly: *"هر فیلد اجباری اضافه، لید کمتر"* (every extra required field = fewer leads).
- `EstimateReceipt`'s callback form and `QuoteRequest`'s callback form: both also reduce to a **single required field** (phone, ≥8 digits) with every estimator/vehicle-detail field optional.
- All three forms carry a honeypot field (`company`, `tabIndex={-1}`, `sr-only`) for spam suppression without a visible CAPTCHA step — no added friction for genuine customers.
- Clear visible confirmation on submission: `LeadForm` and `EstimateReceipt` both render an explicit success state (`BadgeCheck` + Persian confirmation text) and immediately re-offer the call/WhatsApp paths in case the visitor wants to skip waiting.
- Clear failure path: all three forms show a plain-language error and a one-tap WhatsApp fallback (pre-filled with the same data the visitor already typed) rather than a dead end.

**[VERIFIED] Server-side correctness (`functions/api/lead.ts`, `server/leads.ts`):** 4KB body cap, known-field-only storage, honeypot short-circuit with a *fake success* response (so a bot learns nothing), and a 2-minute dedupe window per phone number (prevents double-submission from a slow network retry or an impatient double-tap — this reduces, not causes, friction). Lead-save success is explicitly independent of notification delivery (`context.waitUntil(notifyLead(...))`) — a Resend/Telegram outage cannot make a real customer's form submission fail. This is a verified, sound piece of measurement/reliability architecture, not a gap.

**No new friction-reducing form change is recommended for implementation this phase** — the three lead forms already implement the single-required-field, honest-failure-state pattern Section 13 asks for. Re-doing something already correct would be a generic-best-practice change with no Phase 1 finding behind it, which Section 13 explicitly disallows.

## 6. Pricing/estimate clarity (Section 13 task 7) — audit, no pricing change made

**[VERIFIED] Pricing logic is explained in words, not hidden, without exposing a number this session did not already find on `main`:** `/pricing/` carries the Phase 1 §7-verified "pricing commitments" list (final price confirmed before dispatch, no hidden fees, official waybill, honest decline-if-unnecessary promise). `HeroPriceCard` and `PriceFirstCta` both render **live, server-sourced** numbers (`usePricingConfigState()` / `computePrices()`) — no price is hardcoded in these components, so nothing here can violate Section 5.
**[VERIFIED — reconciliation still open, carried from Phase 1 §7 last bullet, not re-litigated]** The Section 5 "12M toman Tehran→Karaj" historical figure still has no corresponding flat-rate field in the live per-km pricing engine. This is a **pricing-accuracy** question requiring business-owner confirmation per Section 5's own rule, not a CRO/UI issue — it is noted here only so this report doesn't silently drop a still-open Phase 1 item, and **no pricing content or number was touched this session.**

## 7. Trust signals (Section 13 task 4) — audit, Principle D compliance check

**[VERIFIED] Genuine, non-fabricated signals already present:**
- `TrustBadges` (homepage): three badges — "رضایت مشتریان" (customer satisfaction), "۲۴ ساعته" (24/7), "بیمه و بارنامه رسمی" (insurance + official waybill) — generic claims about policy/hours, not fabricated statistics, ratings, or counts.
- `CustomerStories`: explicit code comment — *"Only registered fleet photos and moderated user submissions; no seeded testimonials"* — renders the real gallery (`GalleryGrid`) and the real moderated comment system (`CommentSection`), not scripted quotes.
- `/contact/`: named responsible contact person ("مسئول پاسخگویی: آقای خالدیان") — Phase 1 §7's verified concrete trust signal, re-confirmed present and unchanged.
- `/pricing/`'s commitments list (§6 above).

**[VERIFIED — gap, same as Phase 1 §4/§7, still open, correctly not worked around]** `/reviews/` remains a **submission** form, not a showcase — zero published reviews, zero `Review`/`AggregateRating` schema, exactly as Phase 1 found. The project's own documentation (`docs/SEO-GSC-CHECKLIST.md`, quoted in Phase 1) states this is deliberate: *"never expect Review or AggregateRating — deliberately not published because no real review data has been recorded yet."* **This audit makes no change here** — Principle D/F forbid fabricating reviews/testimonials to close this gap, and the repository already refuses to do so. The only legitimate fix is operational (the business collecting and then displaying real reviews), which is outside what a code change can deliver and outside this session's authority to decide. Carried forward as the Plan doc's top recommend-only item, unchanged from Phase 1's own prioritization (§9 item 3).

## 8. Mobile tap targets / mobile-first design (Section 13 task 5)

**[VERIFIED, source-level — same [LIMITATION] on live confirmation as Phase 1 §3's mobile-usability row]** Every interactive CTA read this session uses a `min-h-11` (44px) or taller Tailwind class; the mobile sticky bar explicitly documents a `MIN_CTA_HEIGHT = 38` threshold and only hides itself when a *button-sized* (not inline-text) call/WhatsApp CTA is already on screen, with a dedicated `isProminentCta()` check that excludes inline phone numbers inside article prose from suppressing it. This is deliberate, evidence-based mobile engineering, not an assumption. **Live device/viewport confirmation remains blocked** (§1) — exactly the limitation Phase 1 already logged, not newly introduced or newly resolved.

## 9. Page-speed impact on conversion (Section 13 task 6)

**[LIMITATION — carried from Phase 1, not resolved this session]** No live Core Web Vitals / field data tool is reachable from this environment (same network block as §1). **[VERIFIED, source-level, partial mitigation]** The map library (`RouteMap`, used inside the estimator) is loaded via `next/dynamic` with `ssr: false` and an explicit loading state — confirmed already in Phase 3's technical audit and re-confirmed unchanged this session — so the estimator's heaviest dependency does not block first paint of the call/WhatsApp CTAs above it. No further source-level page-speed finding could be made without live field data; this item cannot be marked resolved, only re-flagged exactly as Phase 1 left it.

## 10. Existing first-party event tracking — architecture audit (user's explicit Phase 6 priority)

This was not a Section 13 line item verbatim, but was explicitly named this session as a priority ("existing event tracking and measurement reliability") and is the area where this audit found its most concrete, actionable evidence.

**[VERIFIED] How it works end-to-end**, read directly from `lib/track.ts`, `functions/api/event.ts`, `functions/api/lead.ts`, `server/leads.ts`, `server/contact-stats.ts`, `lib/contact-summary.ts`, and `components/admin/LeadsAdmin.tsx`:
1. `components/shared/SourceTracker.tsx` fires `track("pageview")` once per route change, and a single delegated, capture-phase `click` listener on `document` classifies every click on an `<a href>` or `[data-analytics]` element via `lib/analytics-action.ts`'s `analyticsActionFor()` and calls `track(event, detail)`.
2. `track()` (`lib/track.ts`) sends `{event, detail, source, campaign, path}` to `/api/event` via `sendBeacon` (fallback: `fetch(..., keepalive: true)`); it never throws and never blocks the click it's attached to (confirmed by its own try/catch wrapping and the fact that it does not call `preventDefault()`).
3. `functions/api/event.ts` validates `event` against a server-side `ALLOWED` set (anything else becomes `"other"`), reads `source` and `campaign`, and bumps a KV counter at `stat:<day>:<event>:<source>` (plus a mirror key suffixed `|<campaign>` when a campaign is present).
4. `server/contact-stats.ts`'s `readContactStats()` lists those KV keys back out per day, explicitly **excluding** any source containing `"|"` (the campaign mirrors) and excluding the literal event `"lead"` (which is counted separately, from real saved `LeadRecord`s, not from the approximate click counter — correctly avoiding double-counting).
5. `lib/contact-summary.ts`'s `summarizeContacts()` further filters the result through a **second, independent allowlist**, `CONTACT_EVENTS`, before anything reaches the admin UI.
6. `components/admin/LeadsAdmin.tsx` (`/admin/leads/`, behind the same Cloudflare Access layer as the pricing admin panel) renders exactly what survives both filters as four (now five, see Finding M2) summary cards plus a per-source breakdown table. Its own UI copy is explicit and honest: *"کلیک با تماس یا پیام واقعی فرق دارد... بدون نمایش آمار ساختگی"* ("a click differs from an actual call/message... no fake-looking stats are shown") — this is a verified example of the project already following Principle G (evidence-based, not vanity-metric) in its own tooling. **No change was made to this honesty framing; it should be preserved.**

This is a genuinely well-built, privacy-respecting, first-party system — the audit's findings below are about **completeness of what reaches the dashboard**, not about the architecture's soundness.

### Finding M1 — `estimate-start` / `estimate-done` / `quote-request` are allowed server-side but never fired [VERIFIED]

`functions/api/event.ts`'s `ALLOWED` set has included `"estimate-start"`, `"estimate-done"`, and `"quote-request"` since before this session. A repository-wide search (`rg` across every `.ts`/`.tsx` file) for each of these three literal strings found **zero** occurrences outside `functions/api/event.ts` itself — no component, hook, or page ever calls `track("estimate-start", ...)` or sets a matching `data-analytics` marker. The estimator (`Estimator.tsx`, `useEstimatorState.ts`, `EstimateReceipt.tsx`, `QuoteRequest.tsx`) was read in full and confirmed to contain no such call.

**Effect:** the single highest-intent, highest-friction part of the site — the multi-step price estimator, which is exactly where Section 13's "estimate form completion" priority and Phase 1's own `/estimate/` historical landing-page row (Section 4) point — produces **zero funnel signal**. There is no way, today, for the business owner to see how many visitors start an estimate, how many reach a priced result, or how many request a special-vehicle quote, versus how many of those convert to a call/WhatsApp click/lead. This is a pure measurement gap, not a UI/copy problem, and it sits squarely inside this session's named priority ("existing event tracking and measurement reliability").

**Not implemented this session** (see Plan doc) — wiring these three events up touches the shared `useEstimatorState.ts` hook and three components; Section 13's own Risk note ("a CTA or form change can break lead capture if not tested in staging first") and Approval Requirements ("staging validation required") argue for scoping this as its own reviewed, staged change rather than bundling it into this pass.

### Finding M2 — a captured click was being silently discarded by the dashboard's own allowlist [VERIFIED, FIXED this session]

`SourceTracker`'s click listener already fires `track("lead-submit", "lead-submit")` for every click on the `data-analytics="lead-submit"` submit button in `EstimateReceipt.tsx` (and would for any future element marked the same way) — `analyticsActionFor()`'s fallback branch (`marker ? { event: marker, detail: marker } : null`) does this correctly. But:
- `functions/api/event.ts`'s `ALLOWED` set did **not** include `"lead-submit"`, so the server silently rewrote it to `"other"` before bumping any counter.
- Even if it had been allowed, `lib/contact-summary.ts`'s `CONTACT_EVENTS` allowlist (consumed only by the admin dashboard) also did not include it, so it would still never have reached `LeadsAdmin.tsx`.

**Effect before the fix:** every click on the estimator's "ثبت شماره" (submit) button was being sent, received, and written to KV — and then thrown away twice before the business owner could ever see it. There was no way to compare *attempted* form submissions to *completed* ones (the existing "ثبت فرم درخواست" card counts only server-confirmed, saved `LeadRecord`s — a stricter, already-correct ground truth that this finding does not touch or weaken).

**Fixed this session** — see §5 of the Implementation Log. This is an additive, reversible, two-counter change: it does not alter, remove, or recompute any existing stat, and it does not touch pricing, business claims, or the lead-save path itself.

### Finding M3 — the per-placement `detail` field is captured client-side and discarded server-side [VERIFIED, not fixed this session]

`track(event, detail)` (`lib/track.ts`) has always sent a `detail` string distinguishing *where* a click happened — e.g. `call-click-hero` vs. `call-click-bottom-nav` vs. `call-click-header` vs. `call-click-estimate` vs. `call-click-blog-{variant}` — this is exactly the granularity needed to answer a core CRO question: *which CTA placement actually drives calls/WhatsApp clicks?* However, `functions/api/event.ts`'s handler never reads `body.value.detail` at all, and `server/leads.ts`'s `statKey(day, event, source)` has no slot for it — the detail is sent over the wire and then never looked at. `server/contact-stats.ts`'s reader cannot recover it because it was never stored.

**Effect:** `LeadsAdmin.tsx` can show "12 call clicks from Instagram today," but cannot show "and 7 of those came from the sticky bottom bar vs. 5 from the hero" — placement-level A/B comparison of the CTA architecture audited in §3 is currently impossible from the data the system already collects.

**Not implemented this session.** Persisting `detail` usefully requires a second KV-key convention (today's `source + "|" + campaign` mirror-key delimiter is already taken and explicitly filtered as a campaign mirror by `contact-stats.ts` — reusing it for `detail` would either collide with that filter or require it to be told apart from a campaign suffix) **and** a corresponding reader/UI change in `contact-stats.ts` and `LeadsAdmin.tsx` to actually surface it. That is a three-file, schema-shaped change; scoping and shipping it in the same pass as this audit, with no staging environment reachable from this session to validate against, carries more risk than this phase's guardrails accept. Recorded as the Plan doc's top measurement recommendation for a dedicated follow-up.

### Finding M4 (positive, not a gap) — the "lead" counter's integrity is already correct and should not be changed

`readContactStats()` deliberately computes the `"lead"` count from real saved `LeadRecord`s in KV (ground truth), not from the approximate click counter, and `functions/api/event.ts` explicitly rejects a client ever sending the literal event name `"lead"` to prevent a double count. This is sound, already-correct measurement design — noted here so it is not mistaken for a gap by a future session, and so Finding M2's new "lead-submit" (attempt) counter is understood as deliberately separate from, not a replacement for, this existing "lead" (confirmed) counter.

## 11. Summary of findings tied to Phase 1

| # | Finding | Phase 1 reference | Action this session |
|---|---|---|---|
| 1 | CTA architecture (call/WhatsApp) is strong, consistent, present above the fold | §7 bullet 1 | Verified, no change needed |
| 2 | Lead forms are already minimal-friction (1 required field) | (new, consistent with §7's CRO framing) | Verified, no change needed |
| 3 | No visible social proof / reviews | §4, §7 bullet 4, §9 item 3 | Verified unchanged; not fixable without fabrication (forbidden) |
| 4 | 12M-toman Karaj figure not reconciled with per-km engine | §7 bullet 6, §9 item 2 | Verified still open; pricing change out of scope, owner approval required |
| 5 | Mobile usability unverifiable live | §3 | Verified unchanged (same [LIMITATION]) |
| 6 | Desktop header lacks a WhatsApp entry point | *(new this session, no Phase 1 citation)* | Logged as observation only, not actioned (see §4) |
| M1 | `estimate-start`/`estimate-done`/`quote-request` never fire | *(new — user's explicit "measurement reliability" priority)* | Documented; recommended as a scoped follow-up |
| M2 | `lead-submit` clicks discarded by two allowlists | *(new — user's explicit "measurement reliability" priority)* | **Fixed this session** |
| M3 | Per-placement `detail` captured, never persisted | *(new — user's explicit "measurement reliability" priority)* | Documented; recommended as a scoped follow-up |

No trust signal, testimonial, or guarantee was fabricated anywhere in this audit (Acceptance Criterion 2). Every change made (M2) cites the specific friction/measurement finding it addresses (Acceptance Criterion 1).
