"use client"

/**
 * components/pricing/PriceTables.tsx — جدول‌های قیمت صفحهٔ تعرفه و خانه
 * هیچ عددی اینجا نوشته نشده؛ همه از usePricingConfig می‌آید (KV زنده، سپس defaults).
 * HTML ایستا با پیش‌فرض‌ها ساخته می‌شود و پس از بارگذاری، قیمت زندهٔ پنل جایگزین می‌شود.
 */

import Link from "next/link"
import type { ReactNode } from "react"
import { Section } from "@/components/shared/Section"
import { usePricingConfig } from "@/lib/use-pricing-config"
import { faNum, surchargePercent, toman } from "@/lib/format-toman"
import { cn } from "@/lib/utils"
import { INSPECTION_FLAT_FEE } from "@/pricing/inspection"
import type { ServiceDefinition } from "@/pricing/types"

/** مسیرهایی که صفحهٔ اختصاصی دارند؛ نام شهر باید با config.cities یکی باشد */
const ROUTES: { city: string; href: string }[] = [
  { city: "کرج", href: "/routes/tehran-karaj/" },
  { city: "قم", href: "/routes/tehran-qom/" },
  { city: "رشت", href: "/routes/tehran-rasht/" },
  { city: "اصفهان", href: "/routes/tehran-isfahan/" },
  { city: "تبریز", href: "/routes/tehran-tabriz/" },
  { city: "مشهد", href: "/routes/tehran-mashhad/" },
  { city: "شیراز", href: "/routes/tehran-shiraz/" },
]

type RouteRow = { city: string; href: string; min: number; max: number | null }
type Row = { label: ReactNode; price: ReactNode; note?: ReactNode }

function range(min: number, max: number): string {
  if (min >= 1_000_000 && max >= 1_000_000) {
    return `${faNum(min / 1_000_000)} تا ${faNum(max / 1_000_000)} میلیون تومان`
  }
  return `${toman(min)} تا ${toman(max)}`
}

function examples(text: string, limit = 6): string {
  const list = text
    .split(" / ")
    .map((s) => s.trim())
    .filter(Boolean)
  const head = list.slice(0, limit).join("، ")
  return list.length > limit ? `${head} و …` : head
}

function usePrices() {
  const config = usePricingConfig()
  const byId = (id: string): ServiceDefinition | undefined =>
    config.services.find((s) => s.id === id && s.visible)

  const yk = config.yadakKesh
  const yadak = byId("yadak")
  const yadakGroups = yk.enabled ? yk.groups.filter((grp) => grp.enabled) : []
  const entryFees = yadakGroups
    .filter((grp) => grp.pricingMode === "formula" && grp.entryFee > 0)
    .map((grp) => grp.entryFee)
  const yadakFrom = entryFees.length > 0 ? Math.min(...entryFees) : (yadak?.basePrice ?? 0)

  const routes: RouteRow[] = ROUTES.flatMap((r) => {
    const t = config.cities.find((c) => c.city === r.city && c.enabled)
    if (!t) return []
    const max = t.priceMax && t.priceMax > t.basePrice ? t.priceMax : null
    return [{ city: r.city, href: r.href, min: t.basePrice, max }]
  })

  const roadside = [byId("emdad"), byId("battery"), byId("repair")].filter(
    (s): s is ServiceDefinition => Boolean(s),
  )

  return {
    general: config.general,
    kafi: byId("kafi"),
    expert: byId("expert-flatbed"),
    intercity: byId("intercity"),
    yadak,
    emdad: byId("emdad"),
    roadside,
    winch: byId("winch"),
    yadakGroups,
    yadakConditions: yk.specialConditions.filter((c) => c.enabled),
    yadakFrom,
    inspectionFee: config.inspection.enabled ? INSPECTION_FLAT_FEE : 0,
    routes,
  }
}

