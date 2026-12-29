# Phase 5 — Local SEO & Google Business Profile: Strategy

**Branch:** `seo/phase5-local-seo-gbp`. Built on the findings in `seo-work/phase-05-local-seo-audit.md` — read that first; this document does not repeat its evidence.

## 1. Guardrails this plan operates inside (recap, binding)

- No physical storefront, customer-facing office, or address is invented. Sirvan has an administrative address only, with no walk-in capability.
- No claim that a GBP exists or is verified, anywhere, until it genuinely does.
- No misleading Business Profile (e.g. presenting a service-area business as a storefront to game the local pack).
- Sirvan Khodrobar (خودروبر سیروان) is never conflated with the unrelated "جرثقیل سیروان" crane business.
- Any change to listed service areas requires business-owner confirmation (seo-audit.md §12).
- No fabricated reviews, ratings, citations, or trust signals (Principle F) — already satisfied today; this plan must not regress it.

## 2. Google Business Profile — recommended path, explicitly conditional

This plan does **not** claim GBP is achievable, and does **not** instruct creating one. It records the one procedural option worth the owner testing, given the evidence in the audit's §4:

1. **If** the owner wants to try again, the correct entry point is `business.google.com/create`, selecting **"I deliver goods and services to my customers"** (service-area business), not "Add a missing place" (which is for a fixed, publicly visible location and is plausibly why the earlier attempt was rejected — a hypothesis, not a certainty).
2. A service-area business still requires Google to verify a real address, but that address is **never shown publicly** — only the declared service-area cities are shown. This is structurally compatible with "administrative address only, no walk-in," which a storefront listing is not.
3. This still may not succeed: this repository's own earlier research (`docs/GROWTH-14-DAY-PLAN.md`, [HISTORICAL]) concluded GBP registration/verification is not available for Iranian businesses at all, for reasons outside this business's control (sanctions/account-restriction related) and outside what this phase could re-verify live (`seo-work/phase-05-local-seo-audit.md` §4, [LIMITATION]).
4. **Decision required from the owner:** attempt it (low cost — free, owner's own account, ~10 minutes) and report the outcome, or treat it as not worth retrying and focus fully on item 3 below. Either answer is acceptable; this plan does not assume one.
5. **If and only if** a profile is ever successfully created and verified: audit its categories/service-area settings/photos against this site's content (per seo-audit.md §12's "where one exists" tasks), add its URL to `lib/schema.ts`'s `sameAs` array, and never add review/rating schema until real reviews exist on it.

## 3. Iranian local-citation plan (the higher-confidence track)

Independent of whether GBP ever works, create owner-controlled, free business profiles on the three channels this project's own prior research already identified as the actual local-discovery channels in this market (`docs/GROWTH-14-DAY-PLAN.md`):

| Channel | What it needs | Owner action |
|---|---|---|
| **دیوار (Divar)** | Phone verification; service-area category (no storefront needed) | Owner creates a free business page at divar.ir using the exact published NAP (name, phone, service area list from `config/site.ts`) |
| **نشان (Neshan) Places** | Phone verification; can be a service-area listing | Owner registers the business at platform.neshan.org or the consumer Neshan app's "add business" flow — distinct from the existing `NESHAN_API_KEY` developer key already in `.dev.vars.example`, which is for the site's own map/routing feature and unrelated |
| **بلد (Balad)** | Phone verification; free profile + blue-check ownership verification per the repo's own `docs/GROWTH-14-DAY-PLAN.md:85` note | Owner registers at business.balad.ir |

For each, once live: use the *exact* name/phone/service-area wording already in `config/site.ts` and `content/cities.ts` (no new facts to invent), and add the resulting profile URL to `lib/schema.ts`'s `sameAs` array as a small, low-risk follow-up commit — this is the only code change this track implies, and only after the listing is real.

## 4. NAP / schema completion — one open decision

`streetAddress` stays empty until the owner decides. Two distinct options, not a single "fill it in":

- **Option A — leave empty.** No downside for a business with no public address to show; current schema is already honest and functional without it.
- **Option B — add an address, for schema/verification use only, never rendered as a visitable location.** Would let `lib/schema.ts` emit a complete `PostalAddress` and would be a prerequisite if the owner later attempts GBP-SAB or a Divar/Neshan/Balad profile that asks for a registered address. This is **not** the same as claiming a walk-in office — the site's own `/contact/` copy and schema would still describe it as a service-area business, never a storefront.

This plan takes no position on which option the owner prefers; it is listed as Open Question #8 below.

## 5. Local content gaps — plan

- `forudgah-imam` empty-FAQ gap: **done this session** (commit `e3990bc`), reusing only already-published facts plus two sitewide FAQ policies, mirroring Phase 4's Decision 4 precedent exactly.
- `karaj` thin-FAQ gap (1 entry vs. 4-6 elsewhere, on a Priority-2 page): **deferred**, pending either owner input on Karaj-specific questions or a future content session willing to extrapolate conservatively from the existing Tehran-quadrant pattern. Not fixed this session because the city's distinctive facts (vs. the already-stated 25-40 min response time and چالوس road context) weren't established enough this session to reuse safely without inventing new claims.

## 6. Brand-confusion mitigation (جرثقیل سیروان)

No in-repo content currently conflates the two businesses (verified, audit §4). No site change is proposed. The only actionable mitigation is **external**: once any Divar/Neshan/Balad/GBP profile is created, the category and name should be entered precisely as "خودروبر سیروان" / "Sirvan Khodrobar" (vehicle transport), never shortened to a bare "سیروان" that a directory might auto-match against the unrelated crane business. This is a one-line instruction for whoever fills out those forms, not a code change.

## 7. Risks

- Overclaiming service areas on any future listing could generate unqualified leads (seo-audit.md §12's own stated risk) — mitigate by copying `areaServed` from `config/site.ts` verbatim, never expanding it on the listing beyond the site.
- A failed second GBP attempt costs only the owner's time (no fee, no site change) — low risk to attempt once, per §2.
- Adding a `streetAddress` without clear owner intent about public-vs-verification-only use could accidentally start describing Sirvan as a walk-in business — mitigate by keeping `/contact/` copy as service-area language regardless of what §4's decision resolves to.

## 8. Open Questions Requiring Business-Owner Confirmation (feeds `seo-progress.md`)

8. Do you want an administrative address added to `config/site.ts`'s `streetAddress` field, understood explicitly as schema/verification-only, never displayed as a walk-in location? (§4 above)
9. Do you want to attempt a Google Business Profile again via the service-area-business flow (`business.google.com/create`, hidden address), understanding it may fail for reasons outside this project's control? (§2 above)
10. Approval to proceed with creating Divar, Neshan Places, and Balad business profiles under your own accounts, using the exact NAP already published on the site? (§3 above — these require your own phone/ID verification; this project can prepare the exact text to use but cannot create the accounts itself)
11. Any Karaj-specific detail (common breakdown spots, specific neighborhoods beyond "میدان توحید"/"فردیس", anything else locally distinctive) to use for closing the `karaj` thin-FAQ gap? (§5 above)

## 9. Acceptance criteria mapping (seo-audit.md §12)

- *"Listed service areas... match verified operational coverage"*: already true on-site (audit §7); this plan does not change `areaServed` anywhere without owner confirmation (§7 guardrail above), consistent with the approval requirement.
- *"No fabricated review activity"*: this plan adds zero review/rating content anywhere; it explicitly defers rating schema until a real listing exists and accrues real reviews.
