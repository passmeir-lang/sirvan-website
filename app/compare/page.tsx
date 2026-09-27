import type { Metadata } from "next"
import Link from "next/link"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { JsonLd } from "@/components/seo/JsonLd"
import { webPageSchema } from "@/lib/schema"
import ComparisonEngine from "@/components/compare/ComparisonEngine"

export const metadata: Metadata = {
  title: {
    absolute:
      "مقایسه هوشمند خدمات حمل و امداد خودرو — کدام سرویس امن‌تر است؟ | خودروبر سیروان",
  },
  description:
    "به چند سوال کوتاه درباره خودرو و شرایط آن پاسخ دهید تا همه سرویس‌ها — کفی خودروبر، یدک‌کش، امداد سیار، باتری‌به‌دست، تعمیر در محل و رهاسازی با وینچ — بر اساس ایمنی، ریسک آسیب، هزینه و زمان رسیدن برای شرایط شما مقایسه شوند؛ با دلیل فنی، نه شعار تبلیغاتی.",
  alternates: { canonical: "/compare/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "/compare/",
  },
}

export default function ComparePage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "مقایسه خدمات", href: "/compare/" }]} />
      <JsonLd
        data={webPageSchema({
          name: "مقایسه خدمات حمل و امداد خودرو",
          description:
            "مقایسه‌ی کفی خودروبر، یدک‌کش، امداد سیار، باتری‌به‌دست و وینچ بر اساس ایمنی، ریسک آسیب، هزینه و زمان رسیدن.",
          path: "/compare/",
        })}
      />
      <div className="bg-primary-950">
        <section className="mx-auto max-w-page px-4 pb-16 pt-10 sm:pt-14">
          <div className="mx-auto mb-8 max-w-content text-center">
            <p className="mb-3 inline-block rounded-full border border-accent-500/40 bg-accent-500/10 px-4 py-1 text-xs font-bold text-accent-100">
              مقایسه هوشمند — بر اساس شرایط واقعی خودروی شما
            </p>
            <h1 className="text-2xl font-black text-white sm:text-4xl">
              کدام سرویس برای خودروی شما امن‌تر است؟
            </h1>
            <p className="mt-3 text-sm leading-7 text-white/60 sm:text-base sm:leading-8">
              انتخاب بین کفی خودروبر، یدک‌کش، امداد سیار یا وینچ همیشه ساده نیست و انتخاب
              اشتباه می‌تواند به گیربکس، جلوبندی یا بدنه آسیب بزند. به چند سوال کوتاه پاسخ
              دهید تا همه سرویس‌ها برای شرایط دقیق خودروی شما امتیازدهی و مقایسه شوند —
              همراه با دلیل فنی هر توصیه، سطح ایمنی، ریسک آسیب و بازه هزینه.
            </p>
          </div>

          <div className="mx-auto max-w-content">
            <ComparisonEngine />
          </div>

          <div className="mx-auto mt-10 grid max-w-page gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-sm font-black text-white">معیار مقایسه چیست؟</h2>
              <p className="mt-2 text-xs leading-6 text-white/60">
                امتیاز هر سرویس از قواعد فنی محاسبه می‌شود: نوع گیربکس، برقی بودن، ارتفاع
                شاسی، وضعیت چرخ‌ها، تصادفی بودن و مسافت جابه‌جایی. هدف، هدایت به امن‌ترین
                سرویس برای خودروی شماست، نه گران‌ترین.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-sm font-black text-white">برآورد دقیق قیمت</h2>
              <p className="mt-2 text-xs leading-6 text-white/60">
                بعد از مشخص شدن سرویس مناسب، در{" "}
                <Link
                  href="/estimate/"
                  className="font-bold text-accent-100 underline underline-offset-4"
                >
                  برآورد آنلاین قیمت
                </Link>{" "}
                مبدأ و مقصد را روی نقشه واقعی انتخاب کنید تا قیمت بر اساس مسافت واقعی مسیر
                رانندگی و ریز کامل صورت‌حساب محاسبه شود.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="text-sm font-black text-white">
                چرا کفی اغلب پیشنهاد می‌شود؟
              </h2>
              <p className="mt-2 text-xs leading-6 text-white/60">
                حمل روی کفی تنها روشی است که خودرو را کاملاً از سطح جاده جدا می‌کند و برای
                گیربکس اتومات، خودروهای برقی و کف‌پایین عملاً تنها گزینه بدون ریسک است.
                جزئیات را در{" "}
                <Link
                  href="/khodrobar/"
                  className="font-bold text-accent-100 underline underline-offset-4"
                >
                  صفحه کفی خودروبر
                </Link>{" "}
                بخوانید.
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
