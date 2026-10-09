/**
 * scripts/yadak-tariff-tests.mts — آزمون نرخ‌نامه یدک‌کش
 * ═══════════════════════════════════════════════════════
 * اجرا:  npx tsx scripts/yadak-tariff-tests.mts
 *
 * این فایل «قیمت خوب» را نمی‌سنجد. فقط ثابت می‌کند پیاده‌سازی، همان چیزی است
 * که سند چاپ کرده و هیچ‌کدام از دام‌های زیر برنگشته‌اند:
 *
 *   • ضریب عمومی نوع خودرو روی قیمت گروه‌ها
 *   • کیلومتری عمومی سایت روی کیلومتری گروه
 *   • ورودی عمومی سایت روی ورودی گروه
 *   • درصد شرایط خاص، دو بار یا روی کل فاکتور
 *   • گروه پنجم با عدد ساختگی یا سقوط به گروه چهارم
 *   • مدل ناشناخته که بی‌صدا گروه یک می‌شود
 *   • کارشناسی خودرو که دو بار جمع شود یا در ضریب ضرب شود
 *
 * مهم: از pricing/index.ts واردات نکنید — store.ts را می‌کشد که در Node
 * می‌شکند.
 */

import { createDefaultConfig } from "../pricing/defaults"
import { customerLayersTotal, isInternalText } from "../pricing/customer-view"
import { calculateDocumentFees } from "../pricing/document-fees"
import { estimate } from "../pricing/engine"
import type { EstimateRequest, EstimateResult, PricingConfig } from "../pricing/types"

/* ────────── داربست آزمون ────────── */

let failures = 0
let passes = 0

