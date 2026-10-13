/**
 * scripts/transformation-tests.mts — آزمون‌های رگرسیون تحول ۲۰۲۶-۱۰
 * اجرا: npx tsx scripts/transformation-tests.mts
 *   ۱) قاعده حومه کلان‌شهر تهران (پرچم پیش‌فرض خاموش؛ هر دو حالت)
 *   ۲) سقف داخل تهران و مدارک فقط بین‌شهری (گروه ۴ لوکس، گروه ۵ فقط استعلام)
 *   ۳) متادیتای صفحه: og:image، og:url، کنونیکال با اسلش پایانی
 *   ۴) تله ربات فرم سرنخ
 *   ۵) نگهبان محتوا: ادعاهای بدون پشتوانه و کلیدهای NEXT_PUBLIC برنمی‌گردند
 */
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { createDefaultConfig } from "../pricing/defaults"
import { estimate } from "../pricing/engine"
import { TEHRAN_LOCAL_PRICE_CAP } from "../pricing/local-rules"
import {
  classifyTrip,
  TEHRAN_METRO_SUBURBS_ARE_LOCAL,
  tehranMetroSatelliteOf,
} from "../pricing/trip-scope"
import type { EstimateRequest } from "../pricing/types"
import { pageMetadata } from "../lib/seo"
import { validateLead } from "../server/leads"

