# Phase 5 — Local SEO & Google Business Profile: Audit

**Branch:** `seo/phase5-local-seo-gbp` (off `main` @ `f614b97`, which already includes Phase 1-4 per the owner-authorized fast-forward merge recorded in `seo-work/pre-merge-integration-audit.md` and corrected in `seo-progress.md` on 2026-12-29).
**Session date:** 2026-12-29.
**Scope:** Section 12 of `seo-audit.md` (Local SEO and Google Business Profile Optimization), read against the actual repository, plus the business-owner context supplied for this phase (administrative address only, no walk-in office, a prior rejected Google Maps "Add a missing place" request, not currently shown on Google Maps, and the unrelated business "جرثقیل سیروان" that must not be confused with this one).

## 0. Evidence classification key
(same convention as Phases 1-4)
- **[VERIFIED]** — confirmed directly this session (source read, git/script output).
- **[HISTORICAL]** — carried from an earlier phase/doc in this repo, not re-checked live.
- **[OWNER-REPORTED]** — stated by the business owner in this session's instructions; not independently verifiable from the repository or from live access.
- **[ESTIMATE]** — a reasoned approximation.
- **[HYPOTHESIS]** — a plausible but unconfirmed inference.
- **[LIMITATION]** — access/tooling/evidence gap; documented, not resolved.

---

## 1. Required inputs/access — status

| Required input (seo-audit.md §12) | Status |
|---|---|
| Access to the Google Business Profile (or equivalent), if one exists | **[LIMITATION]** No GBP connector/credential is available in this execution environment (same gap already logged in `seo-work/phase-01-audit.md` §1/§5). Per the owner's own report, no GBP currently exists/displays for this business on Google Maps, so there is nothing to connect to even if a connector existed. |
| Verified service-area and NAP facts from the business owner | **Partially available.** `config/site.ts` is the single NAP source of truth (name, phones, city, areaServed). `streetAddress` is still empty — the owner has not supplied one in this session either; the owner's context this phase confirms *why* (administrative-only address, not for walk-in use), which is new information but still not a value to put in the field without further owner instruction (see §9). |
| Live site/Search Console access | **[LIMITATION]**, carried over from Phase 1 — not re-attempted this session; not required to complete Phase 5's own deliverables, which are source-level and strategic. |

---

## 2. NAP consistency findings

- **[VERIFIED]** NAP is centralized in `config/site.ts` ("SINGLE SOURCE OF TRUTH — NAP", lines 1-5) and consumed consistently by `components/shared/Footer.tsx` (phones, WhatsApp, Instagram, hours, city — lines 120-154), `app/contact/page.tsx` (phones, Instagram, hours, service-area description — lines 50-103), and `lib/schema.ts`'s `organizationSchema()`/`localBusinessSchema()` (telephone, contactPoint, address). One phone format, one business name, one set of hours, rendered from one place — internally consistent **on-site** NAP. This matches Phase 1's finding (`seo-work/phase-01-audit.md` §5) and remains true.
- **[VERIFIED — unchanged gap]** `config/site.ts:47`, `streetAddress: ""`, still empty. `lib/schema.ts:92-97` only adds `streetAddress` to the `PostalAddress` object when truthy, so the live `LocalBusiness`/`AutomotiveBusiness` JSON-LD currently has **no street address at all** — not a placeholder, not a fabricated one, simply absent. The `/contact/` page (`app/contact/page.tsx:93-102`) shows a service-area description ("Base: Tehran — coverage of all Tehran districts, Karaj and surrounding; intercity nationwide") instead of an address, which is accurate to the owner's situation and introduces no false claim.
- **[VERIFIED] No external citation exists yet to cross-check NAP against.** A repository-wide search found no business listing/profile link for Neshan Places, Balad, Divar, or any other Iranian directory — only a developer API key placeholder (`NESHAN_API_KEY` in `.dev.vars.example:21-24`) for Neshan's *mapping/geocoding/routing API* (used for the online estimate tool's distance calculation), which is an unrelated, purely technical integration, not a business profile/citation. **This means the NAP-consistency acceptance criterion from §12 ("NAP consistency check across the site, the listing, and any citations") currently has nothing external to check against — the gap itself (zero citations) is the finding**, not a mismatch.
- **[OWNER-REPORTED]** No Google Business Profile currently displays for this business on Google Maps; a previous "Add a missing place" submission was rejected.

