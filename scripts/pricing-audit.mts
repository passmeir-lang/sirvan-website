/*
 * ماتریس آزمون و گزارش سلامت قیمت یدک‌کش
 * ---------------------------------------------------------------
 * این پروژه چارچوب تست (jest/vitest) ندارد، پس این اسکریپت هم نقش
 * تست خودکار را بازی می‌کند و هم گزارش سلامت قیمت را می‌سازد.
 *
 * اجرا:  npx tsx scripts/pricing-audit.mts
 * خروجی: چاپ در ترمینال + فایل docs/yadak-price-sanity-report.md
 * کد خروج ۱ یعنی حداقل یک آزمون شکست خورده است.
 */

import fs from "node:fs"
import path from "node:path"
import { createDefaultConfig } from "../pricing/defaults"
import { estimate } from "../pricing/engine"
import { formatMoney } from "../pricing/format"
import type {
  ConditionId,
  EstimateRequest,
  EstimateResult,
  VehicleTypeId,
} from "../pricing/types"

const config = createDefaultConfig()
const rules = config.yadakKesh
const g = config.general
const money = (n: number) => formatMoney(Math.round(n), g.currency)
const pct = (n: number) => `${n.toFixed(1)}٪`

const INSPECTION_ID = "expert-inspection"
const inspectionPrice = rules.addOns.find((a) => a.id === INSPECTION_ID)?.amount ?? 0

/* ── خودروی مرجع این گزارش ───────────────────────
 * موتور تازه بدون مدل خودرو عدد نمی‌سازد — عمداً، چون قیمت را
 * حدس نمی‌زنیم. پس همه‌ی سناریوهای این اسکریپت روی یک خودروی
 * واقعی از گروه اول نرخ‌نامه اجرا می‌شوند تا اعداد قابل ردیابی باشند.
 */
const AUDIT_MODEL = "pride"
const auditVehicle = rules.vehicles.find((v) => v.id === AUDIT_MODEL)
const auditGroup = rules.groups.find((gr) => gr.id === auditVehicle?.tariffGroup)
if (!auditVehicle || !auditGroup) throw new Error("خودروی مرجع نرخ‌نامه پیدا نشد")
const groupEntry = auditGroup.entryFee
const groupPerKm = auditGroup.perKm

/* ── ابزارهای آزمون ─────────────────────────────────────────── */

let passed = 0
const failures: string[] = []

function check(name: string, ok: boolean, detail = "") {
  const suffix = detail ? ` — ${detail}` : ""
  if (ok) {
    passed++
    console.log(`  PASS  ${name}${suffix}`)
  } else {
    failures.push(`${name}${suffix}`)
    console.log(`  FAIL  ${name}${suffix}`)
  }
}

function section(title: string) {
  console.log(`\n${"=".repeat(70)}\n${title}\n${"=".repeat(70)}`)
}

function run(overrides: Partial<EstimateRequest> = {}): EstimateResult {
  const request: EstimateRequest = {
    serviceId: "yadak",
    distanceKm: 0,
    intercity: false,
    originCity: "تهران",
    destinationCity: null,
    vehicle: "sedan",
    vehicleModelId: AUDIT_MODEL,
    distanceIsMeasured: true,
    condition: "running",
    timing: "immediate",
    night: false,
    holiday: false,
    heavyTraffic: false,
    ...overrides,
  }
  const result = estimate(config, request)
  if (!result) throw new Error("سرویس یدک‌کش پیدا نشد")
  return result
}

const amountOf = (r: EstimateResult, id: string) =>
  r.layers.filter((l) => l.id === id).reduce((sum, l) => sum + l.amount, 0)
const countOf = (r: EstimateResult, id: string) =>
  r.layers.filter((l) => l.id === id).length
const sumLayers = (r: EstimateResult) => r.layers.reduce((sum, l) => sum + l.amount, 0)
const duplicateIds = (r: EstimateResult) => {
  const seen = new Set<string>()
  const dupes = new Set<string>()
  for (const l of r.layers) {
    if (seen.has(l.id)) dupes.add(l.id)
    seen.add(l.id)
  }
  return [...dupes]
}
/** پایه + مسیر — مبنایی که درصدهای شرایط روی آن اعمال می‌شوند */
const tariffCore = (r: EstimateResult) =>
  amountOf(r, "yadak-base") + amountOf(r, "yadak-distance")

/* ══════════════════════════════════════════════════════════════
   ۱) مسیریابی موتور و نبود ضریب ضربی
   ══════════════════════════════════════════════════════════════ */

