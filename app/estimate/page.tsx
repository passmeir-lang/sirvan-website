import type { Metadata } from "next"
import Link from "next/link"
import { KafiPriceChip } from "@/components/pricing/KafiPriceChip"
import { computePrices } from "@/components/pricing/price-model"
import { getBuildPricing } from "@/lib/build-pricing"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { JsonLd } from "@/components/seo/JsonLd"
import { webPageSchema } from "@/lib/schema"
import { pageMetadata } from "@/lib/seo"
import Estimator from "@/components/estimator/Estimator"

export const metadata: Metadata = pageMetadata({
  title: "برآورد آنلاین قیمت کفی خودروبر و یدک‌کش | خودروبر سیروان",
  description:
    "مبدأ و مقصد را روی نقشه انتخاب کنید تا مسافت واقعی، زمان و ریز برآورد قیمت کفی خودروبر، یدک‌کش یا امداد خودرو را ببینید؛ قیمت نهایی پیش از اعزام تأیید می‌شود.",
  path: "/estimate/",
})

export default function EstimatePage() {
  const prices = computePrices(getBuildPricing().config)
  return (
    <>
      <JsonLd
        data={webPageSchema({
          name: "برآورد آنلاین قیمت حمل خودرو با کفی خودروبر",
          description:
            "محاسبه‌ی لحظه‌ای بازه‌ی قیمت حمل خودرو بر اساس مسافت واقعی مسیر، نوع و وضعیت خودرو و زمان اعزام.",
          path: "/estimate/",
        })}
      />

      {/* Band 1 — هدر فشرده زغالی مات */}
      <div className="bg-[#0A0A0C] text-white border-b border-white/10">
        <Breadcrumbs tone="dark" items={[{ name: "برآورد آنلاین قیمت", href: "/estimate/" }]} className="pt-4" />
        <div className="mx-auto max-w-page px-4 pb-6 pt-3 md:px-8 md:pb-8 md:pt-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 text-xs font-bold text-white/90">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#22C55E]" aria-hidden="true" />
            تعرفه روز — بدون ثبت‌نام و پیش‌پرداخت
          </p>
          <h1 className="mt-3 font-display text-2xl font-black leading-tight text-white sm:text-3xl lg:text-4xl">
            برآورد آنلاین هزینه حمل و امداد خودرو
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-white/70 sm:text-sm">
            مبدأ و مقصد را با یک لمس انتخاب کنید تا مسافت واقعی و ریز هزینه را همان لحظه ببینید.
          </p>
          <KafiPriceChip initial={prices} tone="dark" showEta showLink={false} className="mt-3.5" />
        </div>
      </div>

      {/* Band 2 — فضای کار روشن */}
      <div className="bg-surface py-5 text-primary-900 sm:py-8">
        <section aria-label="محاسبه‌گر آنلاین هزینه" className="mx-auto max-w-page px-4 md:px-8">
          <Estimator />
        </section>
      </div>

      {/* Band 3 — اعتماد و لینک‌های راهنما */}
      <div className="border-t border-primary-900/10 bg-white py-10 text-primary-900 sm:py-14">
        <section aria-label="راهنمای محاسبه و خدمات" className="mx-auto max-w-page px-4 md:px-8">
          <div className="grid items-stretch gap-4 sm:grid-cols-[repeat(3,minmax(0,1fr))]">
            <div className="min-w-0 rounded-2xl border border-primary-900/10 bg-surface p-5">
              <h2 className="text-sm font-black text-primary-900">برآورد چطور محاسبه می‌شود؟</h2>
              <p className="mt-2 text-xs leading-6 text-primary-700">
                مسافت واقعی مسیر رانندگی (و در صورت قطع اینترنت، برآورد جاده‌ای آفلاین)، نوع و
                وضعیت خودرو و زمان اعزام در محاسبه لحاظ می‌شود. ریز کامل هزینه را شفاف و قلم‌به‌قلم
                می‌بینید و قیمت نهایی پیش از اعزام توسط کارشناس تأیید می‌شود.
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-primary-900/10 bg-surface p-5">
              <h2 className="text-sm font-black text-primary-900">چرا کفی خودروبر پیشنهاد اول است؟</h2>
              <p className="mt-2 text-xs leading-6 text-primary-700">
                روی کفی، هر چهار چرخ خودرو از سطح جاده جدا می‌ماند؛ بدون افزایش کارکرد
                کیلومترشمار و بدون ریسک برای بدنه. جزئیات را در{" "}
                <Link href="/khodrobar/" className="font-bold text-accent-700 underline underline-offset-4">
                  صفحه کفی خودروبر
                </Link>{" "}
                بخوانید یا برای خودروهای حساس،{" "}
                <Link
                  href="/services/expert-flatbed/"
                  className="font-bold text-accent-700 underline underline-offset-4"
                >
                  کفی همراه با کارشناس
                </Link>{" "}
                را ببینید.
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-primary-900/10 bg-surface p-5">
              <h2 className="text-sm font-black text-primary-900">مقایسه خدمات و جدول تعرفه‌ها</h2>
              <p className="mt-2 text-xs leading-6 text-primary-700">
                اگر بین چند سرویس مردد هستید،{" "}
                <Link href="/compare/" className="font-bold text-accent-700 underline underline-offset-4">
                  مقایسه هوشمند خدمات
                </Link>{" "}
                را امتحان کنید. نرخ پایه همه سرویس‌ها در{" "}
                <Link href="/pricing/" className="font-bold text-accent-700 underline underline-offset-4">
                  جدول کامل تعرفه‌ها
                </Link>{" "}
                آمده و محدوده خدمات را در{" "}
                <Link href="/coverage/" className="font-bold text-accent-700 underline underline-offset-4">
                  مناطق تحت پوشش
                </Link>{" "}
                ببینید. پاسخ پرسش‌های پرتکرار در{" "}
                <Link href="/faq/" className="font-bold text-accent-700 underline underline-offset-4">
                  سوالات متداول
                </Link>{" "}
                و جزئیات قیمت‌گذاری در{" "}
                <Link
                  href="/blog/hazine-kafi-khodrobar/"
                  className="font-bold text-accent-700 underline underline-offset-4"
                >
                  راهنمای هزینه کفی خودروبر
                </Link>{" "}
                آمده است.
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
