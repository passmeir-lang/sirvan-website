# Sirvan Khodrobar — Audit, Fixes & Verification Report

Scope: code-level audit and implementation on the supplied archive (`sirvan-seo-content-updated.zip`, Next.js 15.5 / React 19 / TypeScript / Tailwind, static export for Cloudflare Pages + Pages Functions).
Everything below marked **Verified** was executed in the sandbox. Anything marked **Not verified** was not run and needs manual/real-device checking.

---

## 1. Executive summary

| Area | Result |
|---|---|
| Online routing & geocoding | **Was completely broken** (every provider URL was corrupted to `` `{{https://…}}` ``, so every fetch hit a relative URL and failed). Fixed. In a local preview, Tajrish → Vanak now returns a real road route (7.4 km, matching the public OSRM response of 7,385.8 m). |
| GPS | **Was blocked site-wide** by `Permissions-Policy: geolocation=()` in `public/_headers`. Fixed (`geolocation=(self)`). |
| Tehran price cap | Implemented as a post-calculation cap on the transport part of the final displayed range. 3,744 Tehran combinations tested: 0 breaches. |
| Insurance / bill of lading | Now strictly intercity-only, derived from coordinates (not service name). Before: every local Tehran estimate silently included ≥500,000 Toman of “بارنامه و بیمه‌نامه”. |
| Price inflation root cause | Multiplicative chaining of vehicle × condition × night × holiday × traffic (e.g. ×2.28) plus document fees on local trips. Local trips now use additive surcharges; intercity untouched. |
| Mobile navigation | No mobile/tablet menu existed (blog reachable only from footer). Added an accessible drawer + desktop active-page state. |
| Contrast / design tokens | `text-primary-500` (#3A3F4E) was used as muted text on dark surfaces at **1.69:1**. Replaced by a new `primary-300` (7.9:1). Undefined tokens `text-2xs`, `primary-400`, `accent-300` (used in 50+ places but never compiled) are now defined. |
| Map | Center-pin confirm mode (Snapp-style), labelled markers, lazy-loaded MapLibre. `/estimate` First Load JS 469 kB → 201 kB. |
| Neshan (Iranian provider) | Integrated through a server-side Pages Functions proxy (key never reaches the browser). **Not live-tested** — no API key available. Tested with a mocked upstream. |
| Checks | TypeScript 0 errors · ESLint 0 errors (1 pre-existing intentional warning) · 348 + 71 + validate + 108 tests passing · `next build` success (89 HTML files). |

---

## 2. Findings by severity

### Critical
1. **C1 – Corrupted provider URLs** (`lib/routing.ts`, `lib/geocoding.ts`): ORS, GraphHopper, OSRM, MapTiler, Photon and Nominatim URLs were template strings wrapped in `{{…}}`. Online routing/geocoding never worked; every distance was haversine × 1.45, every search used the local list only.
2. **C2 – Geolocation disabled** by `Permissions-Policy: geolocation=()`; the “موقعیت من” button and the map GPS control could never work.
3. **C3 – Bill of lading & insurance charged on local Tehran trips**: `documentFeesApply()` ignored trip scope, and the estimator asked for vehicle value on local trips. Default value ⇒ +500,000 Toman on every local kafi estimate.
4. **C4 – Inflated local estimates**: surcharges compounded multiplicatively on base + distance (lux 1.35 × accident 1.35 × night 1.25 = ×2.28). A 45 km lux/accident/night Tehran trip was 14.4 M Toman.
5. **C5 – Service name forced “intercity”**: choosing the “حمل بین‌شهری” service set `intercity=true` even for two points in Tehran (→ intercity tariff + documents).
6. **C6 – No mobile navigation**: header nav was `hidden lg:block`; blog, pricing, FAQ, gallery, about were reachable on phones only via the footer.

### High
7. **H1 – Contrast**: #3A3F4E on #16181D/#0E0F12 = 1.69–1.83:1 in Estimator (43 uses), ComparisonEngine (16), QuoteRequest (10), LocationPicker (8), VehiclePicker (5), Advisor (4); LeadForm dark placeholder `primary-600` (invisible); ExpertCta subtitle on dark used an undefined colour.
8. **H2 – Undefined Tailwind tokens**: `text-2xs` (49 uses / 16 files), `text-primary-400`/`bg-primary-400` (6 files), `border-accent-300` (admin) produced no CSS (text fell back to inherited size/colour).
9. **H3 – Estimator state bugs**: route promise had no `catch` (loader could stick); stale route responses could overwrite newer selections; `reset()` didn’t clear add-ons or the quote category; vehicle value survived local↔intercity switches.
10. **H4 – StickyActionBar** was `aria-hidden` but still focusable when hidden.
11. **H5 – Location picker**: no combobox semantics/keyboard support, no clear button, no manual address details, GPS result not reverse-geocoded, Nominatim used for type-ahead (violates its usage policy).
12. **H6 – Map**: MapLibre statically imported (302 kB page chunk), long-press and click could both fire, markers distinguishable by colour only, no keyboard way to place a point.

### Medium
13. **M1 – Emdad (roadside)**: general minimum 600,000 > service max 500,000 ⇒ contradictory “+100k floor” then “−100k cap” rows.
14. **M2 – WhatsApp message** lacked distance, approximate flag, trip type, address details; mentioned nothing about cap.
15. **M3 – Photon** returned English names (browser `Accept-Language`); fixed with `lang=default`.
16. **M4 – Header** had no active-page indication; 8 items at 1024 px were tight.
17. **M5 – No skip link** to main content.
18. **M6 – Customer invoice view**: if all rows were internal (e.g. tow truck with 0 km), the visible breakdown summed to 0.

### Low / informational
19. **L1 – Motorcycle transport does not exist** in this codebase. It was deliberately retired earlier (filtered out in `pricing/services.ts` `guardedServices` and in `pricing/migrate.ts`). I did **not** re-add it (no pricing model/business data exists to do so honestly). Decision needed from the business.
20. **L2 – Marketing copy** (Hero, WhySirvan, /khodrobar, Footer) promises “بیمه حمل” generally. With the new rule, an insurance policy is only issued for intercity trips. I did not rewrite SEO copy; please confirm what coverage applies to local trips and adjust wording if needed.
21. **L3 – Lint warning** for `<img>` in `Logo.tsx` is intentional for static export (left as is).

---

## 3. UI/UX defects corrected
- Dark-surface muted text: `text-primary-500/400` → `text-primary-300` in Estimator, Advisor, LocationPicker, QuoteRequest, VehiclePicker, ComparisonEngine, ExpertCta (dark card), LeadForm (dark tone hint + placeholder). Light-surface uses (#3A3F4E on white = 10.5:1) were left unchanged after checking each context.
- New tokens in `tailwind.config.ts`: `primary-400 #5C6273` (6.1:1 on white), `primary-300 #A7ADBD` (7.9:1 on #16181D, 8.5:1 on #0E0F12), `accent-300 #F8C366`, `fontSize.2xs` 11px / 18px line-height. Verified by compiling Tailwind and scanning every `className` (only false positives with commas remained — confirmed present in CSS).
- Map skeleton has the same height as the map (no layout shift when it loads).
- Estimator: distance badge (“مسیر واقعی رانندگی” vs “تقریبی — …”), trip type, cap notice, approximate-distance notice, notice when the intercity service is used on a same-city route.
- Skip link “پرش به محتوای اصلی” + `main#main-content`.

## 4. Mobile navigation
- New `components/shared/MobileNav.tsx` (drawer), `HeaderNav.tsx` (desktop, active state), `nav-items.ts` (single source).
- Breakpoints: < 1024 px logo + **منو** + Call; 1024–1279 px 5 primary links + منو; ≥ 1280 px all 8 links, no menu button. Call button is always the most prominent element.
- Drawer: `role="dialog"`, `aria-modal`, `aria-labelledby`, button `aria-expanded/aria-controls/aria-haspopup`, focus moves into the panel, Tab is trapped, Escape and backdrop close, focus returns to the button, body scroll locked, closes on route change and when resized to ≥1280 px, `aria-current="page"`, ≥48 px targets, safe-area padding, rendered via portal (the header’s `backdrop-filter` would otherwise clip a fixed child).
- Groups: خدمات (kafi, expert, all services, intercity, coverage) · قیمت (estimate, pricing, compare) · اطلاعات (**blog**, FAQ, gallery, about, contact). Call + WhatsApp at the bottom.
- Sticky Call/WhatsApp bar hides while the drawer is open and is now `inert` when hidden.
- **Verified (headless Chromium on the built `out/`)**: no horizontal overflow at 360/768/1024/1280/1440; links visible per breakpoint as above; on /blog/ the “مجله” link is `aria-current`; drawer opens, `aria-expanded=true`, body overflow hidden, focus stays inside after 25 Tabs, Escape closes and returns focus, sticky bar `inert` at top and active after scroll.

## 5. Pricing diagnosis and revised formulas
Before (local Tehran kafi):
`(base 3,500,000 + 43,000 × km) × vehicle × condition × timing × night × holiday × traffic + document fees(500,000 per started 1 B Toman of value)`.

After:
1. **Trip scope** from coordinates (`pricing/trip-scope.ts`): both points inside an approximate Tehran municipal polygon ⇒ `tehran-local`; same urban area (nearest city < 35 km for both) ⇒ `local`; otherwise `intercity`. The engine overrides `intercity` from `tripScope`.
2. **Local surcharges are additive** (`pricing/local-rules.ts` `LOCAL_SURCHARGE_MODE`): `S = (base + distance + add-ons) × serviceCoef`; each factor adds `S × (f − 1)`. Intercity remains multiplicative (unchanged).
3. **Documents/insurance/waybill only if `intercity`** (`documentFeesApply(rules, service, intercity)` – the `intercity` argument is mandatory; calculator also gates legacy insurance/waybill).
4. **Floor never exceeds the service cap** (`floor = min(max(minPrice, minimumCharge), maxPrice)`).
5. **Tehran cap** (`applyTehranCap` in `pricing/engine.ts`) runs after the full estimate (floor, VAT, rounding, range):
   `separate = inspection − bundle discount` (or yadak add-ons); `transport = value − separate`.
   If `transportHigh > 5,000,000`: expected = min(expected, cap); low = min(low, expected); high = cap; a visible row “سقف برآورد داخل تهران” with the negative difference is appended so the breakdown still sums to the total; info warning + explanation added. Quote-only (توافقی) results are never touched.
   - Eligible services: kafi, expert-flatbed, intercity (when route is local), yadak, emdad, battery, repair, winch (`TEHRAN_CAP_SERVICE_IDS`).
   - **Assumption (configurable)**: `CAP_INCLUDES_SEPARATE_SERVICES = false` – the fixed 3,500,000 vehicle-inspection fee is shown separately and not squeezed under the transport cap. Set to `true` if the business wants the whole bill capped.

## 6. Before / after examples (default config; output of the same probe on the baseline commit and on the new code)

| Case | Before | After |
|---|---|---|
| Kafi, Tehran, 8 km, sedan, running | 4,350,000 (incl. 500,000 docs) | 3,850,000 |
| Kafi, Tehran, 25 km, sedan | 5,100,000 | 4,600,000 |
| Kafi, Tehran, 45 km, lux, accident, night | 14,400,000 (13.3–15.5 M) | **5,000,000** (real estimate 10.6 M, capped) |
| Kafi, Tehran, 30 km, SUV, not running, night | 9,600,000 | **5,000,000** (real 7.9 M) |
| Kafi, Tehran, 60 km, sport, accident, night | 16,850,000 | **5,000,000** (real 11.85 M) |
| Expert-flatbed, Tehran, 20 km + inspection | 8,350,000 | 7,850,000 = 4,350,000 transport + 3,500,000 inspection |
| “Intercity” service but both points in Tehran, 15 km | 4,400,000 (+docs) | 3,900,000, no docs |
| Non-Tehran local (e.g. inside Mashhad), 20 km lux/accident/night | 10,450,000 | 8,500,000 (no cap — not Tehran) |
| Intercity Tehran → Isfahan 450 km sedan | 18,500,000 | 18,500,000 (unchanged) |
| Kafi Tehran → Mashhad 900 km lux/accident | 56,700,000 | 56,700,000 (unchanged) |
| Tow truck 25 km Samand | 2,450,000 | 2,450,000 |
| Emdad | 500,000 (with +100k/−100k noise rows) | 500,000 (clean) |

Interpretation: the cap is reached by expensive vehicle/condition combinations on long Tehran trips; ordinary trips are priced below it by the real formula. Whether 3.5 M base + 43k/km is the right local tariff is a business decision — the code does not change those numbers.

## 7. Cap verification (**Verified**, `scripts/estimator-rules-tests.mts`)
- 3,744 Tehran-local combinations: 8 services × 8 vehicle types × 4 conditions × 7 distances (0–60 km) × 3 surcharge sets × inspection on/off. Cap applied in 2,601.
- 0 cases where transport high > 5,000,000; 0 cases where low ≤ expected ≤ high fails; 0 cases where layer sum ≠ total or customer-visible sum ≠ expected price; 0 cases where an uncapped Tehran result differs from the same request computed without cap.
- Intercity results identical to the legacy path; non-Tehran local trips never capped.
- End-to-end (headless Chromium): Tajrish → Vanak, lux, accident ⇒ screen shows 5,000,000 with the cap row and notice; the WhatsApp message carries the same numbers and the cap line.

## 8. Insurance & bill-of-lading rules
- Single decision point: `documentFeesApply(rules, service, intercity)`; calculator gates `document-fees`, legacy `insurance`, `waybill` on `request.intercity`; engine derives `intercity` from coordinates.
- The vehicle-value step appears **only** for intercity trips; value is cleared when the route stops being intercity, and is never sent to the engine when ineligible.
- Persian explanation states the purpose of each document and that the row is a mandatory operational charge for intercity (not an optional selection). No legal guarantee is claimed.
- WhatsApp: value and document amount included only when present on an intercity estimate.
- Tests: all services × {tehran-local, local} with a stale `intercity:true` and 5.5 B value ⇒ 0 document rows; transitions intercity→local→intercity→local ⇒ `[true,false,true,false]`.

## 9. Map provider evaluation
| Provider | Findings (from public docs) | Decision |
|---|---|---|
| **Neshan Platform** | Search `GET /v3/search` (Persian, `term` + `lat/lng` bias), Reverse `GET /v5/reverse` (formatted address, street, neighbourhood, municipality zone), Directions `GET /v2/direction/no-traffic` (distance, duration, encoded polyline). Header `Api-Key`; keys are scope/domain restricted (error 484), quota errors 481/482. Pay-as-you-go with a trial credit. Data is OSM-based plus Neshan edits. Web SDK is a mapbox-gl v1 fork (separate web key). | **Primary for search, reverse geocoding and routing**, via server-side proxy. |
| **Balad** | No public developer API documentation found. | Not integrable. |
| **Map.ir** | Has REST APIs (`x-api-key`), a viable alternative. | Documented as fallback option; not integrated. |
| **OSRM public demo** | Free, no key, demo-grade SLA. | Fallback routing. |
| **ORS / GraphHopper** | Need keys (env). | Optional fallbacks (existing code, URLs fixed). |
| **Photon** | Free, OSM, Persian names with `lang=default`. | Fallback autocomplete. |
| **Nominatim** | Policy forbids client-side autocomplete. | Only on explicit Enter. |
| **Tiles** | Kept MapLibre + existing OpenFreeMap/MapTiler style (OSM data, street & alley level in Tehran). Neshan tiles would require their SDK/web key; not done. |

## 10. Mapping & geocoding features implemented
- Neshan proxy: `functions/api/geo/{search,route,reverse}.ts` + `server/geo.ts` (GET only, same-origin check, Iran bounds validation, 7 s upstream timeout, edge cache 1 d / 7 d / 30 d, error mapping, polyline decode + thinning). `503 not_configured` when no key → client remembers and skips proxy for the session.
- Client chains: search Neshan → MapTiler (if key) → Photon → Nominatim (explicit only) → local list; reverse Neshan → Nominatim; route Neshan → ORS → GraphHopper → OSRM → offline.
- Location picker: WAI-ARIA combobox (↑/↓, Enter, Escape, `aria-activedescendant`), 350 ms debounce, AbortController for stale requests, search bias near the origin, loading/empty/“press Enter for full search” states, polite live region, clear-text and clear-location buttons, manual address details field (not stored in recent/saved), GPS with permission-denied message, accuracy warning > 150 m and reverse geocoding, recent + saved locations preserved.
- Map: center-pin confirm mode (tap re-centres, “تأیید این نقطه به‌عنوان مبدأ/مقصد” button, live reverse-geocoded label), labelled markers “مبدأ/مقصد” with distinct shapes, draggable markers keep address details, solid line for real route / dashed for approximate, WebGL failure message, lazy loading.
- Persian normalization: Arabic ي/ك/ة/أ/إ, Persian/Arabic digits → Latin for queries.

## 11. Routing accuracy & fallback
- Routes requested only on coordinate change (typing address details does not refetch), cached to ~11 m, sequence guard against out-of-order responses, guaranteed `finally` to clear the loader.
- `RouteResult.approximate`, `straightKm`, `provider`; UI labels approximate distance and the result screen warns that price will be confirmed. Offline fallback: urban ×1.4 / intercity ×1.28 road factor.
- Pricing uses the same `route.distanceKm` that is displayed.
- **Verified**: OSRM real route in preview; mocked total outage ⇒ approximate result and proxy marked unavailable.

## 12. Accessibility & RTL
Contrast fixes (§3), skip link, drawer dialog semantics/focus trap, `aria-current`, combobox, live regions, `role="alert"` for GPS errors, marker text labels (not colour only), keyboard-operable point selection, `inert` sticky bar, 44–48 px targets in new controls, coordinates rendered `dir="ltr"`. **Not verified**: screen reader (NVDA/VoiceOver/TalkBack) passes, 200 % zoom on all pages, reduced-motion on every animation.

## 13. Performance & SEO safeguards
- `/estimate` First Load JS 469 kB → **201 kB** (MapLibre loaded on demand). Shared JS unchanged at 103 kB.
- No new routes/pages; `/api/geo/*` sends `X-Robots-Tag: noindex`; metadata, canonical, sitemap, robots, structured data untouched.
- Search debounced, aborted when stale; geo responses edge-cached.
- **Not measured**: Lighthouse/CWV, real network latency of Neshan.

## 14. Modified files
New: `pricing/trip-scope.ts` (scope classification), `pricing/local-rules.ts` (cap & surcharge config), `server/geo.ts`, `functions/api/geo/{route,search,reverse}.ts` (Neshan proxy), `components/shared/{MobileNav.tsx,HeaderNav.tsx,nav-items.ts}` (navigation), `scripts/estimator-rules-tests.mts` (71 tests), this report.
Modified: `pricing/engine.ts` (scope normalisation, Tehran cap), `pricing/calculator.ts` (additive local surcharges, docs gate, floor clamp), `pricing/document-fees.ts` (intercity parameter), `pricing/types.ts` (tripScope/tehranCap), `pricing/customer-view.ts` (cap label, empty-view fix), `lib/routing.ts` (fixed URLs, Neshan, approximate flag, cache), `lib/geocoding.ts` (fixed URLs, Neshan, abort/near/explicit, Photon lang), `lib/locations.ts` (normalisation, `detail`), `lib/comparison.ts` (tehran-local scope), `components/estimator/{Estimator,LocationPicker,Advisor,QuoteRequest,VehiclePicker}.tsx`, `components/compare/ComparisonEngine.tsx`, `components/map/RouteMap.tsx`, `components/shared/{Header,StickyActionBar,LeadForm}.tsx`, `components/expert/ExpertCta.tsx`, `components/admin/sections-tools.tsx` (simulator scope, unused import), `app/layout.tsx` (skip link), `tailwind.config.ts`, `public/_headers`, `server/env.d.ts`, `.dev.vars.example`, `package.json` (`test:estimator` in `check:pricing`), `scripts/yadak-tariff-tests.mts` (old expectation “kafi local pays documents” replaced by intercity + local cases).

## 15. Tests executed (actual results)
| Suite | Baseline | Now |
|---|---|---|
| `test:yadak` | 347 pass / 0 fail | 348 pass / 0 fail |
| `test:estimator` (new) | — | 71 pass / 0 fail |
| `validate:pricing` | pass | pass |
| `audit:pricing` | 108 pass / 0 fail | 108 pass / 0 fail |
| Headless Chromium on built `out/` | — | header/drawer checks at 5 widths, estimator flow, no page errors |

## 16. TypeScript & lint
`tsc --noEmit`: 0 errors (baseline 0). `next lint`: 0 errors, 1 warning (`<img>` in Logo, pre-existing/intentional); baseline had 3 warnings. Prettier clean on all changed files.

## 17. Production build
`next build`: success, 89 HTML files in `out/`. (`npm run build` additionally runs image optimisation — not re-run.)

## 18. Cloudflare compatibility
Static export unchanged; new endpoints are Pages Functions in the existing `functions/` tree using only `fetch` and `caches.default`; existing `_middleware.ts` only guards `/api/admin*`. Free plan compatible (each geo request = one Function invocation; cached at edge). **Not verified on a real Pages deployment.**

## 19. Limitations / setup
- `NESHAN_API_KEY` (server key with Search, Reverse, Direction no-traffic scopes) must be set in Pages → Settings → Environment variables. Without it everything still works via fallbacks.
- Optional: `NEXT_PUBLIC_MAPTILER_KEY`, ORS/GraphHopper keys.
- Tehran polygon is an approximation of the municipal boundary (slightly buffered); edge suburbs may need tuning.
- Cap assumptions in `pricing/local-rules.ts` (service list, separate inspection) need business sign-off.
- Motorcycle service and marketing insurance wording: business decisions (§2 L1, L2).
- OSRM public server is a demo service without SLA.

## 20. Needs real-device / production testing
Neshan live responses & quota; GPS on iOS Safari/Android Chrome over HTTPS; touch panning of the map inside the scrolling page; safe-area on notched phones; screen readers; Lighthouse; WhatsApp deep link on devices; edge cache behaviour.

## 21. Deployment checklist
1. Set `NESHAN_API_KEY` (Production + Preview); restrict the key in the Neshan panel.
2. Deploy to a Preview branch; open `/api/geo/search?q=تجریش&lat=35.7&lon=51.4` from the site (same origin) → `ok:true`; from another origin → 403.
3. `/estimate`: Tajrish → Vanak: distance badge “مسیر واقعی رانندگی”, trip type “داخل شهر تهران”, no value/document step, price ≤ 5,000,000 transport.
4. Tehran → Isfahan: value step shown, document row present, no cap.
5. Deny GPS → clear message; allow → address name appears.
6. Phone: open “منو”, reach مجله, Escape/close, sticky bar hidden while open.
7. Run `npm run check:pricing`, `npx next lint`, `npm run build` in CI.
8. Confirm business assumptions in `pricing/local-rules.ts`.