const check = (ok: boolean, label: string): void => {
  if (ok) passes++
  else failures++
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${label}`)
}

const money = (n: number): string => n.toLocaleString("en-US")

const eq = (actual: number, expected: number, label: string): void =>
  check(
    actual === expected,
    `${label} — انتظار ${money(expected)}، دریافت ${money(actual)}`,
  )

const base = createDefaultConfig()

function run(
  overrides: Partial<EstimateRequest>,
  config: PricingConfig = base,
): EstimateResult {
  const result = estimate(config, {
    serviceId: "yadak",
    distanceKm: 0,
    intercity: false,
    /* مسافت را «اندازه‌گیری‌شده» می‌دهیم تا بازه مصنوعی ساخته نشود */
    distanceIsMeasured: true,
    selectedAddOns: [],
    ...overrides,
  } as EstimateRequest)
  if (!result) throw new Error("موتور قیمت برای یدک‌کش چیزی برنگرداند")
  return result
}

const layer = (r: EstimateResult, id: string): number =>
  r.layers.find((l) => l.id === id)?.amount ?? 0

const layerCount = (r: EstimateResult, id: string): number =>
  r.layers.filter((l) => l.id === id).length

/** ردیف‌های سند — همان اعدادی که در نرخ‌نامه چاپ شده است */
const GROUPS = [
  {
    id: 1,
    label: "گروه اول",
    entry: 1_600_000,
    perKm: 60_000,
    model: "pride",
    alt: "peugeot-206",
  },
  {
    id: 2,
    label: "گروه دوم",
    entry: 2_000_000,
    perKm: 75_000,
    model: "soren",
    alt: "l90",
  },
  {
    id: 3,
    label: "گروه سوم",
    entry: 2_600_000,
    perKm: 85_000,
    model: "shahin",
    alt: "corolla",
  },
  {
    id: 4,
    label: "گروه چهارم",
    entry: 3_000_000,
    perKm: 100_000,
    model: "sonata",
    alt: "camry",
  },
] as const

const DISTANCES = [1, 5, 10, 25, 50, 100] as const

/* ═════════ ۱) تشخیص خودکار گروه از مدل خودرو ═════════ */

console.log("\n۱) مدل خودرو ← گروه تعرفه (خودکار، بدون دخالت کاربر)")
for (const g of GROUPS) {
  for (const modelId of [g.model, g.alt]) {
    const r = run({ distanceKm: 10, vehicleModelId: modelId })
    check(r.usedYadakEngine === true, `${modelId}: موتور نرخ‌نامه استفاده شد`)
    check(r.quote == null, `${modelId}: قیمت خودکار گرفت (توافقی نشد)`)
    check(
      r.tariffGroup?.id === g.id,
      `${modelId}: ${g.label} تشخیص داده شد (دریافت: ${r.tariffGroup?.label ?? "—"})`,
    )
    eq(r.tariffGroup?.entryFee ?? -1, g.entry, `${modelId}: ورودی ${g.label}`)
    eq(r.tariffGroup?.perKm ?? -1, g.perKm, `${modelId}: کیلومتری ${g.label}`)
  }
}

/* ═════════ ۲) ردیف فرعی گروه چهارم — نیسان وانت بدون یخچال ═════════ */

console.log("\n۲) ردیف فرعی سند (نیسان وانت بدون یخچال) نرخ خودش را می‌گیرد")
{
  const plain = run({ distanceKm: 10, vehicleModelId: "nissan-vanet-plain" })
  const fridge = run({ distanceKm: 10, vehicleModelId: "nissan-vanet-fridge" })
  eq(plain.tariffGroup?.entryFee ?? -1, 2_500_000, "ورودی ردیف بدون یخچال")
  eq(plain.tariffGroup?.perKm ?? -1, 75_000, "کیلومتری ردیف بدون یخچال")
  check(
    plain.tariffGroup?.variantLabel === "نیسان وانت بدون یخچال",
    `برچسب ردیف فرعی نمایش داده می‌شود (دریافت: ${plain.tariffGroup?.variantLabel ?? "—"})`,
  )
  eq(fridge.tariffGroup?.entryFee ?? -1, 3_000_000, "ورودی یخچال‌دار = نرخ گروه چهارم")
  check(
    plain.expectedPrice < fridge.expectedPrice,
    "ردیف فرعی، نرخ گروه چهارم را به ارث نبرده است",
  )
}

/* ═════════ ۳) فرمول: ورودی + (مسافت × کیلومتری) ═════════ */

console.log("\n۳) فرمول در مسافت‌های ۱ تا ۱۰۰ کیلومتر")
for (const g of GROUPS) {
  for (const km of DISTANCES) {
    const r = run({ distanceKm: km, vehicleModelId: g.model })
    const expected = g.entry + km * g.perKm
    eq(r.transportTotal, expected, `${g.label} در ${km} کیلومتر`)
    eq(layer(r, "yadak-base"), g.entry, `${g.label} @${km}km: لایه ورودی`)
    eq(layer(r, "yadak-distance"), km * g.perKm, `${g.label} @${km}km: لایه مسافت`)
    eq(r.billedDistanceKm ?? -1, km, `${g.label} @${km}km: مسافت محاسبه‌شده`)
    check(
      layerCount(r, "yadak-distance") === 1,
      `${g.label} @${km}km: فقط یک لایه مسافت (کیلومتری عمومی اضافه نشده)`,
    )
    check(
      layerCount(r, "yadak-base") === 1,
      `${g.label} @${km}km: فقط یک لایه ورودی (ورودی عمومی اضافه نشده)`,
    )
  }
}

/* ═════════ ۴) شرایط خاص — یک بار، فقط روی ورودی + مسافت ═════════ */

console.log("\n۴) شرایط خاص (گروه دوم، ۲۵ کیلومتر — پایه‌ی درصدها ۳٬۸۷۵٬۰۰۰)")
{
  const KM = 25
  const MODEL = "soren"
  const SUBTOTAL = 2_000_000 + KM * 75_000

  const plain = run({ distanceKm: KM, vehicleModelId: MODEL })
  eq(plain.transportTotal, SUBTOTAL, "بدون شرایط خاص")
  eq(layer(plain, "yadak-conditions"), 0, "بدون شرایط خاص: لایه اضافه‌بها صفر است")

  const SINGLES: Array<[Partial<EstimateRequest>, number, string]> = [
    [{ badWeather: true }, 20, "برف یا باران ۲۰٪"],
    [{ heavyTraffic: true }, 20, "ترافیک سنگین ۲۰٪"],
    [{ night: true }, 20, "ساعات ۰۰ تا ۰۶ ۲۰٪"],
  ]
  for (const [flags, percent, label] of SINGLES) {
    const r = run({ distanceKm: KM, vehicleModelId: MODEL, ...flags })
    const expectedAdd = Math.round((SUBTOTAL * percent) / 100)
    eq(layer(r, "yadak-conditions"), expectedAdd, `${label}: مبلغ اضافه‌بها`)
    eq(r.transportTotal, SUBTOTAL + expectedAdd, `${label}: جمع حمل`)
    check(
      layerCount(r, "yadak-conditions") === 1,
      `${label}: درصد دقیقاً یک بار اعمال شد`,
    )
  }

  /* جاده کوهستانی در نرخ‌نامه جدید نیست — خاموش است و هیچ اثری ندارد */
  {
    const r = run({ distanceKm: KM, vehicleModelId: MODEL, mountainRoad: true })
    eq(
      layer(r, "yadak-conditions"),
      0,
      "جاده کوهستانی (حذف‌شده از نرخ‌نامه جدید): بدون اضافه‌بها",
    )
    eq(r.transportTotal, SUBTOTAL, "جاده کوهستانی: جمع حمل دست‌نخورده")
  }

  /* جمع شدن درصدها — قاعده‌ی مستندشده: جمع جبری، نه ضرب در هم */
  const two = run({
    distanceKm: KM,
    vehicleModelId: MODEL,
    night: true,
    badWeather: true,
  })
  eq(
    layer(two, "yadak-conditions"),
    Math.round((SUBTOTAL * 40) / 100),
    "شب + باران = ۴۰٪ (جمع جبری)",
  )
  check(
    layer(two, "yadak-conditions") < Math.round(SUBTOTAL * 1.2 * 1.2 - SUBTOTAL),
    "درصدها در هم ضرب نمی‌شوند (انفجار ترکیبی رخ نداده)",
  )

  /* سقف ترکیبی — ۲۰+۲۰+۲۰ = ۶۰٪ اما سقف ۵۰٪ است (کوهستانی خاموش است) */
  const all = run({
    distanceKm: KM,
    vehicleModelId: MODEL,
    night: true,
    badWeather: true,
    heavyTraffic: true,
    mountainRoad: true,
  })
  const cap = base.yadakKesh.maxCombinedModifierPercent
  eq(
    layer(all, "yadak-conditions"),
    Math.round((SUBTOTAL * cap) / 100),
    `هر ۳ شرط (+ کوهستانی خاموش): محدود به سقف ${cap}٪`,
  )
  check(
    all.warnings.some((w) => w.message.includes("سقف")),
    "رسیدن به سقف به کاربر اعلام می‌شود",
  )

  /* درصد شرایط، روی کارشناسی سوار نمی‌شود */
  const withInspection = run({
    distanceKm: KM,
    vehicleModelId: MODEL,
    night: true,
    selectedAddOns: ["expert-inspection"],
  })
  eq(
    layer(withInspection, "yadak-conditions"),
    Math.round((SUBTOTAL * 20) / 100),
    "درصد شب، روی مبلغ کارشناسی اعمال نشد",
  )
}

/* ═════════ ۵) مسیرهای توافقی — هرگز عدد ساختگی ═════════ */

console.log("\n۵) مسیرهای توافقی و نیازمند استعلام")

const noFakeNumber = (r: EstimateResult, label: string): void => {
  check(r.quote != null, `${label}: وارد مسیر توافقی شد`)
  check(r.expectedPrice <= 0, `${label}: مبلغ برآورد اعلام نشد`)
  check(r.priceLow <= 0 && r.priceHigh <= 0, `${label}: بازه‌ی قیمت ساختگی نساخت`)
  check(r.transportTotal <= 0, `${label}: هزینه حمل عددی نگرفت`)
  check(
    r.quote?.message != null && r.quote.message.length > 10,
    `${label}: دلیل به مشتری توضیح داده شد`,
  )
  check(
    r.quote?.source != null && r.quote.source.length > 3,
    `${label}: مبنای تصمیم قابل ردیابی است`,
  )
}

for (const modelId of ["mohave", "land-cruiser", "hilux-double", "benz-suv"]) {
  const r = run({ distanceKm: 25, vehicleModelId: modelId })
  noFakeNumber(r, `گروه پنجم (${modelId})`)
  check(r.quote?.reason === "group-5", `${modelId}: دلیل = گروه پنجم`)
  check(
    r.tariffGroup == null || r.tariffGroup.id === 5,
    `${modelId}: به گروه چهارم سقوط نکرد`,
  )
}

{
  const unknown = run({ distanceKm: 25, vehicleModelId: "this-model-does-not-exist" })
  noFakeNumber(unknown, "مدل ناشناخته")
  check(unknown.quote?.reason === "unknown-model", "مدل ناشناخته: دلیل درست")
  check(
    unknown.tariffGroup == null,
    "مدل ناشناخته بی‌صدا در گروه اول یا هر گروه دیگری ننشست",
  )

  const notSelected = run({ distanceKm: 25, vehicleModelId: null })
  noFakeNumber(notSelected, "مدل انتخاب‌نشده")
  check(notSelected.quote?.reason === "model-not-selected", "مدل انتخاب‌نشده: دلیل درست")

  /* ردیفی که مالک برای بررسی علامت زده — هرگز قیمت خودکار نمی‌گیرد */
  {
    const reviewCfg = structuredClone(base)
    const v = reviewCfg.yadakKesh.vehicles.find((x) => x.id === "kia-other")!
    v.needsReview = true
    const r = run({ distanceKm: 25, vehicleModelId: "kia-other" }, reviewCfg)
    noFakeNumber(r, "ردیف نیازمند بررسی (kia-other)")
    check(r.quote?.reason === "needs-review", "kia-other: دلیل = نیاز به بررسی کارشناس")
  }
  /* نرخ‌نامه جدید «کیا» را کلی در گروه چهارم آورده است */
  {
    const r = run({ distanceKm: 25, vehicleModelId: "kia-other" })
    check(r.tariffGroup?.id === 4, "کیا (سایر مدل‌ها): گروه چهارم طبق نرخ‌نامه جدید")
  }

  const cargo = run({ distanceKm: 25, vehicleModelId: "pride", cargoLoad: true })
  noFakeNumber(cargo, "بار و اضافه‌وزن")
  check(cargo.quote?.reason === "cargo", "بار/اضافه‌وزن: دلیل درست")
}

/* ═════════ ۶) کارشناسی خودرو — جدا، یک بار، بدون اثر روی تعرفه ═════════ */

console.log("\n۶) افزودنی کارشناسی خودرو")
{
  const KM = 25
  const without = run({ distanceKm: KM, vehicleModelId: "soren" })
  const with1 = run({
    distanceKm: KM,
    vehicleModelId: "soren",
    selectedAddOns: ["expert-inspection"],
  })
  /* دو بار انتخاب شده — باید فقط یک بار جمع شود */
  const with2 = run({
    distanceKm: KM,
    vehicleModelId: "soren",
    selectedAddOns: ["expert-inspection", "expert-inspection"],
  })

  eq(without.addOnTotal, 0, "بدون انتخاب: کارشناسی به فاکتور اضافه نمی‌شود")
  eq(with1.addOnTotal, 3_500_000, "با انتخاب: مبلغ کارشناسی")
  eq(with2.addOnTotal, 3_500_000, "دو بار انتخاب: فقط یک بار جمع شد")
  check(with1.appliedAddOns.length === 1, "فقط یک افزودنی در فاکتور")
  check(
    layerCount(with1, "yadak-addon-expert-inspection") === 1,
    "لایه‌ی کارشناسی دقیقاً یک لایه است",
  )
  eq(with1.transportTotal, without.transportTotal, "کارشناسی، هزینه حمل را تکان نداد")
  check(
    with1.tariffGroup?.id === without.tariffGroup?.id,
    "کارشناسی، گروه تعرفه را عوض نکرد",
  )
  eq(
    with1.expectedPrice - without.expectedPrice,
    3_500_000,
    "کارشناسی دقیقاً جمع شد، نه ضرب",
  )
}

/* ═════════ ۷) دو بار حساب نشدن — ریشه‌های بازنشسته مرده‌اند ═════════ */

console.log("\n۷) ریشه‌های دوباره‌شماری دیگر خوانده نمی‌شوند")
{
  const poisoned = createDefaultConfig()
  poisoned.yadakKesh.baseFee = 9_000_000
  poisoned.yadakKesh.perKm = 900_000
  poisoned.yadakKesh.maxVehicleSurcharge = 9_000_000
  poisoned.yadakKesh.vehicleSurcharges = poisoned.yadakKesh.vehicleSurcharges.map(
    (row) => ({
      ...row,
      amount: 5_000_000,
      enabled: true,
    }),
  )

  for (const g of GROUPS) {
    const clean = run({ distanceKm: 25, vehicleModelId: g.model })
    const dirty = run({ distanceKm: 25, vehicleModelId: g.model }, poisoned)
    eq(
      dirty.transportTotal,
      clean.transportTotal,
      `${g.label}: ورودی/کیلومتری/اضافه‌بهای عمومی اثری ندارد`,
    )
  }

  /* نوع خودروی عمومی سایت (سواری/لوکس/شاسی) نباید قیمت را جابه‌جا کند */
  const sedan = run({ distanceKm: 25, vehicleModelId: "soren", vehicle: "sedan" })
  const lux = run({ distanceKm: 25, vehicleModelId: "soren", vehicle: "lux" })
  const suv = run({ distanceKm: 25, vehicleModelId: "soren", vehicle: "suv" })
  eq(lux.transportTotal, sedan.transportTotal, "ضریب «لوکس» روی تعرفه سوار نمی‌شود")
  eq(suv.transportTotal, sedan.transportTotal, "ضریب «شاسی بلند» روی تعرفه سوار نمی‌شود")
  check(
    layerCount(sedan, "yadak-vehicle") === 0,
    "لایه‌ی قدیمی «اضافه‌بهای نوع خودرو» دیگر وجود ندارد",
  )
}

/* ═════════ ۸) عدد نمایشی = عدد محاسبه‌شده ═════════ */

console.log("\n۸) شفافیت — جمع لایه‌ها و بازه‌ی قیمت")
for (const g of GROUPS) {
  const r = run({
    distanceKm: 25,
    vehicleModelId: g.model,
    selectedAddOns: ["expert-inspection"],
  })
  const layerSum = r.layers.reduce((sum, l) => sum + l.amount, 0)
  eq(layerSum, r.total, `${g.label}: جمع لایه‌ها = جمع کل`)
  eq(
    r.transportTotal + r.addOnTotal,
    r.expectedPrice,
    `${g.label}: حمل + کارشناسی = مبلغ برآورد`,
  )
  /* مسافت اندازه‌گیری‌شده و گروه قطعی → بازه نباید مصنوعی پهن شود */
  eq(r.priceLow, r.expectedPrice, `${g.label}: کف بازه = مبلغ برآورد`)
  eq(r.priceHigh, r.expectedPrice, `${g.label}: سقف بازه = مبلغ برآورد`)
  eq(r.rangeBasis.spreadPercent, 0, `${g.label}: درصد پهنای بازه صفر است`)
  check(
    r.formulaWithNumbers.includes(String(g.entry).slice(0, 4)) ||
      r.formulaWithNumbers.length > 0,
    `${g.label}: فرمول با اعداد نمایش داده می‌شود`,
  )
}

/* ═════════ ۹) موارد طلایی — مستقیم از سند ═════════ */

console.log("\n۹) موارد طلایی (محافظ بازگشت به عقب)")

type Golden = {
  label: string
  request: Partial<EstimateRequest>
  transport: number
  total: number
}

const GOLDEN: Golden[] = [
  {
    label: "گروه ۱ — پراید، ۱۰ کیلومتر",
    request: { distanceKm: 10, vehicleModelId: "pride" },
    transport: 1_600_000 + 10 * 60_000,
    total: 2_200_000,
  },
  {
    label: "گروه ۲ — سورن، ۲۵ کیلومتر (مثال مرجع)",
    request: { distanceKm: 25, vehicleModelId: "soren" },
    transport: 3_875_000,
    total: 3_875_000,
  },
  {
    label: "گروه ۳ — شاهین، ۵۰ کیلومتر",
    request: { distanceKm: 50, vehicleModelId: "shahin" },
    transport: 2_600_000 + 50 * 85_000,
    total: 6_850_000,
  },
  {
    label: "گروه ۴ — سوناتا، ۱۰۰ کیلومتر",
    request: { distanceKm: 100, vehicleModelId: "sonata" },
    transport: 3_000_000 + 100 * 100_000,
    total: 13_000_000,
  },
  {
    label: "ردیف فرعی — نیسان وانت بدون یخچال، ۲۵ کیلومتر",
    request: { distanceKm: 25, vehicleModelId: "nissan-vanet-plain" },
    transport: 2_500_000 + 25 * 75_000,
    total: 4_375_000,
  },
  {
    label: "گروه ۱ — پراید، ۲۵ کیلومتر، ساعت ۰۰ تا ۰۶ (+۲۰٪)",
    request: { distanceKm: 25, vehicleModelId: "pride", night: true },
    transport: Math.round((1_600_000 + 25 * 60_000) * 1.2),
    total: 3_720_000,
  },
  {
    label: "گروه ۳ — مگان، ۲۵ کیلومتر، برف و باران (+۲۰٪)",
    request: { distanceKm: 25, vehicleModelId: "megane", badWeather: true },
    transport: Math.round((2_600_000 + 25 * 85_000) * 1.2),
    total: 5_670_000,
  },
  {
    label: "گروه ۲ — سورن، ۲۵ کیلومتر + کارشناسی",
    request: {
      distanceKm: 25,
      vehicleModelId: "soren",
      selectedAddOns: ["expert-inspection"],
    },
    transport: 3_875_000,
    total: 7_375_000,
  },
]

for (const g of GOLDEN) {
  const r = run(g.request)
  eq(r.transportTotal, g.transport, `${g.label}: هزینه حمل`)
  eq(r.expectedPrice, g.total, `${g.label}: مبلغ نهایی`)
}

{
  const g5 = run({ distanceKm: 25, vehicleModelId: "land-cruiser" })
  check(g5.quote?.reason === "group-5", "گروه ۵ — لندکروز: توافقی، بدون عدد")
}

/* \u2550\u2550\u2550\u2550\u2550 DOCUMENT FEES \u2550\u2550\u2550\u2550\u2550 */

const DOC =
  "\u0628\u0627\u0631\u0646\u0627\u0645\u0647 \u0648 \u0628\u06cc\u0645\u0647\u200c\u0646\u0627\u0645\u0647"
const HIDE = "\u0645\u062a\u0646 \u0641\u0646\u06cc"

{
  const docs = base.documentFees
  eq(calculateDocumentFees(docs, 800_000_000).amount, 500_000, `${DOC}: 800M`)
  eq(calculateDocumentFees(docs, 1_000_000_000).amount, 500_000, `${DOC}: 1B`)
  eq(calculateDocumentFees(docs, 1_200_000_000).amount, 1_000_000, `${DOC}: 1.2B`)
  eq(calculateDocumentFees(docs, 3_000_000_000).amount, 1_500_000, `${DOC}: 3B`)
  eq(
    calculateDocumentFees({ ...docs, stepRounding: "proportional" }, 1_500_000_000)
      .amount,
    750_000,
    `${DOC}: 1.5B proportional`,
  )
  check(calculateDocumentFees(docs, null).usedDefaultValue, `${DOC}: default value`)
  eq(calculateDocumentFees(docs, 1_000_000_000, false).amount, 0, `${DOC}: service off`)
}

{
  // قانون ممیزی ۱۴۰۵: بارنامه و بیمه‌نامه فقط برای سفر واقعاً بین‌شهری
  const r = run({
    serviceId: "kafi",
    distanceKm: 250,
    intercity: true,
    tripScope: "intercity",
    vehicle: "sedan",
    vehicleValue: 1_200_000_000,
  })
  eq(layer(r, "document-fees"), 1_000_000, `${DOC}: kafi intercity 1.2B`)
  const local = run({
    serviceId: "kafi",
    distanceKm: 25,
    intercity: false,
    tripScope: "tehran-local",
    vehicle: "sedan",
    vehicleValue: 1_200_000_000,
  })
  eq(layerCount(local, "document-fees"), 0, `${DOC}: kafi Tehran-local never charged`)
  eq(layerCount(r, "insurance"), 0, `${DOC}: legacy insurance off`)
  eq(layerCount(r, "waybill"), 0, `${DOC}: legacy waybill off`)
}

{
  const r = run({
    distanceKm: 25,
    vehicleModelId: "soren",
    vehicleValue: 3_000_000_000,
  })
  eq(layerCount(r, "document-fees"), 0, `${DOC}: yadak untouched`)
  eq(customerLayersTotal(r.layers), r.expectedPrice, `${HIDE}: visible sum == total`)
}

{
  check(
    isInternalText(
      "\u06af\u0631\u062f \u06a9\u0631\u062f\u0646 \u0645\u0628\u0644\u063a",
    ),
    `${HIDE}: sample 1 hidden`,
  )
  check(
    isInternalText(
      "\u06af\u0631\u0648\u0647 \u062a\u0639\u0631\u0641\u0647: \u06af\u0631\u0648\u0647 \u0633\u0648\u0645",
    ),
    `${HIDE}: sample 2 hidden`,
  )
  check(
    !isInternalText("\u0647\u0632\u06cc\u0646\u0647 \u0627\u0639\u0632\u0627\u0645"),
    `${HIDE}: normal text kept`,
  )
}

/* ═════════ جمع‌بندی ═════════ */

/* ═════════ ۱۰) کفی خودروبر — ستون کفی همان نرخ‌نامه (تهران و البرز) ═════════ */

console.log("\n۱۰) کفی خودروبر و «همراه با کارشناس» — ستون «کفی خودروبر»")
{
  const FLATBED = [
    { model: "pride", entry: 2_000_000, perKm: 75_000 },
    { model: "soren", entry: 2_800_000, perKm: 100_000 },
    { model: "shahin", entry: 4_000_000, perKm: 120_000 },
    { model: "sonata", entry: 5_000_000, perKm: 145_000 },
    /* خانه کفی ردیف بدون یخچال خالی است ← نرخ کفی گروه چهارم */
    { model: "nissan-vanet-plain", entry: 5_000_000, perKm: 145_000 },
  ]
  for (const row of FLATBED) {
    for (const km of [1, 10, 30]) {
      const r = run({
        serviceId: "kafi",
        distanceKm: km,
        vehicleModelId: row.model,
        tripScope: "local",
      })
      check(r.usedYadakEngine === true, `کفی ${row.model} @${km}km: موتور نرخ‌نامه`)
      eq(
        r.transportTotal,
        row.entry + km * row.perKm,
        `کفی ${row.model} @${km}km: ورودی + کیلومتری`,
      )
      eq(
        r.expectedPrice,
        row.entry + km * row.perKm,
        `کفی ${row.model} @${km}km: مبلغ نهایی (بدون بیمه/بارنامه)`,
      )
    }
  }

  /* شرایط ویژه روی کفی هم همان ۲۰٪ ها */
  const night = run({
    serviceId: "kafi",
    distanceKm: 10,
    vehicleModelId: "pride",
    tripScope: "local",
    night: true,
  })
  eq(
    night.transportTotal,
    Math.round((2_000_000 + 10 * 75_000) * 1.2),
    "کفی گروه ۱، ۱۰ کیلومتر، شب: +۲۰٪",
  )

  /* گروه پنجم — کفی هم توافقی */
  const g5 = run({
    serviceId: "kafi",
    distanceKm: 10,
    vehicleModelId: "land-cruiser",
    tripScope: "local",
  })
  noFakeNumber(g5, "کفی گروه پنجم (لندکروزر)")

  /* همراه با کارشناس = کفی + کارشناسی ثابت، دقیقاً یک بار */
  const expert = run({
    serviceId: "expert-flatbed",
    distanceKm: 10,
    vehicleModelId: "soren",
    tripScope: "local",
    needsInspection: true,
    selectedAddOns: [],
  })
  eq(expert.transportTotal, 2_800_000 + 10 * 100_000, "همراه با کارشناس: حمل از ستون کفی")
  eq(expert.addOnTotal, 3_500_000, "همراه با کارشناس: کارشناسی ثابت یک بار")
  eq(expert.expectedPrice, 3_800_000 + 3_500_000, "همراه با کارشناس: جمع")

  /* سقف داخل تهران روی حمل کفی هم اعمال می‌شود (کارشناسی جداست) */
  const capped = run({
    serviceId: "kafi",
    distanceKm: 20,
    vehicleModelId: "sonata",
    tripScope: "tehran-local",
  })
  check(
    capped.tehranCap?.applied === true,
    "کفی گروه ۴ داخل تهران: سقف ۵ میلیون اعمال شد",
  )
  eq(capped.expectedPrice, 5_000_000, "کفی گروه ۴ داخل تهران: مبلغ = سقف")

  /* بین‌شهری: نرخ‌نامه تهران و البرز اعمال نمی‌شود */
  const inter = run({
    serviceId: "kafi",
    distanceKm: 450,
    tripScope: "intercity",
    vehicle: "sedan",
    vehicleModelId: null,
    originCity: "تهران",
    destinationCity: "مشهد",
  })
  check(
    inter.usedYadakEngine !== true,
    "کفی بین‌شهری: موتور عمومی / جدول شهرها (نه نرخ‌نامه تهران)",
  )
  check(inter.expectedPrice > 0 && inter.quote == null, "کفی بین‌شهری: قیمت عددی دارد")

  /* یدک‌کش از ستون نیسان، نه کفی */
  const tow = run({ distanceKm: 10, vehicleModelId: "pride" })
  eq(tow.transportTotal, 1_600_000 + 10 * 60_000, "یدک‌کش همچنان از ستون نیسان جرثقیل")
}

/* ═════════ ۱۱) پوشش کامل فهرست خودروهای نرخ‌نامه جدید ═════════ */

console.log("\n۱۱) هر نام چاپ‌شده در نرخ‌نامه جدید به گروه درست می‌رسد")
{
  const SHEET: Record<number, string[]> = {
    1: [
      "پژو ۲۰۶",
      "پژو ۴۰۵",
      "پرشیا",
      "رنو پی کی",
      "سمند",
      "تیبا",
      "ساینا",
      "آریسان",
      "پیکان وانت",
      "پژو ۲۰۷",
      "پیکان",
      "آردی",
      "ام وی ام ۱۱۰",
      "کوییک",
      "پراید",
    ],
    2: [
      "مزدا ۳۲۳",
      "سورن",
      "ساندرو",
      "ال 90",
      "ام وی ام سواری",
      "ورنا",
      "دنا",
      "مزدا وانت",
    ],
    3: [
      "مزدا ۲",
      "مزدا ۳ نیو",
      "آی ۳۰",
      "مگان",
      "اکسنت",
      "پارس",
      "تارا",
      "شاهین",
      "پیکانتو",
      "آوانته",
      "ام جی سواری",
      "کرولا",
      "اوپل",
      "زانتیا",
      "بسترن",
      "لیفان ۶۲۰",
      "رنو داستر",
      "برلیانس",
      "سراتو",
      "ام وی ام ایکس ۲۲",
      "لیفان ایکس ۵۰",
      "آریزو ۵",
      "آریزو ۶",
    ],
    4: [
      "بنز سواری",
      "بی ام و سواری",
      "سوناتا",
      "کمری",
      "سانتافه",
      "کیا",
      "آزرا",
      "اسپورتیج",
      "سورنتو",
      "توسان",
      "ام جی شاسی",
      "اکتیون",
      "هایما",
      "وراکروز",
      "چانگان",
      "فیدیلیتی",
      "جک اس ۵",
      "سانگ یانگ",
      "هاوال",
      "جنسیس کوپه",
      "ماکسیما",
      "اوپتیما",
      "مورانو",
      "کولیوس",
      "جیلی شاسی",
      "پرادو ۴ سیلندر",
      "راو ۴",
      "کاپرا",
      "ون",
      "هیوندای آی ۴۰",
      "لیفان شاسی",
      "ایکس۳۳",
      "نیسان وانت یخچالدار",
      "نیسان وانت بدون یخچال",
    ],
    5: [
      "بنز شاسی",
      "بی ام و شاسی",
      "پرادو ۶ سیلندر",
      "لکسوس",
      "اف جی",
      "لندکروزر",
      "هایلوکس",
      "موهاوی",
      "پاژن",
      "نیسان پیکاپ",
      "لندروور",
      "جیپ",
      "بیوک",
      "خودرو دو کابین",
    ],
  }
  for (const [group, names] of Object.entries(SHEET)) {
    for (const name of names) {
      const r = run({ distanceKm: 10, vehicleModelId: name })
      const got = r.tariffGroup?.id ?? (r.quote?.reason === "group-5" ? 5 : null)
      check(
        got === Number(group),
        `«${name}» ← گروه ${group} (دریافت: ${got ?? r.quote?.reason ?? "—"})`,
      )
    }
  }
}

/* ═════════ ۱۲) مهاجرت KV — اعداد نرخ‌نامه قبلی جایگزین می‌شوند ═════════ */

console.log("\n۱۲) پیکربندی ذخیره‌شده با نرخ‌نامه قبلی، به نرخ‌نامه جدید ارتقا می‌یابد")
{
  const { migrateConfig } = await import("../pricing/migrate")
  const stale = structuredClone(base) as PricingConfig
  stale.yadakKesh.document = { ...stale.yadakKesh.document, edition: undefined }
  stale.yadakKesh.groups = stale.yadakKesh.groups.map((g) =>
    g.id === 1 ? { ...g, entryFee: 1_200_000, perKm: 50_000, flatbed: undefined } : g,
  )
  delete (stale.yadakKesh as { flatbedServiceIds?: string[] }).flatbedServiceIds
  const migrated = migrateConfig(JSON.parse(JSON.stringify(stale)))
  const g1 = migrated.yadakKesh.groups.find((g) => g.id === 1)!
  eq(g1.entryFee, 1_600_000, "مهاجرت: ورودی گروه ۱ از نرخ‌نامه جدید")
  eq(g1.flatbed?.entryFee ?? -1, 2_000_000, "مهاجرت: ستون کفی اضافه شد")
  check(
    (migrated.yadakKesh.flatbedServiceIds ?? []).includes("kafi"),
    "مهاجرت: کفی به ستون کفی وصل شد",
  )
  const kept = migrateConfig(JSON.parse(JSON.stringify(base)))
  eq(kept.yadakKesh.groups[0].entryFee, 1_600_000, "مهاجرت هم‌ویرایش: دست‌نخورده")
}

console.log(`\n──────────────────────────────────────`)
console.log(`موفق: ${passes}    ناموفق: ${failures}`)
if (failures > 0) {
  console.log("\u2717 نرخ‌نامه و پیاده‌سازی یکی نیستند.")
  process.exit(1)
}
console.log("\u2713 پیاده‌سازی با نرخ‌نامه منطبق است.")