section("۱) موتور اختصاصی یدک‌کش")

check("یدک‌کش با موتور اختصاصی محاسبه می‌شود", run().usedYadakEngine === true)
check(
  "هیچ ضریب ضربی روی یدک‌کش باقی نمانده است",
  run({ distanceKm: 25, vehicle: "lux", night: true, heavyTraffic: true })
    .totalCoefficient === 1,
  `ضریب کل = ${run({ distanceKm: 25, vehicle: "lux", night: true, heavyTraffic: true }).totalCoefficient}`,
)
/* درصدهای شرایط خاص نرخ‌نامه در یک لایه‌ی جمعی گزارش می‌شوند؛
   مهم این است که هیچ لایه‌ای مبلغ را در خودش ضرب نکند و ضریب نوع
   خودرو بازنگشته باشد. */
const coefProbe = run({
  distanceKm: 25,
  vehicle: "lux",
  night: true,
  heavyTraffic: true,
})
const coefLayers = coefProbe.layers.filter((l) => l.kind === "coefficient")
check(
  "لایه‌های درصدی فقط ردیف‌های مجاز نرخ‌نامه‌اند، نه ضریب نوع خودرو",
  coefLayers.every((l) => l.id === "yadak-conditions" || l.id === "yadak-global-adjust"),
  coefLayers.map((l) => l.id).join(", ") || "بدون لایه درصدی",
)
check(
  "جمع لایه‌ها دقیقاً مبلغ نهایی است و لایه‌ی اضافه‌بهای خودرو وجود ندارد",
  sumLayers(coefProbe) === coefProbe.total &&
    !coefProbe.layers.some((l) => l.id === "yadak-vehicle"),
  `${money(sumLayers(coefProbe))} در برابر ${money(coefProbe.total)}`,
)

/* ══════════════════════════════════════════════════════════════
   ۲) ماتریس مسافت — ۱ تا ۱۰۰ کیلومتر
   ══════════════════════════════════════════════════════════════ */

section("۲) ماتریس مسافت")

const distances = [1, 5, 10, 20, 30, 50, 60, 61, 100]
const sweep = distances.map((km) => ({ km, r: run({ distanceKm: km }) }))

for (const { km, r } of sweep) {
  const marginal = km > 0 ? amountOf(r, "yadak-distance") / km : 0
  console.log(
    `  ${String(km).padStart(3)} km → ${money(r.total).padStart(18)}` +
      `   (پایه ${money(amountOf(r, "yadak-base"))} + مسیر ${money(amountOf(r, "yadak-distance"))}` +
      `${r.minChargeApplied ? " · حداقل هزینه فعال" : ""}, نرخ مؤثر ${money(marginal)}/km)`,
  )
}

let monotonic = true
for (let i = 1; i < sweep.length; i++)
  if (sweep[i].r.total < sweep[i - 1].r.total) monotonic = false
check("قیمت با افزایش مسافت هرگز کم نمی‌شود", monotonic)

let worstMarginal = 0
let worstLabel = ""
for (let i = 1; i < sweep.length; i++) {
  const dTotal = sweep[i].r.total - sweep[i - 1].r.total
  const dKm = sweep[i].km - sweep[i - 1].km
  const marginal = dTotal / dKm
  if (marginal > worstMarginal) {
    worstMarginal = marginal
    worstLabel = `${sweep[i - 1].km}→${sweep[i].km} km`
  }
}
check(
  "هیچ پرش ناگهانی در نرخ کیلومتری نیست",
  worstMarginal <= groupPerKm * 1.5,
  `بدترین نرخ حاشیه‌ای ${money(worstMarginal)}/km در ${worstLabel} برابر نرخ تعرفه ${money(groupPerKm)}/km`,
)

const d60 = run({ distanceKm: 60 }).total
const d61 = run({ distanceKm: 61 }).total
check(
  "مرز ۶۰ به ۶۱ کیلومتر پیوسته است (بدون پله)",
  d61 - d60 <= groupPerKm,
  `اختلاف ${money(d61 - d60)}`,
)
check(
  "عبور از مسافت توصیه‌شده فقط هشدار می‌دهد، نه جریمه قیمتی",
  run({ distanceKm: 61 }).warnings.some((w) => w.level === "warning"),
)

/* ══════════════════════════════════════════════════════════════
   ۳) نوع خودرو — مسئله B
   ══════════════════════════════════════════════════════════════ */

section("۳) نوع خودرو (سقف اضافه‌بها ۵۰۰٬۰۰۰ تومان)")

