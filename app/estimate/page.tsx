import type { Metadata } from "next"
import Link from "next/link"
import { site } from "@/config/site"
import Estimator from "@/components/estimator/Estimator"

export const metadata: Metadata = {
  title: {
    absolute: "برآورد آنلاین قیمت حمل خودرو با کفی خودروبر | خودروبر سیروان",
  },
  description:
    "مبدأ، مقصد و نوع خودرو را انتخاب کنید و در چند ثانیه مسافت، زمان حمل و بازه قیمت حمل خودرو با کفی خودروبر را ببینید — تهران و مسیرهای بین‌شهری سراسر کشور. قیمت نهایی توسط اپراتور تأیید می‌شود.",
  alternates: { canonical: `${site.url}/estimate/` },
}

export default function EstimatePage() {
  return (
    <main className="bg-primary-950">
      <section className="mx-auto max-w-page px-4 pb-16 pt-10 sm:pt-14">
        <div className="mx-auto mb-8 max-w-content text-center">
          <p className="mb-3 inline-block rounded-full border border-accent-500/40 bg-accent-500/10 px-4 py-1 text-xs font-bold text-accent-100">
            برآورد آنلاین — بدون ثبت‌نام، بدون پیش‌پرداخت
          </p>
          <h1 className="text-2xl font-black text-white sm:text-4xl">
            برآورد قیمت حمل خودرو با کفی خودروبر
          </h1>
          <p className="mt-3 text-sm leading-7 text-white/60 sm:text-base sm:leading-8">
            مسیر و مشخصات خودرو را انتخاب کنید تا مسافت، زمان حمل، زمان رسیدن کفی و بازه
            قیمت را همان لحظه ببینید — به همراه توضیح اینکه چرا چه سرویسی برای خودروی شما
            مناسب است.
          </p>
        </div>

        <Estimator />

        <div className="mx-auto mt-10 grid max-w-page gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="text-sm font-black text-white">برآورد چطور محاسبه می‌شود؟</h2>
            <p className="mt-2 text-xs leading-6 text-white/60">
              مسافت جاده‌ای مسیر، نوع خودرو، وضعیت آن (روشن‌نشو، تصادفی، کف‌پایین) و زمان
              اعزام در محاسبه لحاظ می‌شود. برآورد بر اساس تعرفه‌های جاری ماست و قیمت قطعی
              پیش از اعزام توسط اپراتور اعلام می‌شود.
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
              پاسخ پرتکرارترین سوالات درباره بیمه، مدارک و نحوه بارگیری در{" "}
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
    </main>
  )
}