function PriceTable({
  caption,
  head,
  rows,
}: {
  caption: string
  head: [string, string]
  rows: Row[]
}) {
  return (
    <div className="max-w-content overflow-x-auto rounded-2xl border border-primary-900/10 bg-white">
      <table className="w-full border-collapse text-start">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-primary-900/10 bg-surface">
            <th scope="col" className="px-4 py-3 text-start text-sm font-bold">
              {head[0]}
            </th>
            <th scope="col" className="px-4 py-3 text-start text-sm font-bold">
              {head[1]}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-primary-900/5 last:border-0">
              <th scope="row" className="px-4 py-3 text-start align-top font-bold">
                {row.label}
                {row.note && (
                  <span className="mt-1 block text-xs font-normal leading-6 text-primary-500">
                    {row.note}
                  </span>
                )}
              </th>
              <td className="px-4 py-3 align-top font-black text-primary-900">{row.price}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-4 max-w-content text-sm leading-7 text-primary-500">{children}</p>
}

/** چهار قیمت شروع — بالای صفحهٔ تعرفه و در کارت برآورد صفحهٔ خانه */
export function StartingPrices({
  tone = "light",
  className,
}: {
  tone?: "light" | "dark"
  className?: string
}) {
  const p = usePrices()
  const items: { label: string; value: string; href: string }[] = []
  if (p.kafi) {
    items.push({
      label: "کفی خودروبر داخل تهران",
      value: `از ${toman(p.kafi.basePrice)}`,
      href: "/pricing/#kafi-tehran",
    })
  }
  if (p.yadakFrom > 0) {
    items.push({
      label: "یدک‌کش",
      value: `از ${toman(p.yadakFrom)}`,
      href: "/pricing/#yadak-kesh",
    })
  }
  if (p.expert && p.inspectionFee > 0) {
    items.push({
      label: "کارشناسی همراه حمل",
      value: `${toman(p.inspectionFee)} ثابت`,
      href: "/pricing/#kafi-tehran",
    })
  }
  if (p.emdad) {
    items.push({
      label: "امداد در محل (ایاب و ذهاب)",
      value: toman(p.emdad.basePrice),
      href: "/pricing/#emdad",
    })
  }
  if (items.length === 0) return null

  const dark = tone === "dark"
  return (
    <dl className={cn("grid grid-cols-2 gap-2", className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className={cn(
            "rounded-xl p-3",
            dark ? "border border-white/10 bg-white/5" : "border border-primary-900/10 bg-white",
          )}
        >
          <dt className={cn("text-xs", dark ? "text-white/60" : "text-primary-500")}>
            <Link href={item.href} className="hover:underline">
              {item.label}
            </Link>
          </dt>
          <dd
            className={cn(
              "mt-1 text-base font-black",
              dark ? "text-accent-500" : "text-primary-900",
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** پنج بخش جدول قیمت صفحهٔ /pricing */
export function PriceTables() {
  const p = usePrices()
  const g = p.general

  /* ── کفی داخل تهران ── */
  const kafiRows: Row[] = []
  const kafiPerKm = p.kafi ? (p.kafi.perKm ?? g.cityPerKm) : 0
  const exampleKm = 15
  if (p.kafi) {
    kafiRows.push(
      {
        label: "ورودی (اعزام و بارگیری)",
        price: toman(p.kafi.basePrice),
        note: "حداقل مبلغ هر سفارش کفی",
      },
      { label: "هر کیلومتر مسیر", price: toman(kafiPerKm) },
    )
  }
  if (p.expert && p.inspectionFee > 0) {
    kafiRows.push({
      label: "کارشناسی خودرو همراه حمل",
      price: `${toman(p.inspectionFee)} ثابت`,
      note: "بازدید پیش از بارگیری و گزارش مکتوب؛ در هر مسافتی همین مبلغ",
    })
  }

  /* ── یدک‌کش ── */
  const yadakRows: Row[] = []
  for (const grp of p.yadakGroups) {
    yadakRows.push({
      label: grp.label,
      note: examples(grp.printedVehicleExamples),
      price:
        grp.pricingMode === "formula"
          ? `ورودی ${toman(grp.entryFee)} + هر کیلومتر ${toman(grp.perKm)}`
          : "توافقی (با کارشناس)",
    })
    for (const v of grp.variants) {
      yadakRows.push({
        label: v.label,
        note: grp.label,
        price: `ورودی ${toman(v.entryFee)} + هر کیلومتر ${toman(v.perKm)}`,
      })
    }
  }
  if (yadakRows.length === 0 && p.yadak) {
    yadakRows.push({
      label: p.yadak.title,
      price: `ورودی ${toman(p.yadak.basePrice)} + هر کیلومتر ${toman(p.yadak.perKm ?? g.cityPerKm)}`,
    })
  }

  /* ── امداد در محل ── */
  const roadsideRows: Row[] = p.roadside.map((s) => ({
    label: s.title,
    price: `${toman(s.basePrice)} ایاب و ذهاب`,
    note: "اجرت کار توافقی است و پیش از شروع کار اعلام می‌شود.",
  }))
  if (p.winch) {
    roadsideRows.push({
      label: p.winch.title,
      price: `از ${toman(p.winch.basePrice)}`,
      note: p.winch.description,
    })
  }

  /* ── شرایط و هزینه‌های جانبی ── */
  const extraRows: Row[] = []
  if (g.nightCoefficient > 1) {
    extraRows.push({
      label: `سرویس شبانه (ساعت ${faNum(g.nightFromHour)} تا ${faNum(g.nightToHour)})`,
      price: `${surchargePercent(g.nightCoefficient)} افزایش`,
    })
  }
  if (g.holidayCoefficient > 1) {
    extraRows.push({
      label: "روزهای تعطیل رسمی",
      price: `${surchargePercent(g.holidayCoefficient)} افزایش`,
    })
  }
  if (g.trafficCoefficient > 1) {
    extraRows.push({
      label: "ترافیک سنگین، جادهٔ سخت یا شرایط جوی",
      price: `${surchargePercent(g.trafficCoefficient)} افزایش`,
    })
  }
  if (g.waitingPerMinute > 0) {
    extraRows.push({
      label: "انتظار در محل",
      price: `${faNum(g.freeWaitingMinutes)} دقیقهٔ اول رایگان، سپس هر دقیقه ${toman(g.waitingPerMinute)}`,
    })
  }
  if (g.parkingFee > 0) {
    extraRows.push({
      label: "خروج از پارکینگ زیرزمینی یا شیب‌دار",
      price: toman(g.parkingFee),
    })
  }
  if (g.loadingFee > 0) {
    extraRows.push({
      label: "بارگیری تخصصی (وینچ، ریل، مهار ویژه)",
      price: toman(g.loadingFee),
    })
  }
  if (g.extraStopFee > 0) {
    extraRows.push({ label: "هر توقف اضافه در مسیر", price: toman(g.extraStopFee) })
  }
  if (g.vatEnabled && g.vatPercent > 0) {
    extraRows.push({ label: "مالیات بر ارزش افزوده", price: `${faNum(g.vatPercent)}٪` })
  }

  return (
    <>
      {kafiRows.length > 0 && (
        <Section
          id="kafi-tehran"
          className="scroll-mt-24"
          title="قیمت کفی خودروبر داخل تهران"
          lead="ورودی ثابت به‌علاوهٔ کیلومتر مسیر. خودرو کامل روی کفی است و هیچ چرخی روی زمین نیست."
        >
          <PriceTable
            caption="تعرفهٔ کفی خودروبر داخل تهران"
            head={["بخش هزینه", "مبلغ"]}
            rows={kafiRows}
          />
          {p.kafi && kafiPerKm > 0 && (
            <Note>
              مثال: مسیر {faNum(exampleKm)} کیلومتری داخل تهران ={" "}
              {faNum(p.kafi.basePrice + exampleKm * kafiPerKm)} تومان، پیش از شرایط جانبی پایین
              صفحه. مبلغ قطعی مسیر شما را پیش از اعزام اعلام می‌کنیم.
            </Note>
          )}
        </Section>
      )}

      {p.routes.length > 0 && (
        <Section
          id="bein-shahri"
          tone="soft"
          className="scroll-mt-24"
          title="قیمت حمل خودرو بین‌شهری از تهران"
          lead="مبلغ کل مسیر طبق جدول تعرفه؛ کیلومتر جداگانه حساب نمی‌شود."
        >
          <PriceTable
            caption="تعرفهٔ کفی خودروبر بین‌شهری از تهران"
            head={["مسیر", "مبلغ کل مسیر"]}
            rows={p.routes.map((r) => ({
              label: (
                <Link href={r.href} className="hover:text-accent-700 hover:underline">
                  تهران ← {r.city}
                </Link>
              ),
              price: r.max ? range(r.min, r.max) : toman(r.min),
            }))}
          />
          {g.cityEntryFee > 0 && (
            <Note>
              اگر خودرو از داخل شهر تهران جمع‌آوری شود، ورودیهٔ {toman(g.cityEntryFee)} به
              مبلغ جدول اضافه می‌شود.
            </Note>
          )}
          {p.intercity && (
            <Note>
              سایر شهرها: از جدول تعرفهٔ همان شهر، یا ورودی {toman(p.intercity.basePrice)} + هر
              کیلومتر {toman(p.intercity.perKm ?? g.intercityPerKm)}. مبلغ مسیر خودتان را در{" "}
              <Link href="/estimate/" className="font-bold text-accent-700 underline">
                برآورد آنلاین
              </Link>{" "}
              ببینید. بارنامهٔ رسمی و بیمهٔ حمل جدا از مبلغ جدول است و پیش از حرکت اعلام
              می‌شود.
            </Note>
          )}
        </Section>
      )}

      {yadakRows.length > 0 && (
        <Section
          id="yadak-kesh"
          className="scroll-mt-24"
          title="قیمت یدک‌کش (نیسان جرثقیل) در تهران"
          lead="طبق نرخ‌نامهٔ رسمی امداد خودرو تهران و البرز: ورودی + هر کیلومتر، بسته به گروه خودرو."
        >
          <PriceTable
            caption="تعرفهٔ یدک‌کش بر اساس گروه خودرو"
            head={["گروه خودرو", "نرخ"]}
            rows={yadakRows}
          />
          {p.yadakConditions.length > 0 && (
            <div className="mt-6 max-w-content">
              <h3 className="text-lg font-bold">شرایط ویژهٔ یدک‌کش</h3>
              <ul className="mt-3 grid gap-2 text-sm text-primary-500 sm:grid-cols-2">
                {p.yadakConditions.map((c) => (
                  <li key={c.id} className="rounded-xl border border-primary-900/10 px-4 py-3">
                    <span className="font-bold text-primary-900">{c.label}</span>
                    {": "}
                    {c.mode === "percent" ? `${faNum(c.percent)}٪ روی ورودی و کیلومتر` : "توافقی"}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Note>
            یدک‌کش برای مسیرهای کوتاه داخل شهر است. برای خودروی اتوماتیک، برقی، لوکس یا
            آسیب‌دیده،{" "}
            <Link href="/khodrobar/" className="font-bold text-accent-700 underline">
              کفی خودروبر
            </Link>{" "}
            امن‌تر است.
          </Note>
        </Section>
      )}

      {roadsideRows.length > 0 && (
        <Section
          id="emdad"
          tone="soft"
          className="scroll-mt-24"
          title="قیمت امداد خودرو در محل"
          lead="ایاب و ذهاب امدادگر ثابت است؛ اجرت کار پیش از شروع، با توافق شما تعیین می‌شود."
        >
          <PriceTable
            caption="تعرفهٔ امداد خودرو در محل"
            head={["خدمت", "مبلغ"]}
            rows={roadsideRows}
          />
        </Section>
      )}

      {extraRows.length > 0 && (
        <Section
          id="sharayet"
          className="scroll-mt-24"
          title="شرایط و هزینه‌های جانبی کفی"
          lead="فقط وقتی واقعاً پیش بیاید و همیشه پیش از اعزام گفته می‌شود."
        >
          <PriceTable
            caption="هزینه‌های جانبی و ضریب‌های کفی خودروبر"
            head={["شرط", "اثر روی قیمت"]}
            rows={extraRows}
          />
          <Note>
            خودروهای ویژه (ون، مینی‌بوس، کامیونت و ماشین‌آلات) قیمت توافقی دارند. هر مبلغی
            که اینجا نیامده و پیش از اعزام اعلام نشده، در مقصد اضافه نمی‌شود.
          </Note>
        </Section>
      )}
    </>
  )
}
