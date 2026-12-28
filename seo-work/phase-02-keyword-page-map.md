# Phase 2 — Keyword-to-Page Map (sirvankhodrobar.ir)

Status: DRAFT — paper mapping only. No URL created, merged, redirected, or deleted. Per Section 18 guardrails, no price is published/changed here; the two owner-confirmed base prices (Tehran flatbed 4.5M toman; Tehran→Karaj 12M toman) are referenced only as context, not republished as current/final.

Evidence basis: live static source inspection of `content/*.ts` (services.ts, services-extra.ts, segments.ts, routes.ts, cities.ts, neighborhoods/*.ts, blog.ts, articles/*.ts, expert/landings.ts) and `app/**/page.tsx` route files [VERIFIED — read directly]; historical GSC snapshot from `seo-work/phase-01-audit.md` Section 4 [HISTORICAL]; no live GSC/SERP pull was available this session (Searchata access not reconfirmed) — current rank/impression/click figures below are HISTORICAL baseline only, never treated as current performance, per Task H.

**Count note [LIMITATION]:** `scripts/seo-audit.mjs`'s last recorded run (Phase 1) reported 103 indexable routes (17 static + 88 data-driven). Rebuilding the inventory directly from current `content/*.ts` files in this session yields a higher count (≈107+), because several content files carry very recent `publishDate`/`dateModified` values (up to 2026-12-23), i.e. content was added after the Phase 1 audit snapshot. This table reflects the CURRENT source as of this session [VERIFIED by direct read]; re-running `node scripts/seo-audit.mjs` is recommended before Phase 3 to get a fresh authoritative count — this is flagged, not silently reconciled.

Priority key (per Phase 2 brief business-priority order): **P1** = Tehran vehicle transport/flatbed; **P2** = Karaj and surrounding areas; **P3** = relevant intercity routes; **P4** = supporting informational content. Assumption [HYPOTHESIS, needs owner confirmation]: "surrounding areas" in P2 is read to include Eslamshahr/Shahriar, Pardis/Bumehen, and Imam Khomeini Airport coverage pages, since the Phase 2 brief's 4-tier list does not separately name them the way Section 3 of seo-audit.md does (Section 3 puts Pardis/Bumehen in its own Priority 3, separate from Karaj). This divergence between the master spec's priority list and the Phase 2 brief's priority list is itself logged as an OPEN QUESTION in the strategy doc.

---

## 1. Core / static commercial pages

| URL | Page type | Primary keyword | Secondary keywords | Search intent | Target location | Conversion goal | Priority | Cannibalization risk | Recommended action | Evidence & confidence |
|---|---|---|---|---|---|---|---|---|---|---|
| / | Homepage | خودروبر تهران | خودروبر، حمل خودرو تهران | Commercial/navigational | Tehran (general) | Call/WhatsApp | P1 | Medium — overlaps with /khodrobar/ on "خودروبر تهران" general intent | Keep homepage as the broad brand+Tehran entry point; let /khodrobar/ own the flatbed-specific commercial query; cross-link, don't duplicate meta titles | [HISTORICAL] GSC: 276 impr/13 clicks/pos 24.81 (28-day snapshot, phase-01-audit.md §4) |
| /khodrobar/ | Service hub (service slug="khodrobar", custom href) | خودروبر کفی تهران | حمل امن خودرو، خودروبر کفی | Commercial | Tehran | Call/WhatsApp | P1 | Medium — see above, and vs. its own 10 segment sub-pages | Primary target URL for "کفی خودروبر تهران" cluster; segments below own narrower car-type intents | [HISTORICAL] GSC: 91 impr/0 clicks/pos 24.52 |
| /estimate/ | Tool/lead page | برآورد قیمت حمل خودرو | تخمین هزینه خودروبر | Commercial (pre-purchase) | Tehran + national | Form submission → lead | P1 | Low | Keep as the cross-site CTA target; already linked from many blog posts | [HISTORICAL] GSC: 17 impr/1 click/pos 13 |
| /pricing/ | Pricing/transparency page | قیمت خودروبر | تعرفه کفی، هزینه حمل خودرو | Commercial | Tehran + national | Call/WhatsApp, trust-building | P1 | Low, but is the single most pricing-sensitive page — see Section 5 pricing-reconciliation open item | No price change without owner confirmation (hard constraint); clarify on paper which base price (4.5M Tehran flatbed vs 12M Tehran→Karaj) belongs in which table section | [HISTORICAL] GSC: 9 impr/0 clicks/pos 64.67; [LIMITATION] exact current live-admin price table not re-verified this session |
| /services/ | Service index | خدمات خودروبر سیروان | لیست خدمات حمل خودرو | Navigational | Tehran | Internal nav → service pages | P1 | Low | Keep as directory; ensure all 8 services (see §2) are linked | [VERIFIED] route exists, app/services/page.tsx |
| /routes/ | Route index | حمل خودرو بین شهری | مسیرهای حمل خودرو | Navigational | National/intercity | Internal nav → route pages | P3 | Low | Keep as directory | [VERIFIED] |
| /expert/ | Expert-assisted service hub | حمل خودرو همراه با کارشناس | کارشناسی خودرو قبل از حمل | Commercial | Tehran + national | Call/WhatsApp | P1 | Low–Medium vs. /services/expert-flatbed/ (same underlying service, two entry points by design per sitemap) | Keep /expert/ as the expert-landing hub (9 sub-pages, §4); confirm /services/expert-flatbed/ and /expert/ don't duplicate the same meta title | [VERIFIED] route exists |
| /coverage/ | Coverage index | محدودههای تحت پوشش خودروبر | مناطق تهران و کرج | Navigational | Tehran + Karaj + surrounding | Internal nav | P1/P2 | Low | Keep as directory for all 20 city/neighborhood pages (§5) | [VERIFIED] |
| /blog/ | Blog index | مجله خودروبر سیروان | راهنمای حمل خودرو | Informational | National | Internal nav → commercial pages | P4 | Low | Keep as directory for 34 posts (§6) | [VERIFIED] |
| /compare/ | Comparison page | مقایسه خودروبر و یدککش | — | Informational/commercial | National | Assist conversion | P4 | Medium — topic overlaps with blog post "yadak-kesh-ya-khodrobar-kafi" | Decide on paper whether /compare/ is a distinct comparison tool or should absorb/link to that blog post; do not merge pages this phase | [VERIFIED] route exists; content not fully read this session [LIMITATION] |
| /faq/ | FAQ page | سوالات متداول خودروبر | — | Informational | National | Assist conversion | P4 | Low | Keep; emits own FAQPage/BreadcrumbList schema per Phase 1 finding | [VERIFIED, phase-01-audit.md] |
| /contact/ | Contact page | تماس با خودروبر سیروان | شماره تماس خودروبر | Transactional | Tehran | Call/WhatsApp/Form | P1 | Low | Keep; dual conversion path already documented in Phase 1 | [VERIFIED, phase-01-audit.md §7] |
| /reviews/ | Reviews page | نظرات مشتریان خودروبر | — | Trust/commercial-assist | National | Assist conversion | P4 | Low | Keep; Phase 1 noted deliberate absence of Review/AggregateRating schema (no fabricated reviews, Principle F) | [VERIFIED, docs/SEO-GSC-CHECKLIST.md] |
| /about/ | About page | درباره خودروبر سیروان | — | Trust/informational | National | Assist conversion | P4 | Low | Keep | [VERIFIED] |
| /gallery/ | Gallery page | گالری خودروبر | تصاویر ناوگان کفی | Trust/informational | National | Assist conversion | P4 | Low | Keep | [VERIFIED] |
| /privacy/ | Privacy policy | — (deliberately noindex) | — | N/A | N/A | N/A | N/A | None | No action — intentional noindex + sitemap exclusion confirmed correct in Phase 1 | [VERIFIED, phase-01-audit.md] |

---

## 2. Services (`/services/[slug]/` and custom-href services) — 8 pages

| URL | Primary keyword | Secondary keywords | Target location | Priority | Cannibalization risk | Recommended action | Evidence |
|---|---|---|---|---|---|---|---|
| /khodrobar/ (service slug "khodrobar", order 0) | کفی خودروبر تهران | — (see §1) | Tehran | P1 | See §1 | See §1 | [VERIFIED] |
| /services/expert-flatbed/ (slug "expert-flatbed", order 1, static route) | حمل خودرو همراه با کارشناس | کارشناسی در محل، کفی خودروبر | Tehran + national | P1 | Medium vs /expert/ hub | Clarify on paper: this page = the single "service description" page; /expert/[slug]/ pages = 9 scenario-specific landing variants linking back here | [HISTORICAL] GSC: 6 impr/2 clicks/pos 6.5 — best average position of any tracked page |
| /services/haml-beynshahri/ (order 2) | حمل خودرو بینشهری | حمل خودرو بین شهری تهران | National/intercity | P3 | Medium vs the 11 /routes/ pages (hub vs spoke, intended) | Keep as intercity hub; ensure it links to all /routes/ pages and doesn't duplicate any single destination's content | [VERIFIED] |
| /services/emdad-khodro/ (order 3) | امداد خودرو تهران | امداد خودرو شبانهروزی | Tehran | P1 | Low | Keep | [VERIFIED] |
| /services/yadak-kesh/ (order 4) | یدک کش تهران | جرثقیل خودرو شبانهروزی | Tehran | P1 | Low–Medium vs /compare/ and blog "yadak-kesh-ya-khodrobar-kafi" | Keep as commercial page; let blog/compare own the comparison intent and link here | [VERIFIED] |
| /services/batri-be-dast/ (order 5) | باتری به دست تهران | استارت خودرو شبانهروزی | Tehran | P1 | Low | Keep | [VERIFIED] |
| /services/tamir-dar-mahal/ (order 6) | مکانیک سیار تهران | تعمیر خودرو در محل | Tehran | P1 | Low | Keep | [VERIFIED] |
| /services/rahasazi-va-winch/ (order 7) | وینچ خودرو تهران | رهاسازی خودرو از گل و برف | Tehran | P1 | Low | Keep | [VERIFIED] |

---

## 3. Khodrobar segments (`/khodrobar/[segment]/`) — 10 pages, all P1, Tehran-based flatbed sub-intents

| Slug | Primary keyword | Target car-type intent | Cannibalization risk | Recommended action |
|---|---|---|---|---|
| haml-khodro-lux | حمل خودرو لوکس با کفی | Luxury/imported cars | Low vs /expert/luxury-vehicle-transport/ (expert variant) | Keep distinct: this = standard flatbed for luxury cars; expert landing = + inspection |
| haml-khodro-sport | حمل خودرو اسپرت با کفی | Low-clearance sports cars | Low | Keep |
| haml-khodro-sefr | حمل خودرو صفر کیلومتر با کفی | New/zero-km cars | Medium vs /expert/zero-km-inspection/ and /expert/dealer-to-home/ | Keep distinct: this = transport only; expert landings = transport + inspection/dealer pickup |
| haml-khodro-tasadofi | حمل خودرو تصادفی با کفی | Accident/damaged cars | Low vs blog "haml-khodro-tasadofi-ba-kafi" (informational) | Keep; blog post should link here, not duplicate commercial copy |
| haml-khodro-kharab | حمل خودرو خاموش و خوابیده | Non-running cars | Low | Keep |
| haml-khodro-barghi | حمل خودرو برقی و هیبریدی | EV/hybrid | Low vs blog "haml-khodro-barghi-hybrid" (informational) | Keep; same pattern as above |
| haml-khodro-classic | حمل خودرو کلاسیک و کلکسیونی | Classic/collector cars | Low | Keep |
| haml-khodro-namayeshgah | حمل خودرو نمایشگاهی و دیلری | Dealers/showrooms/auctions | Medium vs /expert/showroom-pickup/ and /expert/auction-pickup/ | Keep distinct: this = recurring B2B transport contract; expert landings = one-off inspection+pickup |
| tahvil-khodro-sefr-nemayandegi | حمل خودرو صفر از نمایندگی | Dealer-to-home delivery | High vs /expert/dealer-delivery/ and /expert/dealer-to-home/ (near-identical intent, 3 pages) | **Flag for Phase 2 resolution**: three pages target "زیرو کیلومتر از نمایندگی" intent. Recommend on paper: this segment page = plain transport; dealer-delivery = + expert inspection in-city; dealer-to-home = + expert inspection, cross-city. Needs owner/content review before Phase 4 |
| haml-mashinalat-va-khodro-sangin | حمل لیفتراک و خودرو سنگین | Heavy equipment/forklifts/vans | Low | Keep; distinct B2B niche |

---

## 4. Expert landings (`/expert/[slug]/`) — 9 pages, P1, service-variant (not location-bound)

| Slug | Primary keyword | Target location | Conversion goal | Cannibalization risk | Recommended action |
|---|---|---|---|---|---|
| flatbed-with-expert | خودروبر کفی همراه با کارشناس | Tehran + national | Call/WhatsApp | Low–Medium vs /services/expert-flatbed/ | See §2 resolution note |
| zero-km-inspection | کارشناسی خودروی صفر هنگام تحویل | Tehran + national | Call/WhatsApp | Medium — see §3 "tahvil-khodro-sefr-nemayandegi" note | See §3 |
| used-vehicle-inspection | کارشناسی خودروی کارکرده در محل | Tehran | Call/WhatsApp | Low | Keep |
| dealer-delivery | تحویل خودرو از نمایندگی با کارشناس | Tehran | Call/WhatsApp | High — see §3 | See §3 |
| showroom-pickup | تحویل و حمل خودرو از نمایشگاه | Tehran + national | Call/WhatsApp | Medium vs "haml-khodro-namayeshgah" segment | See §3 |
| dealer-to-home | حمل خودرو از نمایندگی تا درب منزل، شهر دیگر | National (intercity) | Call/WhatsApp | High — see §3 | See §3; also linked from /routes/tehran-mashhad/ contextLinks — keep that cross-link |
| luxury-vehicle-transport | حمل خودروی لوکس با کارشناس | Tehran + national | Call/WhatsApp | Low vs haml-khodro-lux segment | Keep distinct (plain transport vs + inspection) |
| imported-vehicle-inspection | کارشناسی خودروی وارداتی | Tehran | Call/WhatsApp | Low | Keep |
| auction-pickup | تحویل و حمل خودروی مزایدهای | Tehran + national | Call/WhatsApp | Medium vs "haml-khodro-namayeshgah" segment | See §3 |

---

## 5. Coverage — cities and neighborhoods (`/coverage/[slug]/`) — 20 pages

### 5a. Tehran quadrant hubs + neighborhoods (P1)

| URL | Primary keyword | Target location | Cannibalization risk | Recommended action | Evidence |
|---|---|---|---|---|---|
| /coverage/gharb-tehran/ | کفی خودروبر غرب تهران | West Tehran | Low vs its 3 neighborhoods (intended hub/spoke) | Keep as hub | [VERIFIED] |
| /coverage/chitgar-jadeh-makhsous/ | خودروبر چیتگر و جاده مخصوص | Chitgar/Jadeh Makhsous | Low | Keep | [VERIFIED] |
| /coverage/sadeghieh-punak/ | خودروبر صادقیه و پونک | Sadeghieh/Punak/Jannatabad | Low | Keep | [VERIFIED] |
| /coverage/ekbatan-azadi/ | خودروبر اکباتان و آزادی | Ekbatan/Azadi/Sattarkhan | Low | Keep | [VERIFIED] |
| /coverage/shargh-tehran/ | کفی خودروبر شرق تهران | East Tehran | Low vs its 3 neighborhoods | Keep as hub | [VERIFIED] |
| /coverage/tehranpars/ | خودروبر تهرانپارس | Tehranpars/Hakimieh | Low | Keep | [VERIFIED] |
| /coverage/narmak-resalat/ | خودروبر نارمک و رسالت | Narmak/Resalat/Farjam | Low | Keep | [VERIFIED] |
| /coverage/piroozi-afsariyeh/ | خودروبر پیروزی و افسریه | Piroozi/Afsarieh | Low | Keep | [VERIFIED] |
| /coverage/shomal-tehran/ | کفی خودروبر شمال تهران | North Tehran | Low vs its 5 neighborhoods | Keep as hub | [VERIFIED] |
| /coverage/saadat-abad-shahrak-gharb/ | خودروبر سعادتآباد و شهرک غرب | Saadatabad/Shahrak-e Gharb | Low | Keep | [VERIFIED] |
| /coverage/niavaran-farmanieh/ | خودروبر نیاوران و فرمانیه | Niavaran/Farmanieh/Aghdasieh | Low | Keep | [VERIFIED] |
| /coverage/tajrish-zaferanieh/ | خودروبر تجریش و زعفرانیه | Tajrish/Zafaranieh/Elahieh | Low | Keep | [VERIFIED] |
| /coverage/pasdaran-heravi/ | خودروبر پاسداران و هروی | Pasdaran/Heravi/Dorous | Low | Keep | [VERIFIED] |
| /coverage/vanak-jordan/ | خودروبر ونک و جردن | Vanak/Jordan/Abbasabad | Low | Keep | [VERIFIED] |
| /coverage/jonub-tehran/ | کفی خودروبر جنوب تهران | South Tehran | Low vs its 1 neighborhood | Keep as hub | [VERIFIED] |
| /coverage/yaftabad-azadegan/ | خودروبر یافتآباد و عبدلآباد | Yaftabad/Abdolabad/Azadegan | Low | Keep | [VERIFIED] |

**Open item [LIMITATION]:** jonub-tehran shows only 1 child neighborhood vs. 3–5 for the other three quadrants — may indicate genuinely thinner real coverage in south Tehran, or an incomplete `content/neighborhoods/jonub.ts` file. Needs owner/operational confirmation before treating as a content gap to fill (do not add a neighborhood page just to look symmetrical — Principle F / SEO-GSC-CHECKLIST explicit "don't do").

### 5b. Karaj and surrounding areas (P2) — the key pricing/cannibalization zone

| URL | Primary keyword | Target location | Cannibalization risk | Recommended action | Evidence |
|---|---|---|---|---|---|
| /coverage/karaj/ | خودروبر کرج | Karaj + Chaloos road | **High** — direct overlap with /routes/tehran-karaj/ (§6) on "حمل خودرو تهران به کرج" / "خودروبر کرج" | **Primary recommended target** for the Karaj commercial cluster and for the owner-confirmed 12M-toman Tehran→Karaj base price, since Karaj is its own named Priority 2 (distinct from "intercity routes" Priority 3) — proposal only, pending owner confirmation of which page should carry pricing | [HISTORICAL] GSC: 43 impr/3 clicks/pos 19.81 — second-best click count of any tracked page |
| /coverage/eslamshahr-shahriar/ | خودروبر اسلامشهر و شهریار | Eslamshahr/Shahriar | Low | Keep | [VERIFIED] |
| /coverage/pardis-boomehen/ | خودروبر پردیس و بومهن | Pardis/Bumehen | Low | Keep — historically the best-performing coverage page | [HISTORICAL] GSC: 64 impr/6 clicks/pos 5.47 — best avg. position + most clicks of any coverage page |
| /coverage/forudgah-imam/ | امداد خودرو فرودگاه امام خمینی | Imam Khomeini Airport | Low | Keep; 24/7 framing already distinct | [VERIFIED] |

---

## 6. Intercity routes (`/routes/[slug]/`) — 11 pages (P3, except tehran-karaj below)

| URL | Primary keyword | Target location | Priority | Cannibalization risk | Recommended action | Evidence |
|---|---|---|---|---|---|---|
| /routes/tehran-mashhad/ | حمل خودرو تهران به مشهد | Mashhad | P3 | Low | Keep; has richest content (comparison section, return-route section) | [HISTORICAL] GSC landing page in Phase 1 list |
| /routes/tehran-shomal/ | حمل خودرو تهران به شمال | Mazandaran/Gilan | P3 | Low | Keep; thinnest content of the set (no faqs/whyFlatbed yet) — note as content-depth gap, not a Phase 2 action | [VERIFIED] |
| /routes/tehran-isfahan/ | حمل خودرو تهران به اصفهان | Isfahan | P3 | Low | Keep | [VERIFIED] |
| /routes/tehran-shiraz/ | حمل خودرو تهران به شیراز | Shiraz | P3 | Low | Keep; cross-links to tehran-kish | [VERIFIED] |
| /routes/tehran-tabriz/ | حمل خودرو تهران به تبریز | Tabriz | P3 | Low | Keep | [VERIFIED] |
| /routes/tehran-ahvaz/ | حمل خودرو تهران به اهواز | Ahvaz | P3 | Low | Keep | [VERIFIED] |
| /routes/tehran-rasht/ | حمل خودرو تهران به رشت | Rasht | P3 | Low (overlaps loosely with tehran-shomal, different specific city) | Keep | [VERIFIED] |
| /routes/tehran-kerman/ | حمل خودرو تهران به کرمان | Kerman | P3 | Low | Keep | [VERIFIED] |
| /routes/tehran-qom/ | حمل خودرو تهران به قم | Qom | P3 | Low | Keep | [VERIFIED] |
| /routes/tehran-kish/ | حمل خودرو تهران به کیش | Kish Island | P3 | Low | Keep; unique sea-crossing/landing-craft angle | [HISTORICAL] GSC landing page in Phase 1 list |
| /routes/tehran-karaj/ | حمل خودرو تهران به کرج | Karaj | **P2** (reclassified from P3 — see §5b) | **High** — same cluster as /coverage/karaj/ | **Not the recommended primary target for the Karaj cluster or its price** on paper; proposal: narrow this page's angle to one-way relocation/long-distance-style Tehran→Karaj moves distinct from /coverage/karaj/'s local-dispatch framing, or flag for owner decision on consolidation. No page action taken this phase | [VERIFIED route; no GSC data seen in Phase 1 landing-page list specifically for this slug — LIMITATION] |

---

## 7. Blog posts (`/blog/[slug]/`) — 34 pages, P4 (informational, assists conversion via internal links)

All blog posts are informational intent; none should carry pricing or compete with commercial pages for transactional queries. Each row's "Recommended action" is about internal linking to the commercial page it should feed, per its own `relatedService`/`cluster` field where present.

| Slug | Cluster | Related service | Cannibalization risk | Recommended action |
|---|---|---|---|---|
| kharabi-khodro-dar-otoban | امداد خودرو اضطراری | emdad-khodro | Low | Link to /services/emdad-khodro/ |
| batri-be-rah-andazi-amn | امداد خودرو اضطراری | emdad-khodro | Low | Link to /services/emdad-khodro/ |
| yadak-kesh-ya-khodrobar-kafi | امداد خودرو اضطراری | khodrobar | Medium vs /compare/ (same topic, comparison table) | Confirm on paper that /compare/ and this post don't duplicate the same comparison; if they do, this post should defer to /compare/ as canonical comparison and narrow to a shorter explainer |
| hazine-haml-khodro-beynshahri | حمل خودرو بینشهری | haml-beynshahri | Low | Link to /services/haml-beynshahri/ and /pricing/ (already does) |
| haml-khodro-automatic | حمل خودرو بینشهری | khodrobar | Low | Link to /khodrobar/ |
| checklist-tahvil-khodro-be-khodrobar | حمل خودرو بینشهری | haml-beynshahri | **High** vs "cheklist-tahvil-khodro" (articles, cluster "کفی خودروبر") — near-duplicate checklist topic, different cluster tag | Flag for content review: differentiate (e.g. this = intercity handover checklist; the other = general local handover checklist) or consolidate on paper before Phase 4 |
| barname-bime-haml-khodro | حمل خودرو بینشهری | haml-beynshahri | Low | Link to /services/haml-beynshahri/ |
| cheklist-tahvil-khodro | کفی خودروبر | khodrobar | **High** — see above | See above |
| chera-ghabl-az-tahvil-karshenasi | کفی خودروبر | khodrobar | Medium — part of a 6-post "همراه با کارشناس" cluster together with mazaya-haml-khodro-hamrah-karshenas, khodro-ra-ghabl-az-haml-karshenasi-konim, tafavot-karshenasi-sefr-va-karkarde — all informational on inspection, should all funnel to /services/expert-flatbed/ and /expert/ landings, not compete with each other | Confirm each targets a distinct question; link all to /services/expert-flatbed/ |
| eshtebahat-rayej-tahvil-khodro | کفی خودروبر | khodrobar | Low | Link to /khodrobar/ |
| guides-practical: haml-khodro-charkh-ghofl-tormoz-barghi | راهنمای حمل با کفی | khodrobar | Low | Link to /khodrobar/haml-khodro-barghi/ and /khodrobar/haml-khodro-tasadofi/ |
| guides-practical: haml-khodro-bedoon-sooeich | راهنمای حمل با کفی | khodrobar | Low | Link to /khodrobar/ |
| guides-practical: haml-khodro-bedoon-hozoor-malek | حمل خودرو بینشهری | haml-beynshahri | Low | Link to /services/haml-beynshahri/ |
| haml-khodro-ba-kafi-dar-tehran | کفی خودروبر | khodrobar | Medium vs /khodrobar/ itself (broad Tehran flatbed topic) | Keep informational (neighborhood-by-neighborhood guide), link to /khodrobar/ and relevant /coverage/ pages — do not let it out-rank /khodrobar/ for the core commercial query |
| haml-khodro-barghi-hybrid | کفی خودروبر | khodrobar | Low vs /khodrobar/haml-khodro-barghi/ segment (informational vs commercial, intended split) | Link to that segment page |
| haml-khodro-lux-ba-kafi | کفی خودروبر | khodrobar | Low vs /khodrobar/haml-khodro-lux/ segment (intended split) | Link to that segment page |
| haml-khodro-tasadofi-ba-kafi | کفی خودروبر | khodrobar | Low vs /khodrobar/haml-khodro-tasadofi/ segment | Link to that segment page |
| haml-shasi-boland-pickup-ba-kafi | حمل شاسیبلند و پیکاپ | khodrobar | Low | Link to /khodrobar/ |
| hazine-kafi-khodrobar | کفی خودروبر | khodrobar | Medium vs /pricing/ (pricing-adjacent informational topic) | Must not state specific current prices; link to /pricing/ and /estimate/ for actual numbers |
| kafi-khodrobar-chist | کفی خودروبر | khodrobar | Low (definitional/"what is" — informational, distinct from /khodrobar/'s transactional intent) | Link to /khodrobar/ |
| khodro-ra-ghabl-az-haml-karshenasi-konim | کفی خودروبر | khodrobar | Medium — see "همراه با کارشناس" cluster note above | See above |
| khodrobar-parking-zirzamini-fazaye-mahdood | خودروبر در فضای محدود | yadak-kesh | Low | Link to /services/yadak-kesh/ |
| khodrobar-shabane-roozi-tehran | امداد خودرو اضطراری | khodrobar | Low | Link to /khodrobar/ |
| madarek-vorood-khodro-be-kish | حمل خودرو بینشهری | khodrobar | Low vs /routes/tehran-kish/ (informational vs commercial, intended split) | Link to /routes/tehran-kish/ |
| mazaya-haml-khodro-hamrah-karshenas | کفی خودروبر | khodrobar | Medium — see "همراه با کارشناس" cluster note | See above |
| rahnama-entekhab-khodrobar-motabar | انتخاب خودروبر | khodrobar | Low | Link to /khodrobar/ and /about/ (trust signals) |
| rahnama-kharid-khodro-az-namayeshgah | کفی خودروبر | khodrobar | Low vs /khodrobar/haml-khodro-namayeshgah/ segment | Link to that segment page |
| rahnama-kharid-khodro-az-shahr-digar | حمل خودرو بینشهری | khodrobar | Medium — **note**: this slug was a historical GSC landing page (`/blog/rahnama-kharid-khodro-az-shahr-digar/`, phase-01-audit.md §4) and still exists at the same slug, so no discrepancy here despite earlier concern; also conceptually close to /expert/dealer-to-home/ | Link to /expert/dealer-to-home/ |
| tafavot-karshenasi-sefr-va-karkarde | کفی خودروبر | khodrobar | Medium — see "همراه با کارشناس" cluster note | See above |
| tahvil-khodro-sefr-az-nemayandegi (file: tahvil-khodro-sefr-nemayandegi.ts) | کفی خودروبر | khodrobar | **High** — informational counterpart to the already-flagged 3-way "dealer delivery" cluster (§3/§4) | Link clearly to ONE of /khodrobar/tahvil-khodro-sefr-nemayandegi/, /expert/dealer-delivery/, /expert/dealer-to-home/ depending on exact reader scenario; do not link ambiguously to all three |
| tehranGuides: estelam-ghimat-khodrobar-tehran | راهنمای حمل خودرو در تهران | khodrobar | Low | Link to /khodrobar/ and /estimate/ |
| tehranGuides: ersal-location-khodrobar-bozorgrah-tehran | راهنمای حمل خودرو در تهران | khodrobar (implied) | Low | Link to /contact/ and /khodrobar/ |
| tehranGuides: haml-khodro-be-tamirgah-tehran | راهنمای حمل خودرو در تهران | khodrobar (implied) | Low [LIMITATION — content not read this session, title/slug inferred from relatedPosts reference only] | Verify content directly before Phase 4; likely link to /khodrobar/ |
| tehranGuides: haml-khodro-kam-ertefa-tehran | راهنمای حمل خودرو در تهران | khodrobar (implied) | Low [LIMITATION — same as above] | Verify content directly before Phase 4; likely link to /khodrobar/haml-khodro-sport/ |

---

## 8. Summary counts [VERIFIED by direct source read this session]

- Static core pages: 15 indexable (+1 intentionally-noindex /privacy/)
- Services: 8
- Khodrobar segments: 10
- Expert landings: 9
- Routes: 11
- Coverage (cities + neighborhoods): 20 (8 city/area hubs + 12 neighborhoods)
- Blog posts: 34 (21 standalone article files + 3 practicalGuides + 4 tehranGuides + 6 posts defined directly in blog.ts)

**Total indexable routes located and classified in this table: 107.** This does not match the Phase 1 audit script's last recorded 103 — see the Count note above. No route in this total was left unclassified; every row above carries a page type, intent, and priority.
