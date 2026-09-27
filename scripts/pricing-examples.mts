/*
 * تولید مثال‌های واقعی برای مستند docs/09-yadak-kesh-pricing.md
 * ---------------------------------------------------------------
 * هیچ عددی در مستند دستی نوشته نمی‌شود؛ همه از همین
 * اسکریپت و از دل موتور قیمت می‌آید، تا مستند هرگز با کد
 * اختلاف پیدا نکند.
 *
 * اجرا: npx tsx scripts/pricing-examples.mts
 */

import { createDefaultConfig } from "../pricing/defaults"
import { estimate } from "../pricing/engine"
import { formatMoney } from "../pricing/format"
import type { EstimateRequest } from "../pricing/types"

const config = createDefaultConfig()
const cur = config.general.currency
const money = (n: number) => formatMoney(Math.round(n), cur)

const base: EstimateRequest = {
  serviceId: config.yadakKesh.serviceId,
  distanceKm: 0,
  intercity: false,
  vehicle: "sedan",
  condition: "running",
  timing: "immediate",
  night: false,
  holiday: false,
  heavyTraffic: false,
  badWeather: false,
  mountainRoad: false,
  parking: false,
  waitingMinutes: 0,
  extraStops: 0,
  selectedAddOns: [],
}

const scenarios: Array<{ title: string; why: string; req: Partial<EstimateRequest> }> = [
  {
    title: "۱) مسیر کوتاه شهری — ۸ کیلومتر، سواری سالم، روز",
    why: "نشان می‌دهد کف هزینه حمل چگونه از مقرون‌به‌صرفه شدن سفرهای کوتاه جلوگیری می‌کند.",
    req: { distanceKm: 8 },
  },
  {
    title: "۲) سفارش مرجع — ۲۵ کیلومتر، شاسی‌بلند، روز",
    why: "همان مثالی که مالک خواسته بود: باید عددی ساده، قابل توضیح و متعارف باشد.",
    req: { distanceKm: 25, vehicle: "suv" },
  },
  {
    title: "۳) خودروی خاموش در شب — ۴۰ کیلومتر، سواری",
    why: "اضافه‌بهای شبانه تعرفه (۲۰٪) فقط روی پایه و مسیر می‌نشیند، نه روی کل فاکتور.",
    req: { distanceKm: 40, condition: "not-running", night: true },
  },
  {
    title: "۴) خودروی لوکس — ۲۵ کیلومتر، روز",
    why: "ثابت می‌کند لوکس بودن دیگر کل فاکتور را ضرب نمی‌کند و سقف مشخصی دارد.",
    req: { distanceKm: 25, vehicle: "lux" },
  },
  {
    title: "۵) یدک‌کش + کارشناسی خودرو — ۲۵ کیلومتر، سواری",
    why: "کارشناسی یک ردیف مستقل است: نه ضریب می‌خورد، نه دو بار حساب می‌شود.",
    req: { distanceKm: 25, selectedAddOns: ["expert-inspection"] },
  },
  {
    title: "۶) رزرو زمان‌بندی‌شده در باران و ترافیک — ۶۰ کیلومتر، شاسی‌بلند",
    why: "درصدها با هم جمع می‌شوند (نه در هم ضرب) و تخفیف زمان‌بندی هم سقف دارد.",
    req: {
      distanceKm: 60,
      vehicle: "suv",
      timing: "scheduled",
      badWeather: true,
      heavyTraffic: true,
    },
  },
  {
    title: "۷) بدترین حالت ممکن — ۱۰۰ کیلومتر، لوکس بدون چرخ، همه شرایط بد",
    why: "مرز بالایی سیستم: همه سقف‌های ایمنی هم‌زمان فعال می‌شوند.",
    req: {
      distanceKm: 100,
      vehicle: "lux",
      condition: "no-wheels",
      night: true,
      heavyTraffic: true,
      badWeather: true,
      mountainRoad: true,
      parking: true,
      waitingMinutes: 45,
      extraStops: 2,
      selectedAddOns: ["expert-inspection"],
    },
  },
]

const out: string[] = []

for (const scenario of scenarios) {
  const result = estimate(config, { ...base, ...scenario.req })
  if (!result) {
    out.push(`### ${scenario.title}\n\n> محاسبه نشد.\n`)
    continue
  }

  out.push(`### ${scenario.title}`)
  out.push("")
  out.push(`**چرا این مثال؟** ${scenario.why}`)
  out.push("")
  out.push("| ردیف فاکتور | مبلغ |")
  out.push("| --- | --- |")
  for (const layer of result.layers) {
    out.push(`| ${layer.label} | ${money(layer.amount)} |`)
  }
  out.push(`| **قیمت مورد انتظار** | **${money(result.expectedPrice)}** |`)
  out.push("")
  out.push(
    `- بازه اعلامی: ${money(result.minEstimatedPrice)} تا ${money(result.maxEstimatedPrice)} ` +
      `(±${result.rangeBasis.effectivePercent}٪ — فقط روی بخش متغیر ${money(result.rangeBasis.variableAmount)})`,
  )
  out.push(
    `- سهم حمل: ${money(result.transportTotal)} · سهم افزودنی‌ها: ${money(result.addOnTotal)}`,
  )
  out.push(`- فرمول نمایش‌داده‌شده: ${result.formula}`)
  out.push(`- همان فرمول با اعداد: ${result.formulaWithNumbers}`)

  const vehicleLayer = result.layers.find((l) => l.id === "yadak-vehicle")
  out.push(
    `- کنترل ایمنی: اضافه‌بهای نوع خودرو ${money(vehicleLayer?.amount ?? 0)} ` +
      `(سقف ${money(config.yadakKesh.maxVehicleSurcharge)}) · ضریب کل فاکتور ${result.totalCoefficient}`,
  )
  const addOnRows = result.layers.filter((l) => l.id.startsWith("yadak-addon-"))
  out.push(
    `- افزودنی‌های اعمال‌شده: ${addOnRows.length} ردیف ` +
      `(${result.appliedAddOns.map((a) => `${a.title} ${money(a.amount)}`).join(" ، ") || "هیچ"})`,
  )
  out.push("")
}

console.log(out.join("\n"))
