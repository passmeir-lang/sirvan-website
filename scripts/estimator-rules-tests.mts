/**
 * scripts/estimator-rules-tests.mts — آزمون قواعد ممیزی ۱۴۰۵ برآوردگر
 * ═══════════════════════════════════════════════════════════════════
 * اجرا:  npx tsx scripts/estimator-rules-tests.mts
 *
 *   ۱) تشخیص دامنه سفر از مختصات (داخل تهران / درون‌شهری / بین‌شهری)
 *   ۲) سقف ۵٬۰۰۰٬۰۰۰ تومانی داخل تهران در همه ترکیب‌ها
 *   ۳) سقف هرگز روی سفر بین‌شهری یا شهرهای دیگر اعمال نمی‌شود
 *   ۴) بارنامه و بیمه‌نامه فقط برای سفر واقعاً بین‌شهری
 *   ۵) اضافه‌بهای جمع‌شدنی در سفر محلی (نه ضرب زنجیره‌ای)
 *   ۶) امداد: کف و سقف متناقض حذف شد
 *   ۷) مسیریابی جایگزین: مسافت تقریبی همیشه علامت‌گذاری می‌شود
 *   ۸) ابزارهای کمکی (رمزگشایی polyline، یکسان‌سازی متن، منوی فعال)
 *
 * از pricing/index.ts واردات نکنید — store.ts را می‌کشد که در Node می‌شکند.
 */

import { createDefaultConfig } from "../pricing/defaults"
import { customerLayersTotal } from "../pricing/customer-view"
import { documentFeesApply } from "../pricing/document-fees"
import { estimate } from "../pricing/engine"
import { findService } from "../pricing/services"
import {
  CAP_INCLUDES_SEPARATE_SERVICES,
  TEHRAN_CAP_SERVICE_IDS,
  TEHRAN_LOCAL_PRICE_CAP,
} from "../pricing/local-rules"
import { classifyTrip, isInsideTehranCity } from "../pricing/trip-scope"
import type {
  ConditionId,
  EstimateRequest,
  EstimateResult,
  VehicleTypeId,
} from "../pricing/types"
import { decodePolyline } from "../server/geo"
import { normalizeQuery, toLatinDigits } from "../lib/geocoding"
import { normalizeFa } from "../lib/locations"
import {
  getDrivingRoute,
  isGeoProxyUnavailable,
  offlineRoute,
  routeSourceLabel,
} from "../lib/routing"
import { activeHref, DRAWER_NAV, isActivePath } from "../components/shared/nav-items"
import { onRequest as routeProxy } from "../functions/api/geo/route"
import { onRequest as searchProxy } from "../functions/api/geo/search"
import { onRequest as reverseProxy } from "../functions/api/geo/reverse"

let failures = 0
let passes = 0
const failLog: string[] = []
const check = (ok: boolean, label: string, quiet = false): void => {
  if (ok) passes++
  else {
    failures++
    failLog.push(label)
  }
  if (!quiet || !ok) console.log(`  ${ok ? "PASS" : "FAIL"}  ${label}`)
}
const fmt = (n: number) => n.toLocaleString("en-US")
const section = (t: string) => console.log(`\n${t}`)

const config = createDefaultConfig()

/*
 * نیسان یدک‌کش از مدل دقیق خودرو قیمت می‌گیرد؛ برای هر نوع خودرو یک مدل
 * نماینده می‌گذاریم. کفی به مدل عمومی نسخه آپلودشده برگشته است و مدل دقیق
 * روی تعرفه گروه‌بندی اثر نمی‌گذارد؛ نوع خودرو و ضرایب عمومی همچنان معتبرند.
 */
const MODEL_FOR: Partial<Record<string, string>> = {
  sedan: "samand",
  suv: "sportage",
  pickup: "nissan-vanet-fridge",
  van: "van-generic",
  lux: "benz-sedan",
  sport: "genesis-coupe",
  classic: "paykan",
  electric: "mg-sedan",
  commercial: "nissan-vanet-plain",
}