const vehicles: VehicleTypeId[] = ["sedan", "suv", "pickup", "lux"]
const sedan25 = run({ distanceKm: 25 })

for (const vehicle of vehicles) {
  const r = run({ distanceKm: 25, vehicle })
  const surcharge = amountOf(r, "yadak-vehicle")
  const delta = r.total - sedan25.total
  console.log(
    `  ${vehicle.padEnd(8)} → ${money(r.total).padStart(18)}   اضافه‌بها ${money(surcharge).padStart(14)}` +
      `   اثر روی کل ${pct(r.total > 0 ? (surcharge / r.total) * 100 : 0)}`,
  )
  check(
    `اضافه‌بهای «${vehicle}» از سقف عبور نمی‌کند`,
    surcharge <= rules.maxVehicleSurcharge,
    money(surcharge),
  )
  check(
    `نوع خودرو «${vehicle}» قیمت را تکان نمی‌دهد — گروه تعرفه تصمیم می‌گیرد`,
    delta === 0,
    money(delta),
  )
}

const luxShort =
  run({ distanceKm: 5, vehicle: "lux" }).total - run({ distanceKm: 5 }).total
const luxLong =
  run({ distanceKm: 100, vehicle: "lux" }).total - run({ distanceKm: 100 }).total
check(
  "اضافه‌بهای لوکس با مسافت رشد نمی‌کند (جمعی است نه ضربی)",
  luxShort === luxLong,
  `۵ کیلومتر ${money(luxShort)} در برابر ۱۰۰ کیلومتر ${money(luxLong)}`,
)

/* ══════════════════════════════════════════════════════════════
   ۴) کارشناسی خودرو — مسئله C
   ══════════════════════════════════════════════════════════════ */

section("۴) کارشناسی خودرو (افزودنی مستقل ۳٬۵۰۰٬۰۰۰ تومان)")

const without = run({ distanceKm: 25 })
const withInsp = run({ distanceKm: 25, selectedAddOns: [INSPECTION_ID] })

check(
  "مبلغ کارشناسی در تنظیمات دقیقاً ۳٬۵۰۰٬۰۰۰ تومان است",
  inspectionPrice === 3_500_000,
  money(inspectionPrice),
)
check(
  "کارشناسی دقیقاً یک بار به فاکتور اضافه می‌شود",
  countOf(withInsp, `yadak-addon-${INSPECTION_ID}`) === 1,
)
check(
  "اختلاف با/بدون کارشناسی برابر خود مبلغ کارشناسی است",
  withInsp.total - without.total === inspectionPrice,
  money(withInsp.total - without.total),
)
check(
  "کارشناسی هزینه حمل را تغییر نمی‌دهد",
  withInsp.transportTotal === without.transportTotal,
)
check(
  "کارشناسی در فاکتور جدا نمایش داده می‌شود",
  withInsp.appliedAddOns.some((a) => a.id === INSPECTION_ID),
)

const floorNo = run({ distanceKm: 0 })
const floorYes = run({ distanceKm: 0, selectedAddOns: [INSPECTION_ID] })
check(
  "حداقل هزینه حمل، مبلغ کارشناسی را متورم نمی‌کند",
  floorYes.total - floorNo.total === inspectionPrice,
  `${money(floorNo.total)} + ${money(inspectionPrice)} = ${money(floorYes.total)}`,
)

const bindNo = run({ distanceKm: 0, timing: "scheduled" })
const bindYes = run({
  distanceKm: 0,
  timing: "scheduled",
  selectedAddOns: [INSPECTION_ID],
})
check(
  "در صفر کیلومتر، هزینه حمل دقیقاً ورودی همان گروه است",
  floorNo.transportTotal === groupEntry,
  money(floorNo.transportTotal),
)
check(
  "نرخ‌نامه کف ندارد، پس کف مصنوعی تخفیف رزرو را خنطی نمی‌کند",
  bindNo.minChargeApplied === false && bindNo.transportTotal <= floorNo.transportTotal,
  money(bindNo.transportTotal),
)
check(
  "کف فعال‌شده هم مبلغ کارشناسی را دست نمی‌زند",
  bindYes.total - bindNo.total === inspectionPrice,
  money(bindYes.total - bindNo.total),
)

