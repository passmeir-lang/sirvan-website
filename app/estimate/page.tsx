import type { Metadata } from "next"
import Link from "next/link"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { JsonLd } from "@/components/seo/JsonLd"
import { webPageSchema } from "@/lib/schema"
import Estimator from "@/components/estimator/Estimator"
import { LeadForm } from "@/components/shared/LeadForm"

export const metadata: Metadata = {
  title: {
    absolute: "برآورد آنلاین قیمت کفی خودروبر، یدک‌کش و امداد خودرو | خودروبر سیروان",
  },
  description:
    "سرویس مورد نیاز را انتخاب کنید — کفی خودروبر، یدک‌کش، امداد سیار، باتری‌به‌دست، رهاسازی با وینچ، حمل موتورسیکلت یا حمل بین‌شهری — و با انتخاب مسیر روی نقشه، مسافت واقعی، زمان و ریز قیمت را همان لحظه ببینید. قیمت نهایی توسط کارشناس تأیید می‌شود.",
  alternates: { canonical: "/estimate/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "/estimate/",
  },
}

export default function EstimatePage() {
  return (
    <>
      {/* مسیر راهبری روی پس‌زمینه‌ی روشن layout رندر می‌شود (خوانا) و BreadcrumbList را هم تولید می‌کند */}
      <Breadcrumbs items={[{ name: "برآورد آنلاین قیمت", href: "/estimate/" }]} />
      <JsonLd
        data={webPageSchema({
          name: "برآورد آنلاین قیمت حمل خودرو با کفی خودروبر",
          description:
            "محاسبه‌ی لحظه‌ای بازه‌ی قیمت حمل خودرو بر اساس مسافت واقعی مسیر، نوع و وضعیت خودرو و زمان اعزام.",
          path: "/estimate/",
        })}
      />
      <div className="bg-primary-950">
        <section className="mx-auto max-w-page px-4 pb-16 pt-10 sm:pt-14">
          <div className="mx-auto mb-8 max-w-content text-center">
            <p className="mb-3 inline-block rounded-full border border-accent-500/40 bg-accent-500/10 px-4 py-1 text-xs font-bold text-accent-100">
              برآورد آنلاین — بدون ثبت‌نام، بدون پیش‌پرداخت
            </p>
            <h1 className="text-2xl font-black text-white sm:text-4xl">
              برآورد آنلاین قیمت همه خدمات حمل و امداد خودرو
            </h1>
            <p className="mt-3 text-sm leading-7 text-white/60 sm:text-base sm:leading-8">
              سرویس مورد نیاز را انتخاب کنید؛ فقط سوالات مربوط به همان سرویس پرسیده
              می‌شود. مبدأ و مقصد را با جست‌وجوی محله، موقعیت GPS یا پین روی نقشه انتخاب
              کنید تا مسافت واقعی مسیر، زمان حمل، زمان رسیدن امدادگر و ریز کامل قیمت را
              همان لحظه ببینید. اگر مطمئن نیستید کدام سرویس مناسب است، راهنمای هوشمند با
              چند سوال کوتاه امن‌ترین روش را با دلیل فنی پیشنهاد می‌دهد.
            </p>
          </div>

          <div className="mx-auto max-w-4xl">
            <Estimator />
          </div>

          {/*
          نرخ خروج بالای برآوردگر: کاربر عدد را می‌بیند و می‌رود.
          فرم درخواست تماس درست زیر عدد، همان لحظه‌ی اوج تمایل را می‌گیرد.
        */}
          <div className="mx-auto mt-8 max-w-4xl">
            <LeadForm
              tone="dark"
              title="عدد را دیدید؟ شماره را بگذارید تا قیمت قطعی را تأیید کنیم"
              lead="برآورد بالا بر اساس تعرفه‌ی جاری است. اگر شماره را بگذارید، کارشناس ما مسیر و شرایط خودرو را می‌بیند و قیمت قطعی را پیش از اعزام اعلام می‌کند."
            />
          </div>

          <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-sm font-black text-white">
                برآورد چطور محاسبه می‌شود؟
              </h2>
              <p className="mt-2 text-xs leading-6 text-white/60">
                مسافت واقعی مسیر رانندگی (و در صورت قطع اینترنت، برآورد جاده‌ای آفلاین)،
                نوع و وضعیت خودرو و زمان اعزام در محاسبه لحاظ می‌شود و ریز کامل صورت‌حساب
                را شفاف می‌بینید. برآورد بر اساس تعرفه‌های جاری ماست و قیمت قطعی پیش از
                اعزام توسط کارشناس اعلام می‌شود.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-sm font-black text-white">
                چرا کفی خودروبر پیشنهاد می‌شود؟
              </h2>
              <p className="mt-2 text-xs leading-6 text-white/60">
                حمل روی کفی تنها روشی است که خودرو را کاملاً از سطح جاده جدا می‌کند؛ بدون
                فرسایش، بدون افزایش کارکرد و بدون ریسک بدنه. درباره جزئیات در{" "}
                <Link
                  href="/khodrobar/"
                  className="font-bold text-accent-100 underline underline-offset-4"
                >
                  صفحه کفی خودروبر
                </Link>{" "}
                بخوانید.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-sm font-black text-white">سوال دیگری دارید؟</h2>
              <p className="mt-2 text-xs leading-6 text-white/60">
                اگر بین چند سرویس مردد هستید،{" "}
                <Link
                  href="/compare/"
                  className="font-bold text-accent-100 underline underline-offset-4"
                >
                  مقایسه هوشمند خدمات
                </Link>{" "}
                را امتحان کنید. پاسخ پرتکرارترین سوالات درباره بیمه، مدارک و نحوه بارگیری
                در{" "}
                <Link
                  href="/faq/"
                  className="font-bold text-accent-100 underline underline-offset-4"
                >
                  صفحه سوالات متداول
                </Link>{" "}
                آمده است؛ تعرفه‌های پایه را هم در{" "}
                <Link
                  href="/pricing/"
                  className="font-bold text-accent-100 underline underline-offset-4"
                >
                  صفحه تعرفه‌ها
                </Link>{" "}
                ببینید.
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