function run(req: Partial<EstimateRequest>): EstimateResult {
  const r = estimate(config, {
    serviceId: "kafi",
    distanceKm: 0,
    intercity: false,
    distanceIsMeasured: true,
    vehicleModelId:
      req.vehicleModelId === undefined && req.vehicle
        ? (MODEL_FOR[req.vehicle] ?? null)
        : req.vehicleModelId,
    ...req,
  } as EstimateRequest)
  if (!r) throw new Error(`no estimate for ${req.serviceId}`)
  return r
}

const layerSum = (r: EstimateResult) => r.layers.reduce((s, l) => s + l.amount, 0)
const has = (r: EstimateResult, id: string) =>
  r.layers.some((l) => l.id === id && l.amount !== 0)
const separateOf = (r: EstimateResult) =>
  CAP_INCLUDES_SEPARATE_SERVICES
    ? 0
    : r.usedYadakEngine
      ? r.addOnTotal
      : Math.max(0, r.inspectionTotal - r.bundleDiscount)

/* ══════════ ۱) دامنه سفر ══════════ */
section("۱) تشخیص دامنه سفر از مختصات")
const P = {
  tajrish: { lat: 35.8048, lon: 51.4337 },
  azadi: { lat: 35.6997, lon: 51.3381 },
  tehranpars: { lat: 35.735, lon: 51.53 },
  chitgar: { lat: 35.725, lon: 51.18 },
  rey: { lat: 35.59, lon: 51.435 },
  vanak: { lat: 35.757, lon: 51.41 },
  karaj: { lat: 35.8355, lon: 50.9915 },
  qom: { lat: 34.6401, lon: 50.8764 },
  isfahan: { lat: 32.6539, lon: 51.666 },
  mashhadA: { lat: 36.297, lon: 59.606 },
  mashhadB: { lat: 36.33, lon: 59.54 },
  pardis: { lat: 35.744, lon: 51.81 },
}
for (const k of ["tajrish", "azadi", "tehranpars", "chitgar", "rey", "vanak"] as const) {
  check(isInsideTehranCity(P[k]), `داخل محدوده شهر تهران: ${k}`)
}
for (const k of ["karaj", "qom", "isfahan", "pardis"] as const) {
  check(!isInsideTehranCity(P[k]), `خارج از محدوده شهر تهران: ${k}`)
}
check(classifyTrip(P.tajrish, P.rey) === "tehran-local", "تجریش ← ری = داخل تهران")
check(
  classifyTrip(P.chitgar, P.tehranpars) === "tehran-local",
  "چیتگر ← تهرانپارس = داخل تهران",
)
check(classifyTrip(P.azadi, P.qom) === "intercity", "تهران ← قم = بین‌شهری")
check(classifyTrip(P.vanak, P.isfahan) === "intercity", "تهران ← اصفهان = بین‌شهری")
check(
  classifyTrip(P.mashhadA, P.mashhadB) === "local",
  "داخل مشهد = درون‌شهری (نه تهران)",
)
check(
  classifyTrip(P.azadi, null, false) === "tehran-local",
  "امداد در محل داخل تهران = داخل تهران",
)
check(classifyTrip(P.isfahan, null, false) === "local", "امداد در محل اصفهان = درون‌شهری")
console.log(`  (اطلاع) تهران ← کرج = ${classifyTrip(P.azadi, P.karaj)}`)
console.log(`  (اطلاع) تهران ← پردیس = ${classifyTrip(P.azadi, P.pardis)}`)