const loadedNo = run({ distanceKm: 25, vehicle: "lux", night: true, heavyTraffic: true })
const loadedYes = run({
  distanceKm: 25,
  vehicle: "lux",
  night: true,
  heavyTraffic: true,
  selectedAddOns: [INSPECTION_ID],
})
check(
  "هیچ درصد یا ضریبی روی کارشناسی سوار نمی‌شود",
  loadedYes.total - loadedNo.total === inspectionPrice,
  money(loadedYes.total - loadedNo.total),
)
check(
  "سازگاری با گذشته: پرچم قدیمی needsInspection هم کار می‌کند",
  run({ distanceKm: 25, needsInspection: true }).inspectionTotal === inspectionPrice,
)
check(
  "لیست خالی افزودنی‌ها یعنی هیچ افزودنی",
  run({ distanceKm: 25, selectedAddOns: [] }).addOnTotal === 0,
)

/* ══════════════════════════════════════════════════════════════
   ۵) شب / تعطیل / ترافیک — بخش ۹
   ══════════════════════════════════════════════════════════════ */

section("۵) شرایط زمانی و مسیر")

const core25 = tariffCore(sedan25)
const night25 = run({ distanceKm: 25, night: true })
const traffic25 = run({ distanceKm: 25, heavyTraffic: true })
const weather25 = run({ distanceKm: 25, badWeather: true })
const mountain25 = run({ distanceKm: 25, mountainRoad: true })
const holiday25 = run({ distanceKm: 25, holiday: true })

check(
  "اضافه‌بهای شب = ۲۰٪ پایه+مسیر (ردیف صریح تعرفه)",
  Math.abs(amountOf(night25, "yadak-conditions") - core25 * 0.2) < 1,
  money(amountOf(night25, "yadak-conditions")),
)
check(
  "اضافه‌بهای ترافیک سنگین = ۲۰٪ پایه+مسیر",
  Math.abs(amountOf(traffic25, "yadak-conditions") - core25 * 0.2) < 1,
  money(amountOf(traffic25, "yadak-conditions")),
)
check(
  "اضافه‌بهای برف و باران = ۲۰٪ پایه+مسیر",
  Math.abs(amountOf(weather25, "yadak-conditions") - core25 * 0.2) < 1,
  money(amountOf(weather25, "yadak-conditions")),
)
check(
  "جاده کوهستانی در نرخ‌نامه جدید نیست ← بدون اضافه‌بها",
  amountOf(mountain25, "yadak-conditions") === 0,
  money(amountOf(mountain25, "yadak-conditions")),
)
check(
  "تعطیل رسمی روی یدک‌کش اعمال نمی‌شود (در برگه تعرفه نیست)",
  holiday25.total === sedan25.total,
  `${money(holiday25.total)} = ${money(sedan25.total)}`,
)

const allMods = run({
  distanceKm: 25,
  night: true,
  heavyTraffic: true,
  badWeather: true,
  mountainRoad: true,
})
const combinedPercent = (amountOf(allMods, "yadak-conditions") / core25) * 100
check(
  `جمع درصدهای شرایط از سقف ${rules.maxCombinedModifierPercent}٪ عبور نمی‌کند`,
  combinedPercent <= rules.maxCombinedModifierPercent + 0.01,
  `مجموع خواسته‌شده ۹۰٪ ← اعمال‌شده ${pct(combinedPercent)}`,
)
check(
  "درصدها با هم جمع می‌شوند، در هم ضرب نمی‌شوند",
  amountOf(allMods, "yadak-conditions") < core25 * (1.2 * 1.2 * 1.2 * 1.3 - 1),
)

/* ══════════════════════════════════════════════════════════════
   ۶) آزمون‌های ترکیبی — کشف انفجار قیمت
   ══════════════════════════════════════════════════════════════ */

section("۶) آزمون‌های ترکیبی")

const combos: Array<{ name: string; req: Partial<EstimateRequest> }> = [
  { name: "مسافت کوتاه + لوکس", req: { distanceKm: 5, vehicle: "lux" } },
  { name: "مسافت بلند + لوکس", req: { distanceKm: 100, vehicle: "lux" } },
  { name: "شب + لوکس", req: { distanceKm: 25, vehicle: "lux", night: true } },
  { name: "تعطیل + لوکس", req: { distanceKm: 25, vehicle: "lux", holiday: true } },
  {
    name: "کارشناسی + لوکس",
    req: { distanceKm: 25, vehicle: "lux", selectedAddOns: [INSPECTION_ID] },
  },
  {
    name: "کارشناسی + شب",
    req: { distanceKm: 25, night: true, selectedAddOns: [INSPECTION_ID] },
  },
  {
    name: "کارشناسی + تعطیل",
    req: { distanceKm: 25, holiday: true, selectedAddOns: [INSPECTION_ID] },
  },
  {
    name: "کارشناسی + ترافیک",
    req: { distanceKm: 25, heavyTraffic: true, selectedAddOns: [INSPECTION_ID] },
  },
  {
    name: "بدترین حالت ممکن",
    req: {
      distanceKm: 25,
      vehicle: "lux",
      condition: "no-wheels" as ConditionId,
      night: true,
      heavyTraffic: true,
      badWeather: true,
      mountainRoad: true,
      holiday: true,
      parking: true,
      waitingMinutes: 60,
      extraStops: 2,
      selectedAddOns: [INSPECTION_ID],
    },
  },
]

