import type { Metadata } from "next"
import Link from "next/link"
import { pageMetadata } from "@/lib/seo"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { CtaBand } from "@/components/shared/CtaBand"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { PriceTables, StartingPrices } from "@/components/pricing/PriceTables"
import { JsonLd } from "@/components/seo/JsonLd"
import { webPageSchema } from "@/lib/schema"
import { site, waLink } from "@/config/site"
import { toman } from "@/lib/format-toman"
import { computePrices } from "@/components/pricing/price-model"
import { getBuildPricing } from "@/lib/build-pricing"
import { INSPECTION_FLAT_FEE } from "@/pricing/inspection"

/*
 * Metadata and static HTML use build-time prices: the live /api/pricing snapshot taken by
 * scripts/fetch-live-pricing.mjs before next build, or pricing/defaults.ts if it was unavailable.
 */
const buildConfig = getBuildPricing().config
const prices = computePrices(buildConfig)
const kafiFrom = buildConfig.services.find((s) => s.id === "kafi")?.basePrice ?? 0
const yadakEntryFees = buildConfig.yadakKesh.groups
  .filter((g) => g.enabled && g.pricingMode === "formula" && g.entryFee > 0)
  .map((g) => g.entryFee)
const yadakFrom = yadakEntryFees.length > 0 ? Math.min(...yadakEntryFees) : 0

const description =
  `کفی خودروبر از ${toman(kafiFrom)}، یدک‌کش از ${toman(yadakFrom)} و کارشناسی همراه حمل ` +
  `${toman(INSPECTION_FLAT_FEE)} ثابت. جدول کامل تعرفهٔ تهران و بین‌شهری؛ قیمت قطعی پیش از اعزام.`

export const metadata: Metadata = pageMetadata({
  title: "قیمت کفی خودروبر و یدک‌کش تهران ۱۴۰۵ | سیروان",
  description,
  path: "/pricing/",
})

const jumpLinks = [
  { href: "#kafi-tehran", label: "کفی داخل تهران" },
  { href: "#bein-shahri", label: "بین‌شهری" },
  { href: "#yadak-kesh", label: "یدک‌کش" },
  { href: "#emdad", label: "امداد در محل" },
  { href: "#sharayet", label: "هزینه‌های جانبی" },
]

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={webPageSchema({
          name: "قیمت کفی خودروبر و یدک‌کش در تهران",
          description,
          path: "/pricing/",
        })}
      />
      <Breadcrumbs items={[{ name: "تعرفه‌ها", href: "/pricing/" }]} />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">قیمت کفی خودروبر و یدک‌کش در تهران</h1>
        <p className="mt-4 max-w-content text-primary-500">
          همهٔ نرخ‌ها اینجاست: ورودی و کیلومتر کفی داخل تهران، مبلغ کل مسیرهای بین‌شهری، نرخ
          گروه‌های یدک‌کش و هزینه‌های جانبی. مبلغ قطعی مسیر شما را پیش از اعزام پشت تلفن اعلام
          می‌کنیم و در مقصد تغییر نمی‌کند.
        </p>
        <StartingPrices initial={prices} className="mt-6 max-w-content md:grid-cols-4" />
        <p className="mt-4 text-sm leading-7 text-primary-500">
          شبانه‌روزی، ۷ روز هفته · رسیدن در تهران معمولاً {site.avgResponseTehran} ·{" "}
          <Link href="/estimate/" className="font-bold text-accent-700 underline">
            برآورد آنلاین مسیر
          </Link>
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <CallButton size="lg" showNumber label="استعلام قیمت" />
          <WhatsAppButton
            size="lg"
            label="قیمت در واتساپ"
            href={waLink(site.whatsappPricingPrefill)}
          />
        </div>
        <nav aria-label="بخش‌های صفحهٔ تعرفه" className="mt-8 flex flex-wrap gap-2">
          {jumpLinks.map((j) => (
            <a
              key={j.href}
              href={j.href}
              className="inline-flex min-h-11 items-center rounded-full border border-primary-900/10 px-4 text-sm font-bold transition-colors hover:border-accent-500 hover:text-accent-700"
            >
              {j.label}
            </a>
          ))}
        </nav>
      </div>

      <PriceTables initial={prices} />

      <Section title="تعهدهای ما دربارهٔ قیمت" tone="soft">
        <ul className="grid max-w-content list-inside list-disc gap-2 text-primary-500">
          <li>اعلام مبلغ قطعی قبل از اعزام — نه «حدودی» و نه «بعد از بارگیری»</li>
          <li>بدون هزینهٔ پنهان؛ مبلغ توافق‌شده در مقصد تغییر نمی‌کند</li>
          <li>صدور بارنامهٔ رسمی برای حمل بین‌شهری</li>
          <li>اگر خدمتی لازم نباشد، صادقانه می‌گوییم — حتی اگر به ضرر ما باشد</li>
        </ul>
        <Link
          href="/reviews/"
          className="mt-6 inline-flex font-bold text-accent-700 underline"
        >
          نظر مشتریان را بخوانید
        </Link>
      </Section>

      <Section title="برآورد آنلاین قیمت حمل">
        <div className="max-w-content rounded-2xl bg-primary-950 p-8 text-white">
          <p className="leading-8 text-white/80">
            مبدأ، مقصد، نوع و وضعیت خودرو را انتخاب کنید تا بازهٔ هزینه، زمان تقریبی حمل و خدمت
            مناسب خودرویتان را ببینید. همان نرخ‌های جدول بالا در برآوردگر استفاده می‌شود؛ قیمت
            نهایی را کارشناس پیش از اعزام تأیید می‌کند.
          </p>
          <Link
            href="/estimate/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent-500 px-6 py-3 font-bold text-primary-950 transition-colors hover:bg-accent-600"
          >
            برآورد آنلاین قیمت حمل خودرو
          </Link>
        </div>
      </Section>
      <CtaBand
        title="قیمت مسیر خودتان را همین حالا بپرسید"
        subtitle="مبدأ، مقصد و نوع خودرو را بگویید؛ مبلغ قطعی را قبل از اعزام اعلام می‌کنیم."
      />
    </>
  )
}