/* ══════════ ۲) سقف داخل تهران — همه ترکیب‌ها ══════════ */
section("۲) سقف داخل تهران در همه ترکیب‌ها")
const VEHICLES: VehicleTypeId[] = [
  "sedan",
  "suv",
  "pickup",
  "van",
  "lux",
  "sport",
  "classic",
  "electric",
]
const CONDITIONS: ConditionId[] = ["running", "not-running", "accident", "low-clearance"]
const DISTANCES = [0, 3, 8, 15, 25, 40, 60]
const FLAGS = [
  { night: false, holiday: false, heavyTraffic: false },
  { night: true, holiday: false, heavyTraffic: false },
  { night: true, holiday: true, heavyTraffic: true },
]
let combos = 0
let capped = 0
let capBreaches = 0
let rangeBroken = 0
let sumBroken = 0
let uncappedMismatch = 0
for (const serviceId of TEHRAN_CAP_SERVICE_IDS) {
  const svc = findService(config.services, serviceId)
  if (!svc || svc.hidden) continue
  const distances = svc.needsDestination ? DISTANCES : [0]
  for (const vehicle of VEHICLES) {
    for (const condition of CONDITIONS) {
      for (const d of distances) {
        for (const flags of FLAGS) {
          for (const needsInspection of serviceId === "expert-flatbed"
            ? [false, true]
            : [false]) {
            const base: Partial<EstimateRequest> = {
              serviceId,
              distanceKm: d,
              vehicle,
              condition,
              vehicleModelId: serviceId === "yadak" ? "samand" : null,
              needsInspection,
              vehicleValue: 5_500_000_000,
              ...flags,
            }
            const r = run({ ...base, tripScope: "tehran-local" })
            if (r.quote) continue
            combos++
            const sep = separateOf(r)
            if (r.priceHigh - sep > TEHRAN_LOCAL_PRICE_CAP) {
              capBreaches++
              if (capBreaches < 5)
                console.log(
                  `    ✗ ${serviceId} ${vehicle} ${condition} ${d}km → ${fmt(r.priceHigh)}`,
                )
            }
            if (!(r.priceLow <= r.expectedPrice && r.expectedPrice <= r.priceHigh))
              rangeBroken++
            if (
              layerSum(r) !== r.total ||
              customerLayersTotal(r.layers) !== r.expectedPrice
            )
              sumBroken++
            if (r.tehranCap?.applied) capped++
            else {
              // بدون اعمال سقف، عدد باید دقیقاً همان برآورد واقعی (دامنه درون‌شهری) باشد
              const local = run({ ...base, tripScope: "local" })
              if (
                local.expectedPrice !== r.expectedPrice ||
                local.priceHigh !== r.priceHigh ||
                local.priceLow !== r.priceLow
              )
                uncappedMismatch++
            }
          }
        }
      }
    }
  }
}
console.log(`  ترکیب‌های بررسی‌شده: ${combos} — سقف اعمال شد در ${capped}`)
check(combos > 500, `بیش از ۵۰۰ ترکیب بررسی شد (${combos})`)
check(
  capBreaches === 0,
  `هیچ بازه حمل داخل تهران از ${fmt(TEHRAN_LOCAL_PRICE_CAP)} بیشتر نیست (${capBreaches} تخلف)`,
)
check(
  rangeBroken === 0,
  `کف ≤ مورد انتظار ≤ سقف بازه در همه ترکیب‌ها (${rangeBroken} خطا)`,
)
check(
  sumBroken === 0,
  `جمع ردیف‌های فاکتور = مبلغ نهایی (موتور و نمای مشتری) (${sumBroken} خطا)`,
)
check(
  uncappedMismatch === 0,
  `وقتی سقف لازم نیست، عدد واقعی دست‌نخورده می‌ماند (${uncappedMismatch} خطا)`,
)
check(capped > 0, "سقف در ترکیب‌های گران واقعاً اعمال می‌شود")

