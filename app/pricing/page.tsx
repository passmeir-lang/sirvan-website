import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { CtaBand } from "@/components/shared/CtaBand"
import { JsonLd } from "@/components/seo/JsonLd"
import { webPageSchema } from "@/lib/schema"

export const metadata: Metadata = pageMetadata({
  title: "تعرفه خودروبر و یدک‌کش تهران | نحوه محاسبه هزینه | سیروان",
  description: "نحوه محاسبه هزینه امداد خودرو و حمل خودرو در خودروبر سیروان: قیمت قطعی قبل از اعزام، بدون هزینه پنهان و بدون تغییر در مقصد.",
  path: "/pricing/",
})

const factors = [
  {
    name: "مسافت",
    detail:
      "اصلی‌ترین عامل هزینه. مبلغ از دو بخش ورودی (اعزام و بارگیری) و کیلومتراژ تشکیل می‌شود.",
  },
  {
    name: "نوع خودرو",
    detail:
      "سواری، شاسی‌بلند، ونت یا خودروی لوکس کم‌ارتفاع — تجهیزات مورد نیاز متفاوت است.",
  },
  {
    name: "وضعیت خودرو",
    detail: "خودروی سالم با چرخ آزاد، یا تصادفی با چرخ قفل که نیاز به تجهیزات کمکی دارد.",
  },
  {
    name: "زمان درخواست",
    detail:
      "سرویس شبانه یا ایام تعطیل ممکن است تعرفه متفاوتی داشته باشد که همیشه از قبل اعلام می‌شود.",
  },
  {
    name: "نوع حمل",
    detail:
      "امداد سیار در محل، یدک‌کش شهری یا خودروبر کفی بین‌شهری — هر کدام تعرفه جداگانه دارد.",
  },
]

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={webPageSchema({
          name: "تعرفه و نحوه‌ی محاسبه‌ی هزینه‌ی حمل خودرو",
          description:
            "عوامل موثر بر هزینه‌ی حمل و امداد خودرو: مسافت، نوع خودرو، وضعیت خودرو، زمان درخواست، بیمه حمل و بارنامه.",
          path: "/pricing/",
        })}
      />
      <Breadcrumbs items={[{ name: "تعرفه‌ها", href: "/pricing/" }]} />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">تعرفه‌ها و نحوه محاسبه هزینه</h1>
        <p className="mt-4 max-w-content text-primary-500">
          قیمت حمل خودرو به مسافت، نوع خودرو و شرایط آن بستگی دارد؛ به همین دلیل اعلام یک
          عدد ثابت بدون دانستن جزئیات، صادقانه نیست. تعهد ما شفافیت است: مبلغ دقیق قبل از
          اعزام پشت تلفن اعلام می‌شود و در پایان کار تغییر نمی‌کند.
        </p>
      </div>
      <Section title="چه عواملی روی هزینه اثر می‌گذارد؟">
        <div className="max-w-content overflow-x-auto">
          <table className="w-full border-collapse text-start">
            <thead>
              <tr className="border-b-2 border-primary-900/10">
                <th className="py-3 pl-4 text-sm font-bold">عامل</th>
                <th className="py-3 text-sm font-bold">توضیح</th>
              </tr>
            </thead>
            <tbody>
              {factors.map((f) => (
                <tr key={f.name} className="border-b border-primary-900/5">
                  <td className="py-3 pl-4 align-top font-bold">{f.name}</td>
                  <td className="py-3 text-primary-500">{f.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="تعهدهای ما درباره قیمت" tone="soft">
        <ul className="grid max-w-content list-inside list-disc gap-2 text-primary-500">
          <li>اعلام مبلغ قطعی قبل از اعزام — نه «حدودی» و نه «بعد از بارگیری»</li>
          <li>بدون هزینه پنهان؛ مبلغ توافق‌شده در مقصد تغییر نمی‌کند</li>
          <li>صدور بارنامه رسمی برای حمل بین‌شهری</li>
          <li>اگر خدمتی لازم نباشد، صادقانه می‌گوییم — حتی اگر به ضرر ما باشد</li>
        </ul>
      </Section>
      <Section title="برآورد آنلاین قیمت حمل">
        <div className="max-w-content rounded-2xl bg-primary-950 p-8 text-white">
          <p className="leading-8 text-white/80">
            قبل از تماس، بازه قیمت مسیر خود را آنلاین ببینید: مبدأ، مقصد، نوع و وضعیت
            خودرو را انتخاب کنید تا بازه هزینه، زمان تقریبی حمل و خدمت پیشنهادی مناسب
            خودرویتان نمایش داده شود. قیمت نهایی را کارشناس قبل از اعزام تایید می‌کند.
          </p>
          <Link
            href="/estimate/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent-500 px-6 py-3 font-bold text-primary-950 transition-colors hover:bg-accent-600"
          >
            برآورد آنلاین قیمت حمل خودرو
          </Link>
        </div>
      </Section>
      <CtaBand title="برای استعلام قیمت دقیق، همین حالا تماس بگیرید" />
    </>
  )
}
