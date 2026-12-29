# Phase 4 — Owner Review (Content Architecture & On-Page Implementation)

**Reviewer scope:** Read-only review. No source or content file was modified; no git commit was created; `main` was not touched. Covers branch `seo/phase4-content-architecture` (off `seo/phase3-technical-fixes` @ `2ff124f`, itself on `main` @ `3157cdd`, which remains untouched).

**Evidence base for this review:** full reads of `seo-audit.md` (master spec, incl. section 11 'PHASE 4'), `seo-progress.md`, `seo-work/phase-04-content-audit.md`, `seo-work/phase-04-content-plan.md`, `seo-work/phase-04-implementation-log.md`, the cannibalization section of `seo-work/phase-02-strategy.md` (section 3-5), and the intro/cross-references in `seo-work/phase-03-technical-audit.md`; full `git show` diffs of all 7 Phase 4 commits; direct reads of the current source for `content/cities.ts` (all entries), `content/neighborhoods/jonub.ts` and `content/neighborhoods/shomal.ts` (comparator), the `tehran-karaj` entry in `content/routes.ts`, and the `dealer-delivery`/`dealer-to-home` entries in `content/expert/landings.ts`; a read-only re-run of `node scripts/seo-audit.mjs`.

**Commits read in full (`git show`), oldest to newest:**
1. `9d4cb41` - shargh-tehran / shomal-tehran hub FAQ enrichment (1 to 5 each)
2. `3aa0cfd` - tehran-karaj route FAQs sharpened toward relocation intent
3. `d29d2b8` - tehran-karaj vs. coverage/karaj intent split + reciprocal link
4. `f6af50a` - zero-km dealer-delivery segment: inspection language removed, link added
5. `602f602` - expert/dealer-delivery tightened to in-city scope, reciprocal link added
6. `56cc6a4` - jonub-tehran hub FAQ enrichment (1 to 5)
7. `d4ee6af` - documentation only (adds the three Phase 4 docs + the existing Phase 4 row/summary in `seo-progress.md`); no live content changed

[VERIFIED by direct `git log 2ff124f..seo/phase4-content-architecture` and `git show` on each SHA]

---

## 1. What actually changed, in plain language

Six commits touched live content; one commit only added documentation. No page was created, merged, or deleted, and no price number anywhere on the site was touched (confirmed by reading every diff line-by-line).

- **Three Tehran/south-Tehran coverage pages got a deeper FAQ section.** `/coverage/shargh-tehran/`, `/coverage/shomal-tehran/`, and `/coverage/jonub-tehran/` each had only one FAQ before this phase; each now has five, matching `/coverage/gharb-tehran/`'s existing depth. The new questions are the same four for every page - how fast can you reach me, which neighborhoods do you cover, tow truck or flatbed, do you dispatch at night - reworded with each area's own street/highway names. No new prices, no new coverage claims beyond what the site already said elsewhere. [VERIFIED]
- **The Tehran-Karaj route page (`/routes/tehran-karaj/`) was rewritten to stop competing with the Karaj coverage page.** Its opening paragraph, one FAQ, and a new short link to `/coverage/karaj/` were changed so the page now reads as moving a car between Tehran and Karaj rather than roadside help in Karaj. Two new FAQs were also added about zero-km dealer pickup and house-move relocation. [VERIFIED]
- **The three getting-a-car-from-a-dealership pages were separated.** The no-inspection delivery page (`/khodrobar/tahvil-khodro-sefr-nemayandegi/`) had its copy rewritten to drop inspection-service language (digital paint-thickness gauge, UV light, inspector defect reports) that duplicated the inspected pages, and gained a link to the inspected version for customers who want one. The in-city inspected page (`/expert/dealer-delivery/`) had one sentence edited to stop implying it also serves customers who live in another city, and gained a link to the intercity version plus a return link from that intercity page. [VERIFIED]
- **Two small template files were touched only to render the new links** (`app/khodrobar/[segment]/page.tsx`, `app/expert/[slug]/page.tsx`) - no visual redesign, just a paragraph block that only appears when a page sets the new optional `contextLinks` field. [VERIFIED]

No homepage, pricing, estimator, services-directory, or expert-flatbed-parent content was changed - those were read and found already correct (see section 9).

---

## 2. Before/after, page by page

(Persian originals kept, English gloss added; quoted or closely paraphrased from the actual current source. Single quotes below mark quoted text.)