{
  const short = run({
    serviceId: "kafi",
    distanceKm: 6,
    vehicle: "sedan",
    condition: "running",
    tripScope: "tehran-local",
  })
  check(
    !short.tehranCap?.applied && short.expectedPrice < TEHRAN_LOCAL_PRICE_CAP,
    `کفی ۶ کیلومتر سواری: ${fmt(short.expectedPrice)} بدون سقف`,
  )
  const long = run({
    serviceId: "kafi",
    distanceKm: 45,
    vehicle: "lux",
    condition: "accident",
    night: true,
    tripScope: "tehran-local",
  })
  check(
    long.tehranCap?.applied === true && long.priceHigh === TEHRAN_LOCAL_PRICE_CAP,
    `کفی ۴۵ کیلومتر لوکس تصادفی شب: سقف ${fmt(long.priceHigh)} (پیش از سقف ${fmt(long.tehranCap?.uncappedTransport ?? 0)})`,
  )
  check(
    long.layers.at(-1)?.id === "tehran-cap" && (long.layers.at(-1)?.amount ?? 0) < 0,
    "ردیف «سقف برآورد داخل تهران» شفاف در فاکتور ثبت می‌شود",
  )
  check(
    long.warnings.some((w) => w.message.includes("سقف برآورد داخل تهران")),
    "پیام اطلاع‌رسانی سقف وجود دارد",
  )
}
{
  const r = run({
    serviceId: "expert-flatbed",
    distanceKm: 40,
    vehicle: "lux",
    condition: "accident",
    night: true,
    needsInspection: true,
    tripScope: "tehran-local",
  })
  check(
    r.tehranCap?.applied === true,
    "همراه با کارشناس، مسیر گران: سقف روی بخش حمل اعمال شد",
  )
  check(
    r.priceHigh === TEHRAN_LOCAL_PRICE_CAP + (r.inspectionTotal - r.bundleDiscount),
    `کارشناسی جدا از سقف نمایش داده می‌شود: ${fmt(r.priceHigh)} = سقف + ${fmt(r.inspectionTotal - r.bundleDiscount)}`,
  )
}
{
  const r = run({
    serviceId: "yadak",
    distanceKm: 90,
    vehicleModelId: "samand",
    tripScope: "tehran-local",
    selectedAddOns: [],
  })
  check(
    r.tehranCap?.applied === true && r.priceHigh <= TEHRAN_LOCAL_PRICE_CAP,
    `یدک‌کش ۹۰ کیلومتر داخل تهران: ${fmt(r.priceHigh)}`,
  )
}
{
  const g5 = run({
    serviceId: "yadak",
    distanceKm: 25,
    vehicleModelId: "land-cruiser",
    tripScope: "tehran-local",
  })
  check(
    Boolean(g5.quote) && !g5.tehranCap?.applied,
    "قیمت توافقی (گروه ۵) دست‌نخورده می‌ماند",
  )
}

/* ══════════ ۳) بین‌شهری و شهرهای دیگر بدون سقف ══════════ */
section("۳) سقف هرگز روی بین‌شهری / شهرهای دیگر")
{
  const tests: Array<[string, Partial<EstimateRequest>]> = [
    [
      "کفی تهران ← مشهد لوکس تصادفی",
      {
        serviceId: "kafi",
        distanceKm: 900,
        originCity: "تهران",
        destinationCity: "مشهد",
        vehicle: "lux",
        condition: "accident",
        vehicleValue: 3_200_000_000,
      },
    ],
    [
      "بین‌شهری تهران ← اصفهان",
      {
        serviceId: "intercity",
        distanceKm: 450,
        originCity: "تهران",
        destinationCity: "اصفهان",
        vehicle: "sedan",
        condition: "running",
        vehicleValue: 800_000_000,
      },
    ],
    [
      "کفی تهران ← قم",
      {
        serviceId: "kafi",
        distanceKm: 150,
        originCity: "تهران",
        destinationCity: "قم",
        vehicle: "suv",
        condition: "not-running",
      },
    ],
  ]
  for (const [label, req] of tests) {
    const a = run({ ...req, intercity: true, tripScope: "intercity" })
    const legacy = run({ ...req, intercity: true })
    check(
      !a.tehranCap?.eligible && !has(a, "tehran-cap"),
      `${label}: سقف اعمال نشد (${fmt(a.expectedPrice)})`,
    )
    check(
      a.expectedPrice === legacy.expectedPrice && a.priceHigh === legacy.priceHigh,
      `${label}: عدد بین‌شهری با رفتار قبلی یکی است`,
    )
  }
  const other = run({
    serviceId: "kafi",
    distanceKm: 20,
    vehicle: "lux",
    condition: "accident",
    night: true,
    tripScope: "local",
  })
  check(
    !other.tehranCap?.eligible && other.expectedPrice > TEHRAN_LOCAL_PRICE_CAP,
    `درون‌شهری غیرتهران: بدون سقف (${fmt(other.expectedPrice)})`,
  )
}