---

## 3. LocalBusiness / structured-data findings

- **[VERIFIED]** `lib/schema.ts:75-121`, `localBusinessSchema()`, emits `@type: ["AutomotiveBusiness", "LocalBusiness"]` with a stable `@id` (`{url}/#business`), linked to `Organization` (`parentOrganization`) and to real, non-stock photos tagged `"trust"` in the gallery registry (`lib/schema.ts:31-33`, `content/gallery.ts`). It sets `areaServed` (from `config/site.ts`'s 8-area list), `priceRange: "$$"`, `currenciesAccepted: "IRR"`, `openingHoursSpecification` for 24/7, and `contactPoint` entries for all 3 published phone lines. This is a materially complete, non-fabricated `LocalBusiness` graph node already — not a from-scratch build, only a refinement target.
- **[VERIFIED] No fake reviews/ratings anywhere.** The file's own header comment (`lib/schema.ts:7-9`) states the rule explicitly: *"no fabricated AggregateRating or Review; `content/testimonials.ts` is deliberately empty; until a real recorded review exists, no rating schema is added, to avoid a Google penalty risk."* `app/reviews/page.tsx` is a genuine, moderated submission form, not curated testimonials. This satisfies §12's hard-stop acceptance criterion ("no fabricated review activity") today, by design, with nothing further required of this phase on that specific point.
- **[VERIFIED] `sameAs` currently lists only Instagram** (`lib/schema.ts:47,87` → `site.instagram.url`). This is the one concrete, low-risk graph-strengthening lever available once any additional *real* profile (Neshan/Balad/Divar — see §5) is created: each would be added here once it exists, each entry a genuine, owner-controlled profile, not fabricated.
- **[VERIFIED — gap, same root cause as §2]** `address.streetAddress` is absent from the emitted JSON-LD because the source field is empty. This is the single concrete technical item blocking a "complete" `LocalBusiness` entry in the sense Google's own documentation and this repo's prior research (`docs/CURRENT-STATE-AUDIT.md:168`: *"no physical address registered → cannot build a complete LocalBusiness / Google Business Profile"*, [HISTORICAL]) both describe — though, per §9 below, "complete" does not have to mean *publicly displayed*.

---

## 4. Google Business Profile — status and eligibility investigation

- **[OWNER-REPORTED]** No GBP currently exists/displays for this business on Google Maps. A prior "Add a missing place" submission was rejected. This is the most specific, most current evidence available this session — more current than any repository document — and it is taken as the baseline fact for this phase.
- **[HISTORICAL — this repo's own prior research]** `docs/GROWTH-14-DAY-PLAN.md:11-12,31-33` (undated relative to this session, written in an earlier growth-strategy pass, not part of Phases 1-4) concludes flatly that *"Google Business Profile cannot be registered/verified for an Iranian business"* and recommends two Iranian map apps, **نشان (Neshan)** and **بلد (Balad)**, plus **دیوار (Divar)**, as the practical substitute. `docs/TRANSFORMATION-REPORT-2026-10.md:93,139` and `docs/SEO-RECOVERY-PLAN.md:56` and `docs/SEO-IMPLEMENTATION-REPORT.md:176,184` each separately echo variations of "pursue GBP only if eligible, without a fake address, as a service-area business" — i.e. **this repo's own prior research already arrived at the service-area-business framing**, independent of anything produced this session.
- **[LIMITATION]** This session could not independently re-verify *current* Google policy on Business Profile availability for Iran-based businesses. One live fetch succeeded (`support.google.com/business/answer/4566671`, "Request ownership of a Business Profile") but it covers ownership-transfer disputes, not country/sanctions eligibility, and no web-search tool is available in this environment to locate the specific policy page. The repo's own `docs/GROWTH-14-DAY-PLAN.md` claim is carried as [HISTORICAL], not re-confirmed as [VERIFIED] or [CURRENT].
- **[HYPOTHESIS, evidence-based, not asserted as fact]** A plausible, distinct explanation for the prior rejection, independent of any country-level restriction: **"Add a missing place" is the wrong submission path for this business.** That flow is designed for a fixed, publicly-visible location a Maps user physically encountered (a storefront, a sign) — exactly what this business does not have and should not claim. The correct Google-documented path for a business that serves customers at their location without a public storefront is to register as a **service-area business (SAB)** via `business.google.com/create`, selecting *"I deliver goods and services to my customers"* and hiding the address from public view while declaring the areas served. A SAB still requires a real business address for Google's internal verification (postcard/phone/video), but that address is never shown to the public — which matches an "administrative address only, no walk-in" business far better than a map-pin submission does. **This is a procedural hypothesis to test, not a guarantee of eligibility** — Iran-specific account/verification restrictions (per the [HISTORICAL] finding above) may still block it regardless of which path is used, and only the business owner, using their own Google account, can actually attempt it.
- **No GBP exists to audit categories/posts/photos/reviews against (§12's "where one exists and is connected" tasks do not apply today).** Per §12's own instruction ("If no such listing is connected, flag this as a gap and recommend the business owner set one up, rather than assuming its state"), this is recorded as a gap, not worked around.
- **Brand-confusion risk, checked, not found in-repo:** a repository-wide search for "جرثقیل سیروان" (the unrelated crane-service business named in the owner's brief) returned no matches anywhere in this codebase — the site does not currently use that name or conflate the two businesses. The risk is external (SERP/Maps disambiguation if this business is ever listed under a generic "سیروان" search), not a content defect to fix here; noted as a watch item for §5.

---

## 5. Local citation opportunities

- **[VERIFIED] Zero local citations currently exist** for this business beyond the site itself and its Instagram (already in `sameAs`). No Neshan Places listing, no Balad business profile, no Divar listing were found anywhere in the repository (only the unrelated Neshan *developer API key* placeholder noted in §2).
- **[HISTORICAL, from this repo's own prior research, `docs/GROWTH-14-DAY-PLAN.md:30-41`]** identifies **Divar**, **Neshan**, and **Balad** as the three channels that actually matter for Iranian local/vehicle-service discovery today, ahead of Google Maps. This is a pre-existing, owner-adjacent conclusion this phase did not invent; it is cited, not re-derived.
- These three are genuinely relevant to this business's category (vehicle transport/roadside assistance, a locally-searched service) and do not require inventing a storefront — Divar and Balad/Neshan business profiles support service-area/no-public-address listings in the same way a Google SAB does.
- **[LIMITATION]** Creating any of these profiles requires the business owner's own phone number verification and, in most cases, a government ID or business registration document upload — something this execution environment cannot do on the owner's behalf. This phase can only produce the plan (`seo-work/phase-05-local-seo-strategy.md`), not execute the sign-ups.

---

## 6. Local trust signals

- **[VERIFIED, carried from Phase 1, still true]** A named responsible contact person ("مسئول پاسخگویی: آقای خالدیان") is shown on `/contact/`. Three real, published phone lines. 24/7 hours stated consistently in copy and in schema.
- **[VERIFIED — unchanged gap, carried from Phase 1 §7]** No visible social proof. `/reviews/` is a submission form, not a showcase; `content/testimonials.ts` is deliberately empty. This is a genuine trust gap, but per Principle F it must stay empty until real review data exists — not a Phase 5 action item beyond reaffirming the "do not fabricate" boundary.
- **[VERIFIED]** The `localBusinessSchema()`'s `image` array is explicitly restricted to photos tagged `"trust"` in the gallery registry (`lib/schema.ts:31-33`) — i.e. already real operational photos, not stock or generic imagery. No action needed here; noted as a positive, already-correct local-trust signal.

---

## 7. Service-area targeting review

- **[VERIFIED]** `config/site.ts:55-64` `areaServed` = Tehran, Karaj, Eslamshahr, Shahriar, Pardis, Bumehen, Varamin, Pakdasht — and this list matches exactly what the coverage pages in `content/cities.ts` actually implement (`gharb-tehran`, `shargh-tehran`, `shomal-tehran`, `jonub-tehran`, `karaj`, `eslamshahr-shahriar`, `pardis-boomehen`, `forudgah-imam`), plus 12 Tehran-neighborhood sub-pages. No area is claimed in schema/config that lacks a corresponding, genuinely local (non-templated) content page, and no page claims an area outside this list. This satisfies §12's acceptance criterion ("listed service areas on the site match verified operational coverage") **on the site side**; the "match the listing" half of that criterion is moot today because no external listing exists yet (§4/§5).
- Geographic priority (per the brief: Tehran → Karaj → other areas) is reflected in page depth, not just existence: the four Tehran quadrants carry 4-12 neighborhood-level sub-pages' worth of locally-specific content, consistent with Priority 1.

---

## 8. Local content gaps

- **[VERIFIED, found and fixed this session — see implementation log]** `content/cities.ts`, the `forudgah-imam` (Imam Khomeini Airport) entry had `localFaqs: []` — a completely empty FAQ array, thinner than every other coverage page. This is the same class of gap Phase 4 already fixed once for `eslamshahr-shahriar` (commit `4893b92`, Decision 4). Fixed in this phase using only this entry's own already-published facts (its stated 30-45 minute response time, its own flight-priority and airport-parking-transfer sentences from `intro`, its own landmarks) plus two sitewide FAQ policies already published verbatim on every other coverage page (tow-vs-flatbed guidance; 24/7 night-dispatch pricing notice). No new price, address, capability, or operational claim was introduced. See `seo-work/phase-05-implementation-log.md` for the commit and validation evidence.
- **[VERIFIED, not fixed, flagged for a future content session]** The `karaj` entry (`content/cities.ts:167-185`) has only **1** `localFaqs` entry, versus 4-6 for every other coverage page including the airport page after this session's fix. Karaj is the project's own Priority 2 area (`seo-audit.md` §3) — this is a real depth gap on a high-priority page, not touched this session because it would require either new facts (beyond what's safe to infer) or owner input on what Karaj-specific questions to add; left as an open item rather than guessed at.
- No other coverage or neighborhood page was found with an empty or near-empty `localFaqs` array this session (the four Tehran quadrants and `pardis-boomehen` all carry 4-5 genuinely distinct entries each, consistent with Phase 1's duplicate-content finding that this is not templated boilerplate).

---

## 9. Prioritized issue list

Ranked by expected effect on qualified Tehran/Karaj local-search leads, consistent with Principle A:

1. **(Owner decision, not a code fix)** Decide whether to supply an administrative address to `config/site.ts`'s `streetAddress` field **for schema/verification purposes only** (not for public display, not implying a walk-in office) — this is the single input that would let `lib/schema.ts` emit a complete `PostalAddress` and would be required if the owner later attempts a Google SAB or a Neshan/Balad/Divar profile, since all of those require *some* verifiable address even for a no-public-storefront listing. See open questions in `seo-work/phase-05-local-seo-strategy.md`.
2. **(Owner action, requires their own accounts/ID)** Create Divar, Neshan Places, and Balad business profiles — the three channels this project's own prior research already identified as the practical substitute for GBP in this market. Zero code change required; purely an owner-executed sign-up using the plan in the strategy document.
3. **(Owner decision)** Decide whether to attempt a Google Business Profile as a service-area business via the correct flow (`business.google.com/create`, hidden address), given the hypothesis in §4 that the prior rejection may have used the wrong submission path — understanding this may still fail for reasons outside this project's control.
4. **(Content depth, low risk, deferred)** Add 3-4 more FAQs to the `karaj` coverage page to match the depth of every other coverage page, once the owner can confirm or supply Karaj-specific detail beyond what's already safely inferable.
5. **(Already resolved this session)** The `forudgah-imam` empty-FAQ gap — fixed, validated, committed (see implementation log).

---

## 10. Acceptance criteria check (seo-audit.md §12)

| Criterion | Status |
|---|---|
| Listed service areas on the profile and on the site match each other and match verified operational coverage | **Partially met.** Site-side consistency is [VERIFIED] (§7). "Match the listing" is not yet applicable — no listing exists (§4/§5), which is itself the documented gap, not a silent pass. |
| No fabricated review activity (Principle F) — hard stop | **Met.** [VERIFIED] no fake reviews/ratings anywhere in schema or content (§3, §6). |

**Phase 5 audit status: COMPLETE for everything verifiable from the repository and from the owner's stated context.** The remaining acceptance-criterion half (listing-to-site match) is blocked on an owner-executed action (creating a listing) that no connector or credential in this environment can perform — documented as a gap and handed to the owner via the strategy document, consistent with §12's own instruction not to assume a listing's state when none is connected.