### `/coverage/shargh-tehran/`, `/coverage/shomal-tehran/`, `/coverage/jonub-tehran/`
- **Before:** each hub's `localFaqs` had exactly 1 question (e.g. shargh-tehran only asked whether the team comes as far as the Damavand road). Title, meta description, intro, and landmarks were unchanged by this phase.
- **After:** 4 more FAQs appended to each, using facts already published for that area (its own `responseTime` field, its own landmark list, the site's existing 24/7 + night-rate policy). Example (jonub-tehran, new): 'کدام محلههای جنوب تهران را پوشش میدهید؟' -> 'میدان شوش، نازیآباد، یافتآباد، ترمینال جنوب و بازار خودروی چراغ برق...' (Which south Tehran neighborhoods do you cover? -> Shoosh Square, Nazi-abad, Yaftabad, South Terminal and the Cheragh Bargh car market). Nothing about title, meta, pricing, or URL changed.

### `/routes/tehran-karaj/`
- **Before:** intro read (translated): Tehran and Karaj are practically one continuous urban area; flatbed arrival time in Karaj is usually 25-40 minutes - read like a local roadside-response page, the same pitch as `/coverage/karaj/`. First FAQ: how fast does a flatbed reach Karaj.
- **After:** intro now reads (translated): Tehran and Karaj are connected by the Karaj freeway and the distance is short; because of this, most requests on this route are point-to-point moves between a specific origin and destination, not help for a sudden breakdown. Most common request types: zero-km dealership delivery, moving a broken-down or crashed car to a repair shop, and moving a car during a household relocation between the two cities. First FAQ is now a disambiguation question: is this page for moving a car between Tehran and Karaj, or for breakdown help in Karaj - directs breakdown cases to `/coverage/karaj/`. A new link block was added: if your car broke down inside Karaj or on the Chalus road and you need immediate help, not a move between two cities, the Karaj and Chalus-road coverage page responds faster. Two more FAQs were added (zero-km delivery; relocation moves). `metaTitle`/`metaDescription`/`title`/`distance`/`duration`/`notes`/`whyFlatbed` and the second FAQ (pricing) are byte-identical to before (confirmed by direct comparison of the current file against the diff's unchanged context).

### `/coverage/karaj/` - not touched this phase (used here only as the comparison point)
- Current text (unchanged): title 'کرج و جاده چالوس' (Karaj and the Chalus Road); intro frames the page around roadside breakdown response in Karaj/Mehrshahr/Fardis and on the Chalus road; its only FAQ is about calling in from a no-signal spot on the Chalus road.

### `/khodrobar/tahvil-khodro-sefr-nemayandegi/` (zero-km dealer delivery, no inspection)
- **Before (excerpt, translated):** Our expert inspects the car at the dealership with a digital paint-thickness gauge and UV light, documents the full body condition, and if you approve, the car is loaded directly onto the flatbed - described an inspection service.
- **After (excerpt, translated):** The team transports this route on a flatbed: the car is loaded directly from the dealership lot and moved to your door without touching the ground on its own wheels. Before loading, the chassis number and accessories are checked against your invoice. If you also want a professional body/paint inspection before signing for delivery, that service is offered separately - with a new link to `/expert/dealer-delivery/`. The FAQ asking whether the body and paint are inspected now explicitly answers no, this service is just transport. The equipment list dropped the paint-thickness gauge/UV light and now lists only the flatbed ramp and soft rim straps.

### `/expert/dealer-delivery/` (in-city, with inspection)
- **Before:** Many of our customers are at work or live in another city.
- **After:** Many of our customers are at work or, for any reason, cannot personally be present at the dealership - the or-live-in-another-city clause (which belonged to the intercity page's territory) was removed. A new link paragraph was added: this service is designed for delivery within the same city; if you bought the car from another city or the dealership is far from where you live, see the from-dealership-to-your-door-even-from-another-city service -> `/expert/dealer-to-home/`.

### `/expert/dealer-to-home/` (intercity, with inspection) - only one line changed
- The only change made to this record was adding `dealer-delivery` to its own `relatedSlugs` list (so the two pages link to each other). Title, audience line (a buyer who bought from another city or a far-away dealership), hero points (official waybill on the intercity route), and FAQs are untouched.

---

## 3. Verifying the Karaj distinction (Decision 4)

| | `/coverage/karaj/` | `/routes/tehran-karaj/` |
|---|---|---|
| Title | کرج و جاده چالوس (Karaj and the Chalus Road) | حمل خودرو تهران به کرج (Transporting a car from Tehran to Karaj) |
| First paragraph reads as | Local roadside dispatch across Karaj/Mehrshahr/Fardis and the Chalus road | Point-to-point transfer between two cities: dealer delivery, workshop transfer, relocation moves |
| First FAQ | No signal on the Chalus road - how do I reach you | Is this page for moving a car between Tehran and Karaj, or breakdown help in Karaj (explicit disambiguation, links to the coverage page) |
| Cross-link | none added this phase | new line directing roadside-breakdown readers to `/coverage/karaj/` |

**Conclusion: [VERIFIED]** - a reader can tell which page they're on from title + first paragraph alone, the exact acceptance bar the Phase 4 plan itself set. Matches Decision 4: neither URL merged, redirected, or deleted; `/coverage/karaj/` kept the primary-commercial role; `/routes/tehran-karaj/` carries the intercity/relocation intent.

---

## 4. Verifying the three dealer-delivery pages (Decision 6)

| Page | Inspection? | Scope | Distinct language actually present |
|---|---|---|---|
| `/khodrobar/tahvil-khodro-sefr-nemayandegi/` | No | Either | FAQ states outright: خیر، این خدمت صرفاً حمل خودرو (no, this service is transport only) |
| `/expert/dealer-delivery/` | Yes | In-city | Link text: این خدمت برای تحویل در همان شهر طراحی شده است (this service is designed for delivery within the same city) |
| `/expert/dealer-to-home/` | Yes | Intercity | Audience line: خریداری که خودرو را از شهرستان یا نمایندگی دور خریده است (a buyer who bought from another city or a far-away dealership); hero point: بارنامهی رسمی در مسیر بینشهری (official waybill on the intercity route) |

All three boundary statements are present in the current source, each distinct, each consistent with Decision 6. **[VERIFIED]**

**Reciprocal links - partially bidirectional, worth noting:**
- `/expert/dealer-delivery/` <-> `/expert/dealer-to-home/`: genuinely bidirectional. `dealer-delivery`'s `relatedSlugs` already listed `dealer-to-home` before this phase; this phase added `dealer-delivery` to `dealer-to-home`'s own `relatedSlugs`, plus a new inline link paragraph on `dealer-delivery` pointing to `dealer-to-home`. **[VERIFIED]**
- `/khodrobar/tahvil-khodro-sefr-nemayandegi/` -> `/expert/dealer-delivery/`: one-directional only. The segment page gained a new link to `dealer-delivery`, but `dealer-delivery`'s own `relatedSlugs` (`zero-km-inspection`, `dealer-to-home`, `showroom-pickup`) does not include the segment page, and no link back was added. **[VERIFIED - gap, not a misrepresentation]**: no Phase 4 document claimed this particular link was reciprocal (only the delivery/dealer-to-home pair was described that way), so this isn't a false claim, just an incomplete connection worth closing in a follow-up commit.

---

## 5. Verifying the South Tehran content (Decision 7)

Direct side-by-side read of `content/neighborhoods/jonub.ts` (south Tehran's one neighborhood sub-page, `yaftabad-azadegan`) against `content/neighborhoods/shomal.ts` (north Tehran, 5 sub-pages):

- `yaftabad-azadegan` has 3 scenario blocks (breakdown on the Azadegan highway; starting/ending a trip on the Saveh road; moving a crashed car to a body shop) and 3 FAQs - real street/highway names (Yaftabad, Abdol-abad, Azadegan highway, Ayatollah Saeedi highway, Saveh road, start of the Tehran-Qom freeway), no invented areas.
- `saadat-abad-shahrak-gharb` (one of shomal.ts's 5 entries, read directly) has the same shape: 3 scenarios, 3 FAQs, the same level of street-level specificity.

**Finding, independently confirmed: [VERIFIED]** - jonub.ts's single entry is not shallower in content quality than its north-Tehran comparator; the gap between south Tehran and the other quadrants is in how many such entries exist (1 vs. 5 for shomal; gharb/shargh reported elsewhere at 3 each - that specific count is per project docs, not independently reopened by this review, since this review read jonub.ts and shomal.ts directly but did not reopen gharb.ts/shargh.ts). No operational claim in jonub.ts looks fabricated or unverifiable - it reuses the same style of claim (official waybill, insured transport) already used sitewide, not a new guarantee.

No new neighborhood page was created: confirmed independently via `git diff --stat` across all 7 commits - `content/neighborhoods/*.ts` was not touched at all this phase. **[VERIFIED]**

The hub-level fix (jonub-tehran's FAQ count 1 to 5, commit `56cc6a4`) is the only south-Tehran change; it matches the pattern used for shargh/shomal in commit `9d4cb41`. **[VERIFIED]**

---

## 6. Was Tehran-first prioritization (Decision 5) actually followed?

Commit order and what each worked on:

1. `9d4cb41` - Tehran (shargh/shomal hubs)
2. `3aa0cfd`, `d29d2b8` - Karaj
3. `f6af50a`, `602f602` - dealer-delivery cluster (spans in-city and intercity scenarios; not a geography-tier item)
4. `56cc6a4` - other existing local area (south Tehran)
5. (Workstream E, intercity, not started)

This is the Tehran -> Karaj -> other-local-area -> intercity order Decision 5 calls for, with the dealer-delivery cluster (a service-intent fix touching both in-city and intercity scenarios equally) reasonably sequenced in between. Pardis/Bumehen - the area Decision 5 names for explicit protection - was independently re-read this session and found unchanged: 5 FAQs, full landmark and scenario list intact, nothing thinned. **[VERIFIED]**: Tehran-first prioritization was respected in the order effort was actually spent, and the one area it explicitly protects was not touched.

One gap worth flagging: `eslamshahr-shahriar`, an other-local-area in the same Decision-5 tier as jonub-tehran, currently has an empty `localFaqs` array (`localFaqs: []`) - thinner than jonub-tehran's pre-fix state (1 FAQ) - and was not reviewed, fixed, or documented as deferred anywhere in the three Phase 4 documents. Not a guardrail violation (nothing was removed or made worse), but a real content-depth gap in the same priority tier that Decision 5 asks to be covered after Karaj, and it was missed. **[NOT VERIFIED - new finding, not previously logged]**

---

## 7. New or unresolved keyword-cannibalization risk

The Phase 2 strategy document (`seo-work/phase-02-strategy.md` section 3) logged exactly four cannibalization clusters. Checking each against this phase's actual commits:

| Cluster | Phase 2 risk | Status after Phase 4 |
|---|---|---|
| 3.1 `/services/expert-flatbed/` vs. 9 `/expert/[slug]/` pages | Medium | Already resolved in the live source before Phase 4 started (confirmed by the Phase 4 audit); not touched this phase; still fine. |
| 3.2 `/coverage/karaj/` vs. `/routes/tehran-karaj/` | High | **Resolved this phase** (commits `3aa0cfd`, `d29d2b8` - see section 3). |
| 3.3 zero-km segment vs. `dealer-delivery` vs. `dealer-to-home` | High | **Resolved this phase** (commits `f6af50a`, `602f602` - see section 4). |
| 3.4 Blog near-duplicates (`cheklist-tahvil-khodro` vs. `checklist-tahvil-khodro-be-khodrobar`; the 6-post with-expert cluster; `hazine-kafi-khodrobar` next to `/pricing/`) | Medium/High | **Still unresolved** - no blog or article file was touched by any of the 7 Phase 4 commits (confirmed by reading every diff). Phase 2 scoped this to a later phase, and it maps to the still-unstarted Workstream E, so this is a known, not silent, gap - but it remains open. |

**No new cannibalization cluster was introduced.** One lighter-weight observation: the four newly-enriched FAQ sets (gharb/shargh/shomal/jonub hubs) reuse a near-identical four-question template, reworded per area. Because each targets a different geographic query, this is not classic keyword cannibalization (two pages competing for one query) - it's closer to a formulaic-phrasing pattern across pages, worth a light copy-editing pass later so the four hub FAQs don't read as a template filled in four times, but it is not a ranking-competition risk. **[VERIFIED - no new cannibalization; 3 of 4 logged clusters now resolved, 1 of 4 still open]**

---

## 8. Claims in the new copy that need owner sign-off before going live

The implementation log states Items AWAITING_APPROVAL: None. That is true for the narrow guardrails it checked (no new price, no new URL, no new service area) - independently confirmed, none of the 6 content commits touch a price literal, a URL, or add a new area. But reading the actual new Persian copy line-by-line surfaces several claims that are new, or newly prominent, which the master spec's own Principle D (use verified service details) and Phase 4 task list (ensure every claim is operationally true, do not describe availability that has not been verified with the business) would want confirmed before this content is treated as final:

1. **New operational-process claim** - `/khodrobar/tahvil-khodro-sefr-nemayandegi/`: پیش از بارگیری، شمارهٔ شاسی و متعلقات خودرو با مشخصات فاکتور شما تطبیق داده میشود (Before loading, the chassis number and accessories are checked against your invoice). A new, specific process promise - worth a quick owner confirmation this check is actually standard practice.
2. **Unverified demand-frequency claim** - `/routes/tehran-karaj/`: جابهجایی خودرو هنگام اسبابکشی... یکی از رایجترین درخواستهای این مسیر است (moving a car during a house move is one of the most common requests on this route). No data source is cited for most common - reads as an assertion, not a measured fact. Needs owner confirmation or should be softened.
3. **New equipment claim** - same page: تسمه نرم مخصوص رینگ صفر (soft straps specifically for new rims) replaces the removed inspection-equipment list. Minor, but new equipment language that wasn't stated before - worth a quick yes/no from the owner.
4. **Restated warranty-preservation claim, now in FAQ form** - `/routes/tehran-karaj/`: کارکرد صفر و شرایط گارانتی خودرو حفظ میشود (the zero-km odometer reading and warranty conditions are preserved). Already existed on the page before Phase 4 (in `whyFlatbed`); Phase 4 just restated it as a FAQ answer, so lower risk, but now more visible - worth the owner re-confirming it still holds.
5. **Response-time and night-dispatch claims, now repeated on three more pages** - the 20-45 minute response window and the 24/7 + night-rate policy already appear elsewhere on the site, but this is the first time they appear in FAQ form on `/coverage/shargh-tehran/`, `/coverage/shomal-tehran/`, and `/coverage/jonub-tehran/`. Lower risk since the underlying facts were already live and owner-approved elsewhere, flagged here per the instruction to check every claim independently rather than trust the log.

None of these are price or service-area violations, and none breach the Section 5/17 guardrails literally. But items 1-3 are new assertions not flagged AWAITING_APPROVAL that arguably should have been, under the spirit of Principle D. **Recommend the owner review and confirm items 1-3 explicitly before this content is considered final; items 4-5 are lower-priority re-confirmations.**

---

## 9. Pages deliberately left unchanged, and why

| Page(s) | Reason given |
|---|---|
| `/` (homepage) | Audited; already correctly differentiates from `/khodrobar/` on the Tehran flatbed query; no issue found. |
| `/khodrobar/` | Audited; no overlap found with the expert/inspection cluster; no issue found. |
| `/services/` | Audited; intentionally light directory page; no issue found. |
| `/services/expert-flatbed/` | Audited; strongest-executed page per the audit; already the correct canonical parent of the 9 `/expert/[slug]/` pages; no issue found. |
| `/pricing/`, `/estimate/` | Audited; both already explain pricing logic in words with zero hardcoded price literals; flagged high-risk-to-touch and deliberately left alone. |
| 7 other `/services/[slug]/` pages | **Not individually audited** this session - Phase 2 rated them low cannibalization risk. |
| 12 neighborhood sub-pages under gharb/shargh/shomal | **Not individually audited** this session beyond Phase 1's confirmation they aren't templated boilerplate. |
| Pardis/Bumehen (`pardis-boomehen`) | Explicitly re-checked and confirmed untouched/undiminished, per the Decision 5 protection requirement. |
| `eslamshahr-shahriar` | **Not mentioned in any Phase 4 document.** Has an empty FAQ list (see section 6) - left unchanged with no stated reason. |
| Workstream E (`/routes/[slug]/` besides `tehran-karaj`, `/blog/*`, other informational pages) | Deliberately not started - lowest priority per the owner's execution order; its own guardrail is touch minimally. |

---

## 10. Workstream E status and recommendation

**Confirmed genuinely not started.** Across all 7 commits, the only `routes.ts` entry touched is `tehran-karaj` (Workstream B); no `/blog/[slug]/` file, no `content/articles/*` file, and no other `/routes/[slug]/` entry appears in any diff. **[VERIFIED]**

**Recommendation: do not mark Phase 4 COMPLETE yet.** Two things tie Workstream E to the master spec's own Phase 4 acceptance bar (section 11: cannibalization conflicts from Phase 1/2 are resolved in the live content, not just on paper):
- Cannibalization cluster 3.4 (blog near-duplicates) is one of the four originally-logged clusters and is still open - a documentation/content read-through task, low effort, but explicitly named in the acceptance criterion's scope.
- The `eslamshahr-shahriar` gap found in section 6 sits in the same other-local-areas tier Decision 5 asks to be covered.

Both are small, bounded, low-risk pieces of work (a 2-3-page spot-check plus one blog read-through, per the existing Workstream E plan, plus one FAQ enrichment pass matching the pattern already used four times). Given the low effort and that one of the four logged cannibalization clusters is still open, the risk of finishing before declaring Phase 4 COMPLETE is low and the documentation benefit is real. Recommend executing Workstream E (or formally re-scoping/deferring cluster 3.4 and the `eslamshahr-shahriar` gap to a named future phase, with the owner's sign-off that this is acceptable) before changing Phase 4's status.

---

## 11. Phase 4 acceptance-criteria checklist

**[LIMITATION]** The task's 15 acceptance criteria from Section 13 could not be matched to any file in this repository. `seo-audit.md`'s actual Phase 4 section is section 11 (not 13) and lists only 3 short acceptance-criteria bullets. `seo-work/phase-04-content-audit.md` and `phase-04-implementation-log.md` both reference a separate business owner's Phase 4 Execution Prompt (containing Decisions 4-7, Workstreams A-E, and presumably the 15-item/section-13 checklist) as their source - that document does not exist anywhere in this repo (confirmed by a repo-wide search for execution prompt and Decision 4/5/6/7); it was evidently given to the implementer outside of version control. This checklist therefore evaluates the 15 criteria as stated in this review's task brief, against the evidence gathered above, rather than against a verified source document.

| # | Criterion | Status | Reason |
|---|---|---|---|
| 1 | Every priority page reviewed against the Phase 2 map | **NOT VERIFIED** | Workstreams A-D's pages were reviewed, but Workstream E's priority-tier-4 pages (intercity/informational) were not reviewed at all. |
| 2 | Every high-priority issue fixed or deferred-and-documented | **NOT VERIFIED** | Cluster 3.4 (blog) is deferred-and-documented; the `eslamshahr-shahriar` empty-FAQ gap (section 6) was neither fixed nor documented as deferred anywhere. |
| 3 | Karaj distinction implemented/documented | **VERIFIED** | Confirmed by direct source read of both pages (section 3) and by commits `3aa0cfd`/`d29d2b8`. |
| 4 | Dealer-delivery intents preserved | **VERIFIED** | Confirmed by direct source read of all three pages (section 4); one link is one-directional but no intent was merged or lost. |
| 5 | South Tehran gaps addressed/documented | **VERIFIED** | Hub FAQ parity fixed; neighborhood entry-count gap explicitly documented, not hidden (section 5). |
| 6 | Priority Tehran content reviewed/improved where evidence supports | **VERIFIED** | Homepage/khodrobar/services/expert-flatbed/pricing/estimate audited; shargh/shomal hubs improved. |
| 7 | Existing high-value content protected | **VERIFIED** | Pardis/Bumehen confirmed untouched; audit script held at 107/0/0 through all 6 content commits. |
| 8 | Internal links relevant and documented | **VERIFIED** | New links are genuine and commit-documented; the one one-directional link (section 4) is a minor completeness gap, not a false claim. |
| 9 | Metadata/headings aligned to the approved architecture | **VERIFIED** | No title/metaTitle/H1/URL was changed anywhere in the 6 content commits - confirmed line-by-line. |
| 10 | No unsupported business claims introduced | **NOT VERIFIED** | Section 8 found several new operational/demand claims not flagged for owner review. |
| 11 | No unapproved pricing changes | **VERIFIED** | No price literal added, removed, or changed in any of the 6 content commits; `/pricing/`/`/estimate/` untouched. |
| 12 | No unapproved URL/redirect/merge/deletion | **VERIFIED** | No URL, canonical, or redirect file touched; confirmed via full diff review and `git diff --stat`. |
| 13 | All changes reviewed and relevant checks passed | **VERIFIED** | Each commit documents its own audit-script/`tsc`/diff check; this review independently re-ran `node scripts/seo-audit.mjs` and got the same 107 routes / 0 ERROR / 0 WARN. |
| 14 | All deliverables saved | **VERIFIED** | `phase-04-content-audit.md`, `phase-04-content-plan.md`, `phase-04-implementation-log.md` all exist and were read in full. |
| 15 | `seo-progress.md` accurately reflects final state | **VERIFIED** | Existing Phase 4 row/summary matches the commits found; it did not separately call out the two new gaps found by this review (section 6, section 8) until this review's own additive addendum. |

---

## Technical-health check (supporting evidence only - not a content-quality proxy)

`node scripts/seo-audit.mjs` was re-run read-only for this review: **107 routes (17 static + 92 data-driven), 0 ERROR / 0 WARN** - unchanged from every commit's own reported baseline. This is cited as one input among several, per the task's instruction: it confirms nothing broke mechanically (titles, canonicals, sitemap, link integrity), but it says nothing about whether the Persian copy reads as intended or whether the four owner decisions were faithfully executed - that assessment rests on the direct source reads in sections 3-6 above, not on this script.

---

## Follow-up Review (Session 2, 2026-12-29) — response to Section 6 and Section 8 findings

This follow-up was written after the business owner reviewed this document's Section 6 and Section 8 findings and issued explicit, binding decisions. It appends to, and does not alter, the original review above.

### Response to Section 6 — empty `eslamshahr-shahriar` FAQ

**Owner Decision 4: FIX NOW.** [IMPLEMENTED] `content/cities.ts`'s `eslamshahr-shahriar` entry gained 5 `localFaqs` entries (commit `4893b92`), built only from that entry's own existing fields (`responseTime`, `landmarks`) and two sitewide policies already published identically on sibling hubs (night-rate table; official waybill for intercity transport). No price, response time, coverage claim, or capability was invented. **Correction to this review's own Section 6 framing:** direct re-reading of `lib/price-faqs.ts` and `pricing/data/city-tariffs.ts` found the page was never rendering with literally zero FAQs — `eslamshahr-shahriar` is in `COVERAGE_TARIFF_CITIES`, so a price FAQ was already auto-merged in via `mergePriceFaq()`. The actual gap, now closed, was the absence of area-specific FAQs that every sibling hub has.

### Response to Section 8 — unflagged operational/demand claims

**Owner Decisions 1-3: APPROVED.** The business owner has confirmed, as the first-party source of their own operational facts, that: (1) invoice/chassis-number matching is genuine standard practice; (2) the "most common request" statement reflects actual operational experience; (3) soft rim straps are available and used. Per the owner's explicit instruction, these three facts are recorded as **OWNER_APPROVED** — a first-party-confirmed category, distinct from SOURCE_VERIFIED (independently confirmed against code/content) and from UNVERIFIED. No percentage, statistic, survey result, legal guarantee, or universal-applicability claim was added beyond the approved scope; the existing copy already matched this boundary on re-read, so no content edit was required for this item. See `seo-work/phase-04-final-validation.md` for the consolidated record.

### Corrected acceptance-criteria basis

The table in Section 7 above evaluated 15 criteria sourced from an execution-prompt document this review could not locate in the repository (see the [LIMITATION] note preceding that table). Direct reading of `seo-audit.md` §11 ("PHASE 4 — CONTENT ARCHITECTURE AND ON-PAGE IMPLEMENTATION") this session found that section's actual, documented Acceptance Criteria are only two:
- "Every priority page's content matches its assigned Phase 2 intent and contains no unverified claims."
- "No pricing is published without satisfying Section 5."

Against these two, as of this session:
- **Pricing criterion: VERIFIED.** No pricing file or value was touched in any Phase 4 commit; `git diff --stat 2ff124f..HEAD` names only `content/*.ts` and two `app/**/page.tsx` template files — no `pricing/` or `/estimate/` file appears.
- **Content/intent criterion: substantially VERIFIED, with one named residual limitation.** Workstreams A-D's pages, the `eslamshahr-shahriar` FAQ, and the identified Workstream E cluster items all match their assigned intent and carry no claim beyond OWNER_APPROVED or SOURCE_VERIFIED facts. The residual gap is 2 unnamed blog posts (`phase-04-content-plan.md` Session 2 addendum) that Phase 2 referenced without naming — never shown to carry any actual issue, but not individually re-confirmed either. Carried forward as a documented, non-blocking limitation, not silently waived.

### Items this follow-up does not re-open

Section 3 (Karaj distinction), Section 4 (dealer-delivery boundaries), and Section 5 (south-Tehran hub parity) were already VERIFIED in the original review and are unaffected by this follow-up.