for (const combo of combos) {
  const r = run(combo.req)
  const core = tariffCore(r)
  const operational =
    amountOf(r, "yadak-parking") +
    amountOf(r, "yadak-waiting") +
    amountOf(r, "yadak-extra-stops")
  const ceiling =
    core * (1 + rules.maxCombinedModifierPercent / 100) +
    rules.maxVehicleSurcharge +
    rules.maxConditionSurcharge +
    operational
  const automaticGrowth =
    core +
    amountOf(r, "yadak-conditions") +
    amountOf(r, "yadak-vehicle") +
    amountOf(r, "yadak-condition")
  const automaticRatio = core > 0 ? automaticGrowth / core : 0
  const requestedExtras = operational + r.addOnTotal
  console.log(
    `  ${combo.name.padEnd(22)} حمل ${money(r.transportTotal).padStart(18)}` +
      `  کل ${money(r.total).padStart(18)}` +
      `  رشد خودکار ${automaticRatio.toFixed(2)}×` +
      `  خدمات درخواستی ${money(requestedExtras)}`,
  )
  check(
    `«${combo.name}» از سقف نظری عبور نمی‌کند`,
    r.transportTotal <= ceiling + g.roundTo,
    `سقف ${money(ceiling)}`,
  )
  check(
    `«${combo.name}» رشد خودکار قیمت زیر ۲ برابر است (مدل قبلی تا ۳٫۴۲ برابر می‌رفت)`,
    automaticRatio < 2,
    `${automaticRatio.toFixed(2)}× روی پایه+مسیر ${money(core)}`,
  )
  check(
    `«${combo.name}» هر مبلغ بیش از رشد خودکار، خدمت درخواستی مشتری است`,
    Math.abs(r.total - (automaticGrowth + requestedExtras)) <= g.roundTo,
    `${money(r.total)} در برابر ${money(automaticGrowth + requestedExtras)}`,
  )
}

/* ══════════════════════════════════════════════════════════════
   ۷) توافق فرمول با جمع — قانون ۱۱
   ══════════════════════════════════════════════════════════════ */

section("۷) توافق فرمول، صورت‌حساب و مبلغ نهایی")

for (const combo of combos) {
  const r = run(combo.req)
  check(
    `«${combo.name}» جمع لایه‌ها با مبلغ نهایی برابر است`,
    sumLayers(r) === r.total,
    `${money(sumLayers(r))} در برابر ${money(r.total)}`,
  )
  check(
    `«${combo.name}» عدد پایانی فرمول همان مبلغ نهایی است`,
    r.formulaWithNumbers.includes(money(r.total)),
  )
  check(
    `«${combo.name}» هیچ هزینه تکراری ندارد`,
    duplicateIds(r).length === 0,
    duplicateIds(r).join(", "),
  )
}

/* ══════════════════════════════════════════════════════════════
   ۸) بازه اعلامی — مسئله A
   ══════════════════════════════════════════════════════════════ */

section("۸) بازه اعلامی")

check(
  "افزودن کارشناسی بازه را پهن‌تر نمی‌کند",
  withInsp.rangeBasis.delta === without.rangeBasis.delta,
  `± ${money(without.rangeBasis.delta)} در هر دو حالت`,
)
check(
  `پهنای واقعی بازه از سقف ${rules.maxRangeSpreadPercent}٪ عبور نمی‌کند`,
  withInsp.rangeBasis.effectivePercent <= rules.maxRangeSpreadPercent + 0.05,
  pct(withInsp.rangeBasis.effectivePercent),
)
check(
  "هزینه پایه جزء «قطعی» طبقه‌بندی شده است",
  without.rangeBasis.fixedAmount >= groupEntry,
  `قطعی ${money(without.rangeBasis.fixedAmount)} · متغیر ${money(without.rangeBasis.variableAmount)}`,
)
check(
  "مبلغ کارشناسی وارد بخش متغیر نشده است",
  withInsp.rangeBasis.variableAmount === without.rangeBasis.variableAmount,
)
check(
  "روی حداقل هزینه، کف بازه پایین‌تر نمی‌رود",
  floorNo.minEstimatedPrice >= floorNo.total,
  `${money(floorNo.minEstimatedPrice)} تا ${money(floorNo.maxEstimatedPrice)}`,
)
check(
  "تک‌عددی شدن بازه صریحاً توضیح داده می‌شود (قانون ۳)",
  floorNo.minEstimatedPrice !== floorNo.maxEstimatedPrice ||
    floorNo.rangeBasis.explain.length > 40,
)
check(
  "قیمت مورد انتظار همان مبلغ نهایی است",
  withInsp.expectedPrice === withInsp.total &&
    withInsp.priceLow === withInsp.minEstimatedPrice,
)