/* ══════════ ۴) بارنامه و بیمه‌نامه فقط بین‌شهری ══════════ */
section("۴) بارنامه و بیمه‌نامه")
{
  let leaks = 0
  for (const s of config.services) {
    for (const scope of ["tehran-local", "local"] as const) {
      const r = estimate(config, {
        serviceId: s.id,
        distanceKm: 20,
        intercity: true,
        tripScope: scope,
        vehicle: "sedan",
        condition: "running",
        vehicleValue: 5_500_000_000,
        vehicleModelId: "samand",
      } as EstimateRequest)
      if (!r) continue
      if (has(r, "document-fees") || has(r, "insurance") || has(r, "waybill")) {
        leaks++
        console.log(`    ✗ ${s.id} ${scope}`)
      }
    }
  }
  check(
    leaks === 0,
    `هیچ سرویسی در سفر داخل شهر بارنامه/بیمه‌نامه نمی‌گیرد (حتی با intercity:true کهنه) (${leaks})`,
  )
  const inter = run({
    serviceId: "kafi",
    distanceKm: 300,
    intercity: true,
    tripScope: "intercity",
    vehicle: "sedan",
    condition: "running",
    vehicleValue: 1_200_000_000,
  })
  check(has(inter, "document-fees"), "کفی بین‌شهری: بارنامه و بیمه‌نامه محاسبه می‌شود")
  const svcIntercityOnLocal = run({
    serviceId: "intercity",
    distanceKm: 15,
    intercity: true,
    tripScope: "tehran-local",
    vehicle: "sedan",
    condition: "running",
    vehicleValue: 1_200_000_000,
  })
  check(
    !has(svcIntercityOnLocal, "document-fees") &&
      svcIntercityOnLocal.tehranCap?.eligible === true,
    "سرویس «بین‌شهری» روی مسیر داخل تهران: بدون اسناد، مشمول سقف",
  )
  const kafi = findService(config.services, "kafi")
  check(
    documentFeesApply(config.documentFees, kafi, true) === true,
    "documentFeesApply: بین‌شهری ← بله",
  )
  check(
    documentFeesApply(config.documentFees, kafi, false) === false,
    "documentFeesApply: داخل شهر ← خیر",
  )
  // جابه‌جایی محلی ← بین‌شهری ← محلی: تابع خالص است، پس هیچ مقدار کهنه‌ای منتقل نمی‌شود
  const seq = ["intercity", "tehran-local", "intercity", "local"] as const
  const docs = seq.map((scope) =>
    has(
      run({
        serviceId: "kafi",
        distanceKm: 30,
        intercity: scope === "intercity",
        tripScope: scope,
        vehicle: "sedan",
        condition: "running",
        vehicleValue: 1_200_000_000,
      }),
      "document-fees",
    ),
  )
  check(
    JSON.stringify(docs) === JSON.stringify([true, false, true, false]),
    `گذار بین‌شهری↔محلی: ${docs.join(",")}`,
  )
}

/* ══════════ ۵) اضافه‌بهای جمع‌شدنی ══════════ */
section("۵) اضافه‌بهای جمع‌شدنی در سفر محلی")
/*
 * کفی محلی از ویرایش ۲ از ستون کفی نرخ‌نامه قیمت می‌گیرد؛ قاعده جمع‌شدنی موتور
 * عمومی را با سرویس «بین‌شهری» روی یک سفر محلی می‌سنجیم که هنوز موتور عمومی دارد.
 */
{
  const r = run({
    serviceId: "intercity",
    distanceKm: 20,
    vehicle: "lux",
    condition: "accident",
    night: true,
    tripScope: "local",
  })
  const base = r.layers
    .filter((l) => l.kind === "base" || l.kind === "distance")
    .reduce((s, l) => s + l.amount, 0)
  const coef = r.layers.filter((l) => l.kind === "coefficient")
  const expected = coef.reduce((s, l) => s + Math.round(base * (l.factor - 1)), 0)
  const actual = coef.reduce((s, l) => s + l.amount, 0)
  check(
    Math.abs(expected - actual) <= coef.length,
    `مجموع اضافه‌بها = مبنا × Σ(ضریب−۱): ${fmt(actual)} ≈ ${fmt(expected)}`,
  )
  const inter = run({
    serviceId: "intercity",
    distanceKm: 20,
    vehicle: "lux",
    condition: "accident",
    night: true,
    intercity: true,
    tripScope: "intercity",
  })
  check(inter.expectedPrice > r.expectedPrice, "بین‌شهری همچنان ضربی (رفتار قبلی حفظ شد)")
}

/* ══════════ ۶) امداد ══════════ */
section("۶) امداد در محل")
{
  const r = run({ serviceId: "emdad", tripScope: "tehran-local" })
  check(!has(r, "min-charge") && !has(r, "max-price"), "بدون لایه‌های متناقض کف/سقف")
  const svc = findService(config.services, "emdad")
  check(
    svc != null && r.expectedPrice <= (svc.maxPrice || Infinity),
    `مبلغ ${fmt(r.expectedPrice)} ≤ سقف سرویس`,
  )
}