let pass = 0
let fail = 0
const check = (ok: boolean, label: string) => {
  ok ? pass++ : fail++
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${label}`)
}

const P = {
  vanak: { lat: 35.757, lon: 51.41 },
  tajrish: { lat: 35.8048, lon: 51.4337 },
  rey: { lat: 35.59, lon: 51.435 },
  pardis: { lat: 35.7417, lon: 51.7742 },
  shahriar: { lat: 35.6597, lon: 51.0592 },
  varamin: { lat: 35.3242, lon: 51.6457 },
  ikia: { lat: 35.4161, lon: 51.1522 },
  karaj: { lat: 35.8355, lon: 50.9915 },
  isfahan: { lat: 32.6539, lon: 51.666 },
}

console.log("\n۱) قاعده حومه کلان‌شهر")
check(TEHRAN_METRO_SUBURBS_ARE_LOCAL === false, "پیش‌فرض پرچم خاموش است (تصمیم مالک — قیمت فعلی حفظ می‌شود)")
check(classifyTrip(P.vanak, P.tajrish) === "tehran-local", "ونک ← تجریش: داخل تهران")
for (const k of ["pardis", "shahriar", "varamin", "ikia"] as const) {
  check(tehranMetroSatelliteOf(P[k]) !== null, `${k} جزو حومه تعریف‌شده است`)
  check(classifyTrip(P.vanak, P[k]) === "intercity", `ونک ← ${k} با پرچم خاموش: بین‌شهری (رفتار فعلی)`)
  check(
    classifyTrip(P.vanak, P[k], true, { metroSuburbsLocal: true }) === "local",
    `ونک ← ${k} با پرچم روشن: درون‌شهری`,
  )
}
check(classifyTrip(P.vanak, P.karaj, true, { metroSuburbsLocal: true }) === "intercity", "کرج همیشه بین‌شهری")
check(classifyTrip(P.vanak, P.isfahan, true, { metroSuburbsLocal: true }) === "intercity", "اصفهان همیشه بین‌شهری")

console.log("\n۲) سقف تهران و مدارک")
const config = createDefaultConfig()
const run = (req: Partial<EstimateRequest>) =>
  estimate(config, {
    serviceId: "kafi",
    distanceKm: 0,
    intercity: false,
    distanceIsMeasured: true,
    ...req,
  } as EstimateRequest)
for (const km of [1, 5, 20, 40, 80]) {
  for (const model of ["samand", "benz-sedan"]) {
    const r = run({ vehicle: model === "samand" ? "sedan" : "lux", vehicleModelId: model, distanceKm: km, tripScope: "tehran-local" })
    check(!!r && r.priceHigh <= TEHRAN_LOCAL_PRICE_CAP, `${model} ${km}km داخل تهران ≤ سقف (${r?.priceHigh.toLocaleString("en-US")})`)
    check(!!r && !r.layers.some((l) => /document|insurance|bill/i.test(l.id) && l.amount > 0), `${model} ${km}km داخل تهران بدون بارنامه/بیمه‌نامه`)
  }
}
const g5 = run({ serviceId: "yadak", vehicle: "suv", vehicleModelId: "mohave", distanceKm: 10, tripScope: "tehran-local" })
check(!!g5 && !!g5.quote, "نیسان گروه ۵ (موهاوی) همچنان فقط استعلام قیمت")
const inter = run({ vehicle: "sedan", vehicleModelId: "samand", distanceKm: 450, intercity: true, tripScope: "intercity" })
check(!!inter && inter.priceHigh > TEHRAN_LOCAL_PRICE_CAP, "سقف تهران روی بین‌شهری اعمال نمی‌شود")

console.log("\n۳) متادیتا")
for (const path of ["/", "/khodrobar", "/services/yadak-kesh/", "/routes/tehran-isfahan"]) {
  const m = pageMetadata({ title: "t", description: "d", path })
  const og = m.openGraph as { url?: string; images?: unknown[] }
  const canon = String(m.alternates?.canonical ?? "")
  check(Array.isArray(og.images) && og.images.length > 0, `${path}: og:image دارد`)
  check(!!og.url && og.url === canon, `${path}: og:url برابر کنونیکال`)
  check(canon.endsWith("/"), `${path}: کنونیکال با اسلش پایانی`)
  check(Array.isArray((m.twitter as { images?: unknown[] }).images), `${path}: twitter:image دارد`)
}
const pm = pageMetadata({ title: "t", description: "d", path: "/privacy/", noindex: true })
check((pm.robots as { index?: boolean }).index === false, "noindex اعمال می‌شود")

console.log("\n۴) تله ربات")
const human = validateLead({ phone: "09123456789", name: "علی" })
check(human.ok && !("spam" in human && human.spam), "کاربر واقعی spam نیست")
const bot = validateLead({ phone: "09123456789", company: "ACME" })
check(bot.ok && "spam" in bot && bot.spam === true, "پرشدن فیلد company ← spam")
check(!validateLead({ phone: "123" }).ok, "شماره نامعتبر رد می‌شود")

console.log("\n۵) نگهبان محتوا")
const ROOTS = ["app", "components", "content", "config", "lib"]
const files: string[] = []
const walk = (d: string) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(tsx?|mts)$/.test(f)) files.push(p)
  }
}
ROOTS.forEach(walk)
// خط‌های توضیحی (کامنت) و هشدارهای آموزشی مثل «فرض نکنید … بیمه کامل» مجازند
const corpus = files.map(
  (f) =>
    [
      f,
      readFileSync(f, "utf8")
        .split("\n")
        .filter((l) => !/^\s*(\/\/|\*)/.test(l) && !/فرض نکنید/.test(l))
        .join("\n"),
    ] as const,
)
const banned: Array<[RegExp, string]> = [
  [/بیمه کامل/, "«بیمه کامل»"],
  [/کمتر از ۲۵ دقیقه|کمتر از ۳۰ دقیقه/, "زمان رسیدن تضمینی"],
  [/aggregateRating/, "امتیاز ساختگی در JSON-LD"],
  [/NEXT_PUBLIC_(ORS|GRAPHHOPPER)/, "کلید سرویس در باندل مرورگر"],
  [/animate-ping/, "نشان «زنده» ساختگی"],
  [/تنها روش (مجاز|استاندارد)/, "ادعای «تنها روش مجاز»"],
]
for (const [re, label] of banned) {
  const hits = corpus.filter(([, s]) => re.test(s)).map(([f]) => f)
  check(hits.length === 0, `بدون ${label}${hits.length ? " ← " + hits.join(", ") : ""}`)
}

console.log(`\n${pass} pass / ${fail} fail`)
process.exit(fail ? 1 : 0)