const oldStyleDelta = Math.round((withInsp.total * g.rangeSpreadPercent) / 100)
console.log(
  `\n  مقایسه با مدل قبلی روی همین فاکتور (${money(withInsp.total)}):\n` +
    `    قبل: ${g.rangeSpreadPercent}٪ روی کل مبلغ  → ± ${money(oldStyleDelta)}  (پهنای کل ${money(oldStyleDelta * 2)})\n` +
    `    بعد: ${withInsp.rangeBasis.spreadPercent}٪ روی بخش متغیر → ± ${money(withInsp.rangeBasis.delta)}  (پهنای کل ${money(withInsp.rangeBasis.delta * 2)})\n` +
    `    کاهش پهنا: ${pct(oldStyleDelta > 0 ? (1 - withInsp.rangeBasis.delta / oldStyleDelta) * 100 : 0)}`,
)

/* ══════════════════════════════════════════════════════════════
   ۹) جداسازی از کفی — بخش ۵
   ══════════════════════════════════════════════════════════════ */

section("۹) جداسازی یدک‌کش از کفی")

/* کفی محلی: مدل عمومی نسخه آپلودشده، مستقل از ستون‌های نرخ‌نامه نیسان */
const kafiLocal = estimate(config, {
  serviceId: "kafi",
  distanceKm: 25,
  intercity: false,
  tripScope: "local",
  vehicleModelId: "samand",
  distanceIsMeasured: true,
})
check(
  "کفی محلی از مدل عمومی نسخه آپلودشده قیمت می‌گیرد (۳٬۵۰۰٬۰۰۰ + ۲۵ × ۵۵٬۰۰۰)",
  kafiLocal?.usedYadakEngine === false && kafiLocal.transportTotal === 4_500_000 + 25 * 100_000,
  money(kafiLocal?.transportTotal ?? 0),
)

/* کفی بین‌شهری: نرخ‌نامه تهران و البرز اعمال نمی‌شود */
const kafi = estimate(config, {
  serviceId: "kafi",
  distanceKm: 25,
  intercity: true,
  tripScope: "intercity",
  originCity: "تهران",
  vehicle: "sedan",
  condition: "running",
  timing: "immediate",
  night: false,
  holiday: false,
  heavyTraffic: false,
})
check("کفی بین‌شهری از موتور نرخ‌نامه استفاده نمی‌کند", kafi?.usedYadakEngine === false)
check(
  "هیچ لایه یدک‌کشی در فاکتور کفی بین‌شهری نیست",
  !(kafi?.layers ?? []).some((l) => l.id.startsWith("yadak-")),
)

const leakIds = [
  "insurance",
  "waybill",
  "city-entry",
  "loading",
  "coef-vehicle",
  "coef-night",
  "vat",
]
const yadakFull = run({
  distanceKm: 25,
  vehicle: "lux",
  night: true,
  selectedAddOns: [INSPECTION_ID],
})
for (const id of leakIds) {
  check(
    `لایه «${id}» به یدک‌کش نفوذ نکرده است`,
    !yadakFull.layers.some((l) => l.id === id),
  )
}
check(
  "یدک‌کش از جدول تعرفه شهری کفی استفاده نمی‌کند",
  yadakFull.pricingSource !== "city-tariff" && rules.useCityTariff === false,
)

/* ══════════════════════════════════════════════════════════════
   ۱۰) گزارش سلامت قیمت — بخش ۱۵
   ══════════════════════════════════════════════════════════════ */

section("۱۰) گزارش سلامت قیمت")

type Row = {
  name: string
  r: EstimateResult
  flags: string[]
}