/* ══════════ ۷) مسیریابی جایگزین ══════════ */
section("۷) مسیریابی جایگزین و شفافیت")
{
  const off = offlineRoute(P.azadi, P.tehranpars)
  check(
    off.approximate === true && off.source === "offline",
    "مسیر آفلاین با علامت «تقریبی»",
  )
  check(
    off.distanceKm >= off.straightKm,
    `مسافت جاده‌ای (${off.distanceKm}) ≥ خط مستقیم (${off.straightKm})`,
  )
  check(routeSourceLabel(off).includes("تقریبی"), "برچسب منبع، تقریبی بودن را می‌گوید")

  const realFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    calls++
    const url = String(input)
    if (url.startsWith("/api/geo/")) return new Response("{}", { status: 503 })
    throw new TypeError("network down")
  }) as typeof fetch
  try {
    const r = await getDrivingRoute(P.tajrish, P.rey)
    check(
      r.approximate === true && r.distanceKm > 0,
      `همه مسیریاب‌ها خطا ← برآورد تقریبی ${r.distanceKm} کیلومتر`,
    )
    check(isGeoProxyUnavailable(), "پاسخ ۵۰۳ پراکسی، آن را برای بقیه نشست غیرفعال می‌کند")
    check(calls >= 2, `زنجیره جایگزین واقعاً امتحان شد (${calls} درخواست)`)
  } finally {
    globalThis.fetch = realFetch
  }
}

/* ══════════ ۸) ابزارهای کمکی ══════════ */
section("۸) ابزارهای کمکی")
{
  const pts = decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@")
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-5
  // خروجی [lon, lat] برای GeoJSON
  check(
    pts.length === 3 &&
      near(pts[0][1], 38.5) &&
      near(pts[0][0], -120.2) &&
      near(pts[2][1], 43.252) &&
      near(pts[2][0], -126.453),
    "رمزگشایی polyline نمونه مرجع گوگل",
  )
  check(toLatinDigits("پلاک ۱۲۳ و ٤٥") === "پلاک 123 و 45", "تبدیل ارقام فارسی/عربی")
  check(
    normalizeQuery("  خيابان   ولي‌عصر ") === normalizeQuery("خیابان ولی‌عصر"),
    "یکسان‌سازی ی/ي و فاصله‌ها",
  )
  check(normalizeFa("كوچه ۵") === normalizeFa("کوچه 5"), "normalizeFa: ک/ك و ارقام")
  check(isActivePath("/blog/some-post/", "/blog/"), "منو: مقاله زیرمجموعه مجله فعال است")
  check(!isActivePath("/", "/blog/"), "منو: صفحه اصلی مجله را فعال نمی‌کند")
  check(
    activeHref("/services/expert-flatbed/", [
      "/services/",
      "/services/expert-flatbed/",
    ]) === "/services/expert-flatbed/",
    "منو: دقیق‌ترین لینک فعال می‌شود",
  )
  check(
    DRAWER_NAV.some((g) => g.items.some((i) => i.href === "/blog/")),
    "منوی موبایل لینک مجله دارد",
  )
}