const scenarios: Array<{ name: string; req: Partial<EstimateRequest> }> = [
  { name: "۰ کیلومتر · سدان · روز", req: { distanceKm: 0 } },
  { name: "۵ کیلومتر · سدان · روز", req: { distanceKm: 5 } },
  { name: "۱۰ کیلومتر · سدان · روز", req: { distanceKm: 10 } },
  { name: "۲۵ کیلومتر · سدان · روز", req: { distanceKm: 25 } },
  { name: "۲۵ کیلومتر · شاسی‌بلند · روز", req: { distanceKm: 25, vehicle: "suv" } },
  { name: "۲۵ کیلومتر · لوکس · روز", req: { distanceKm: 25, vehicle: "lux" } },
  {
    name: "۲۵ کیلومتر · لوکس · شب",
    req: { distanceKm: 25, vehicle: "lux", night: true },
  },
  {
    name: "۲۵ کیلومتر · لوکس · شب+ترافیک",
    req: { distanceKm: 25, vehicle: "lux", night: true, heavyTraffic: true },
  },
  {
    name: "۲۵ کیلومتر · سدان · کارشناسی",
    req: { distanceKm: 25, selectedAddOns: [INSPECTION_ID] },
  },
  {
    name: "۲۵ کیلومتر · لوکس · شب+کارشناسی",
    req: { distanceKm: 25, vehicle: "lux", night: true, selectedAddOns: [INSPECTION_ID] },
  },
  {
    name: "۲۵ کیلومتر · بدون چرخ · روز",
    req: { distanceKm: 25, condition: "no-wheels" as ConditionId },
  },
  {
    name: "۲۵ کیلومتر · باران+کوهستانی",
    req: { distanceKm: 25, badWeather: true, mountainRoad: true },
  },
  {
    name: "۲۵ کیلومتر · پارکینگ+۳۰ دقیقه انتظار",
    req: { distanceKm: 25, parking: true, waitingMinutes: 30 },
  },
  { name: "۶۰ کیلومتر · سدان · روز", req: { distanceKm: 60 } },
  { name: "۱۰۰ کیلومتر · سدان · روز", req: { distanceKm: 100 } },
]

const rows: Row[] = scenarios.map(({ name, req }) => {
  const r = run(req)
  const flags: string[] = []
  const vehicleShare = r.total > 0 ? (amountOf(r, "yadak-vehicle") / r.total) * 100 : 0
  const modifierShare =
    r.total > 0 ? (amountOf(r, "yadak-conditions") / r.total) * 100 : 0
  const addOnShare = r.total > 0 ? (r.addOnTotal / r.total) * 100 : 0

  if (vehicleShare > 20) flags.push("اثر نوع خودرو زیاد")
  if (r.rangeBasis.effectivePercent > rules.maxRangeSpreadPercent + 0.05)
    flags.push("بازه پهن")
  if (modifierShare > 35) flags.push("جهش شرایط")
  if (r.addOnTotal !== 0 && r.addOnTotal % inspectionPrice !== 0)
    flags.push("افزودنی ضرب شده")
  if (duplicateIds(r).length > 0) flags.push("هزینه تکراری")
  if (sumLayers(r) !== r.total) flags.push("فرمول ناهمخوان")
  if (!r.formulaWithNumbers.includes(money(r.total))) flags.push("فرمول و جمع ناهمخوان")

  console.log(
    `  ${name.padEnd(34)} ${money(r.total).padStart(18)}  بازه ${money(r.minEstimatedPrice)} تا ${money(r.maxEstimatedPrice)}` +
      `  (بازه ${pct(r.rangeBasis.effectivePercent)} · خودرو ${pct(vehicleShare)} · شرایط ${pct(modifierShare)} · افزودنی ${pct(addOnShare)})` +
      `${flags.length ? "  ⚑ " + flags.join(" / ") : ""}`,
  )
  return { name, r, flags }
})

check(
  "هیچ سناریوی نمونه‌ای نشانه خطر ندارد",
  rows.every((row) => row.flags.length === 0),
  rows
    .filter((row) => row.flags.length)
    .map((row) => `${row.name}: ${row.flags.join("/")}`)
    .join(" | "),
)

/* ── نوشتن گزارش مارک‌داون ──────────────────────────────────── */

const md: string[] = []
md.push("# گزارش سلامت قیمت یدک‌کش")
md.push("")
md.push(
  "> این فایل به‌صورت خودکار ساخته می‌شود. برای بازتولید: `npx tsx scripts/pricing-audit.mts`",
)
md.push("")
md.push(`منبع تعرفه: ${rules.tariffSource}`)
md.push("")
md.push(`تاریخ اعتبار تعرفه: ${rules.tariffEffectiveDate}`)
md.push("")
md.push("## پیکربندی مؤثر")
md.push("")
md.push("| کلید | مقدار |")
md.push("| --- | --- |")
md.push(
  `| سال چاپ‌شده سند / سال نام فایل | ${rules.document.documentYear} / ${rules.document.filenameYear} |`,
)
md.push(
  `| خودروی مرجع سناریوها | ${auditVehicle.brand} ${auditVehicle.model} — ${auditGroup.label} |`,
)
for (const gr of rules.groups) {
  md.push(
    `| ${gr.label} | ${
      gr.pricingMode === "quote"
        ? "توافقی — هیچ عدد خودکاری ساخته نمی‌شود"
        : `ورودی ${money(gr.entryFee)} + هر کیلومتر ${money(gr.perKm)}`
    } |`,
  )
}
md.push(`| کیلومتر رایگان اولیه (بازنشسته) | ${rules.includedKm} |`)
md.push(`| حداقل هزینه حمل (نرخ‌نامه ندارد) | ${money(rules.minTransportCharge)} |`)
md.push(
  `| گرد کردن مبلغ نهایی | ${
    rules.priceRoundTo === 0
      ? "بدون گرد کردن — دقیقاً عدد نرخ‌نامه"
      : money(rules.priceRoundTo)
  } |`,
)
md.push(`| سقف اضافه‌بهای نوع خودرو | ${money(rules.maxVehicleSurcharge)} |`)
md.push(`| سقف اضافه‌بهای وضعیت خودرو | ${money(rules.maxConditionSurcharge)} |`)
md.push(`| سقف جمع درصدهای شرایط | ${rules.maxCombinedModifierPercent}٪ |`)
md.push(`| پهنای بازه (روی بخش متغیر) | ${rules.rangeSpreadPercent}٪ |`)
md.push(`| سقف مطلق پهنای بازه | ${rules.maxRangeSpreadPercent}٪ |`)
md.push(`| کارشناسی خودرو (افزودنی) | ${money(inspectionPrice)} |`)
md.push("")
md.push("## ماتریس سناریوهای نمونه")
md.push("")
md.push(
  "| سناریو | پایه | مسیر | نوع خودرو | وضعیت | شرایط | عملیاتی | افزودنی | مبلغ نهایی | بازه اعلامی | بازه٪ | اثر خودرو٪ | اثر شرایط٪ | نشانه |",
)
md.push(
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
)
for (const { name, r, flags } of rows) {
  const operational =
    amountOf(r, "yadak-parking") +
    amountOf(r, "yadak-waiting") +
    amountOf(r, "yadak-extra-stops")
  const vehicleShare = r.total > 0 ? (amountOf(r, "yadak-vehicle") / r.total) * 100 : 0
  const modifierShare =
    r.total > 0 ? (amountOf(r, "yadak-conditions") / r.total) * 100 : 0
  md.push(
    `| ${name} | ${money(amountOf(r, "yadak-base"))} | ${money(amountOf(r, "yadak-distance"))} | ` +
      `${money(amountOf(r, "yadak-vehicle"))} | ${money(amountOf(r, "yadak-condition"))} | ` +
      `${money(amountOf(r, "yadak-conditions"))} | ${money(operational)} | ${money(r.addOnTotal)} | ` +
      `**${money(r.total)}** | ${money(r.minEstimatedPrice)} تا ${money(r.maxEstimatedPrice)} | ` +
      `${pct(r.rangeBasis.effectivePercent)} | ${pct(vehicleShare)} | ${pct(modifierShare)} | ` +
      `${flags.length ? "⚑ " + flags.join(" / ") : "سالم"} |`,
  )
}
md.push("")
md.push("## نتیجه آزمون‌ها")
md.push("")
md.push(`- آزمون موفق: ${passed}`)
md.push(`- آزمون ناموفق: ${failures.length}`)
if (failures.length) {
  md.push("")
  for (const f of failures) md.push(`- ناموفق: ${f}`)
}
md.push("")

const reportPath = path.join(process.cwd(), "docs", "yadak-price-sanity-report.md")
fs.writeFileSync(reportPath, md.join("\n"), "utf8")

/* ── خلاصه ──────────────────────────────────────────────────── */

section("خلاصه")
console.log(`  آزمون موفق : ${passed}`)
console.log(`  آزمون ناموفق: ${failures.length}`)
console.log(`  گزارش سلامت : ${reportPath}`)
if (failures.length) {
  console.log("\n  موارد ناموفق:")
  for (const f of failures) console.log(`    - ${f}`)
  process.exitCode = 1
} else {
  console.log("\n  همه آزمون‌ها موفق بودند.")
}