/* ══════════ ۹) پراکسی نشان (با پاسخ شبیه‌سازی‌شده — کلید واقعی در دسترس نبود) ══════════ */
section("۹) پراکسی /api/geo/* با وب‌سرویس نشانِ شبیه‌سازی‌شده")
{
  const ctx = (
    url: string,
    env: Record<string, string | undefined>,
    headers: Record<string, string> = {},
  ) =>
    ({
      request: new Request(url, { headers }),
      env,
      params: {},
      data: {},
      next: async () => new Response(null),
      waitUntil: () => {},
    }) as unknown as Parameters<typeof routeProxy>[0]
  const site = "https://sirvankhodrobar.ir"
  const same = { origin: site }
  const noKey = await routeProxy(
    ctx(`${site}/api/geo/route?o=35.8,51.43&d=35.75,51.41`, {}, same),
  )
  check(
    noKey.status === 503,
    `بدون NESHAN_API_KEY ← ۵۰۳ not_configured (${noKey.status})`,
  )
  const cross = await routeProxy(
    ctx(
      `${site}/api/geo/route?o=35.8,51.43&d=35.75,51.41`,
      { NESHAN_API_KEY: "k" },
      { origin: "https://evil.example" },
    ),
  )
  check(cross.status === 403, `درخواست از دامنه دیگر ← ۴۰۳ (${cross.status})`)
  const outside = await routeProxy(
    ctx(`${site}/api/geo/route?o=48.8,2.35&d=35.75,51.41`, { NESHAN_API_KEY: "k" }, same),
  )
  check(outside.status === 400, `مختصات خارج از ایران ← ۴۰۰ (${outside.status})`)

  const realFetch = globalThis.fetch
  const seen: Array<{ url: string; key: string | null }> = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    seen.push({ url, key: new Headers(init?.headers).get("Api-Key") })
    if (url.includes("/v2/direction/no-traffic")) {
      return Response.json({
        routes: [
          {
            legs: [{ distance: { value: 7386 }, duration: { value: 640 } }],
            overview_polyline: { points: "_p~iF~ps|U_ulLnnqC" },
          },
        ],
      })
    }
    if (url.includes("/v3/search")) {
      return Response.json({
        count: 1,
        items: [
          {
            title: "میدان تجریش",
            address: "شمیران، تهران",
            neighbourhood: "تجریش",
            region: "تهران",
            location: { x: 51.4337, y: 35.8048 },
          },
        ],
      })
    }
    if (url.includes("/v5/reverse")) {
      return Response.json({
        status: "OK",
        formatted_address: "تهران، تجریش، میدان قدس",
        route_name: "میدان قدس",
        neighbourhood: "تجریش",
        city: "تهران",
      })
    }
    return new Response("{}", { status: 404 })
  }) as typeof fetch
  try {
    const r = await routeProxy(
      ctx(
        `${site}/api/geo/route?o=35.8,51.43&d=35.75,51.41`,
        { NESHAN_API_KEY: "secret" },
        same,
      ),
    )
    const body = (await r.json()) as {
      ok?: boolean
      distanceKm?: number
      distanceMeters?: number
      geometry?: unknown[]
    }
    check(r.status === 200 && body.ok === true, `مسیر: پاسخ موفق (${r.status})`)
    check(
      body.distanceMeters === 7386 && Array.isArray(body.geometry),
      `مسیر: مسافت و هندسه برگشت ${JSON.stringify(body).slice(0, 90)}`,
    )
    const s1 = await searchProxy(
      ctx(
        `${site}/api/geo/search?q=${encodeURIComponent("تجریش")}&lat=35.7&lon=51.4`,
        { NESHAN_API_KEY: "secret" },
        same,
      ),
    )
    const sb = JSON.stringify(await s1.json())
    check(
      s1.status === 200 && sb.includes("میدان تجریش"),
      `جست‌وجو: نتیجه فارسی (${s1.status}) ${sb.slice(0, 80)}`,
    )
    const r1 = await reverseProxy(
      ctx(
        `${site}/api/geo/reverse?lat=35.8048&lon=51.4337`,
        { NESHAN_API_KEY: "secret" },
        same,
      ),
    )
    const rb = JSON.stringify(await r1.json())
    check(
      r1.status === 200 && rb.includes("تجریش"),
      `آدرس‌دهی معکوس (${r1.status}) ${rb.slice(0, 80)}`,
    )
    check(
      seen.every(
        (x) => x.key === "secret" && x.url.startsWith("https://api.neshan.org/"),
      ),
      "کلید فقط در سربرگ Api-Key سمت سرور به api.neshan.org فرستاده شد",
    )
    check(
      !sb.includes("secret") && !rb.includes("secret"),
      "کلید API در پاسخ به مرورگر نشت نمی‌کند",
    )
  } finally {
    globalThis.fetch = realFetch
  }
}

console.log("\n──────────────────────────────────────")
console.log(`موفق: ${passes}    ناموفق: ${failures}`)
if (failures > 0) {
  console.log("ناموفق‌ها:\n  " + failLog.join("\n  "))
  process.exit(1)
}
console.log("✓ قواعد برآوردگر برقرار است.")
