import Link from "next/link"
import { ArrowLeft, Calculator, MapPin, ShieldCheck } from "lucide-react"
import { Hero } from "@/components/sections/Hero"
import { HowItWorks } from "@/components/sections/HowItWorks"
import { WhySirvan } from "@/components/sections/WhySirvan"
import { HomeServices } from "@/components/sections/HomeServices"
import { HomeHeading } from "@/components/sections/HomeHeading"
import { HomeCoverage } from "@/components/sections/HomeCoverage"
import { TrustBadges } from "@/components/sections/TrustBadges"
import { HomeTariff } from "@/components/pricing/HomeTariff"
import { CtaBand } from "@/components/shared/CtaBand"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { segments } from "@/content/segments"
import { routes } from "@/content/routes"
import { posts } from "@/content/blog"
import { generalFaqs } from "@/content/faq"
import { ExpertCtaBanner } from "@/components/expert/ExpertCta"
import { ExpertHomeSection } from "@/components/expert/ExpertHomeSection"
import { JsonLd } from "@/components/seo/JsonLd"
import { itemListSchema } from "@/lib/schema"
import { pageMetadata } from "@/lib/seo"
import { services, serviceHref } from "@/content/services"
import { CustomerStories } from "@/components/sections/CustomerStories"
import { RecentJobs } from "@/components/sections/RecentJobs"
import { computePrices } from "@/components/pricing/price-model"
import { getBuildPricing } from "@/lib/build-pricing"

/**
 * صفحه‌ی اصلی تا پیش از این هیچ metadata مختص خود نداشت و فقط title.default لیٔوت را
 * ارث می‌برد — یعنی مهم‌ترین صفحه‌ی سایت نه توضیح مختص داشت و نه openGraph مختص.
 * عنوان عمداً با کلمه‌ی کلیدی اصلی شروع می‌شود تا اگر گوگل برید، «کفی خودروبر تهران» بماند.
 */
export const metadata = pageMetadata({
  title: "کفی خودروبر تهران | ۰۹۱۰۲۵۵۷۰۹۲ | قیمت قبل از تماس | سیروان",
  description:
    "خودروبر سیروان: قیمت کفی خودروبر تهران را قبل از تماس ببینید؛ ورودی و نرخ هر کیلومتر روی سایت است و قیمت قطعی پیش از اعزام اعلام می‌شود. پاسخگویی ۲۴ ساعته.",
  path: "/",
})

const darkSection = "bg-[#0A0A0C] px-4 py-10 text-white md:px-8 md:py-14"
const darkCard =
  "flex h-full flex-col gap-2 rounded-2xl border border-white/10 bg-[#151518] p-5 transition-colors duration-300 hover:border-accent-500/50"
const amberLink = "inline-flex min-h-11 items-center gap-1 font-bold text-accent-500"

export default function HomePage() {
  const prices = computePrices(getBuildPricing().config)
  return (
    <div className="home-dark bg-[#0A0A0C] text-white">
      {/* فهرست خدمات — همان چیزی که در بخش «خدمات ما» دیده می‌شود */}
      <JsonLd
        data={itemListSchema({
          name: "خدمات حمل و امداد خودرو خودروبر سیروان",
          items: services.map((s) => ({ name: s.title, href: serviceHref(s) })),
        })}
      />
      <Hero prices={prices} />
      <WhySirvan />
      <HomeServices />
      <HomeTariff initial={prices} />
      <RecentJobs />
      <TrustBadges />
      <CustomerStories />
      <HomeCoverage />

      {/* سگمنت‌های تخصصی کفی خودروبر */}
      <section aria-labelledby="segments-title" className={darkSection}>
        <div className="mx-auto max-w-page">
          <HomeHeading
            id="segments-title"
            title="هر خودرویی که ارزش مراقبت دارد، جایش روی کفی است"
            lead="برای هر موقعیت، تجهیزات و روش بارگیری مخصوص همان موقعیت را داریم — از خودروی لوکس و صفر تا تصادفی و برقی."
          />
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {segments.map((seg) => (
              <li key={seg.slug}>
                <Link href={`/khodrobar/${seg.slug}/`} className={darkCard}>
                  <span className="font-black text-white">{seg.title}</span>
                  <span className="text-sm leading-7 text-[#A1A1AA]">{seg.excerpt}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Link href="/khodrobar/" className={amberLink}>
              همه‌چیز درباره کفی خودروبر
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* آموزش چرا کفی + دعوت به برآوردگر */}
      <section aria-labelledby="why-flatbed-title" className={darkSection}>
        <div className="mx-auto grid max-w-page gap-8 md:grid-cols-2">
          <div className="min-w-0">
            <HomeHeading id="why-flatbed-title" title="چرا حمل با کفی امن‌ترین روش است؟" />
            <ul className="mt-6 space-y-4 text-[#D4D4D8]">
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-accent-500" strokeWidth={1.5} aria-hidden="true" />
                <span className="leading-8">
                  هر چهار چرخ از زمین جدا می‌شود — هیچ فشاری به گیربکس، تعلیق یا بدنه وارد
                  نمی‌شود. برای خودروهای اتوماتیک و برقی، حمل با کفی توصیه‌شده‌ترین روش است.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-accent-500" strokeWidth={1.5} aria-hidden="true" />
                <span className="leading-8">
                  مهار فقط از طوقه چرخ انجام می‌شود؛ رنگ، سپر و بدنه در کل مسیر دست‌نخورده
                  می‌ماند.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-accent-500" strokeWidth={1.5} aria-hidden="true" />
                <span className="leading-8">
                  صورت‌جلسه وضعیت خودرو هنگام بارگیری و تحویل؛ برای مسیرهای بین‌شهری
                  بارنامه و بیمه‌نامه حمل صادر می‌شود.
                </span>
              </li>
            </ul>
            <Link href="/khodrobar/" className={`mt-4 ${amberLink}`}>
              صفحه تخصصی کفی خودروبر
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-4 rounded-2xl border border-white/10 bg-[#151518] p-5 md:p-8">
            <Calculator className="h-8 w-8 text-accent-500" strokeWidth={1.5} aria-hidden="true" />
            <h3 className="text-xl font-black text-white">قیمت حمل خودروی شما چقدر می‌شود؟</h3>
            <p className="text-sm leading-7 text-[#A1A1AA]">
              مبدأ و مقصد را روی نقشه ایران انتخاب کنید، نوع و وضعیت خودرو را مشخص کنید و
              در چند ثانیه مسافت، زمان حمل، زمان رسیدن کفی و بازه قیمت را ببینید — به
              همراه سرویس پیشنهادی مخصوص خودروی شما.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/estimate/"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-500 px-6 py-2.5 font-black text-primary-900 transition-colors hover:bg-accent-600"
              >
                شروع برآورد آنلاین
              </Link>
              <Link
                href="/pricing/"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-6 py-2.5 font-bold text-white transition-colors hover:border-accent-500 hover:text-accent-500"
              >
                تعرفه‌ها
              </Link>
            </div>
            <p className="flex items-center gap-2 text-xs text-[#A1A1AA]">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              پوشش تهران، کرج و مسیرهای بین‌شهری سراسر کشور
            </p>
          </div>
        </div>
      </section>

      <HowItWorks />

      {/* مسیرهای بین‌شهری */}
      <section aria-labelledby="routes-title" className={darkSection}>
        <div className="mx-auto max-w-page">
          <HomeHeading
            id="routes-title"
            title="کفی خودرو بین‌شهری — مسیرهای پرتردد"
            lead="از تهران به تمام مراکز استان و شهرستان‌ها — با بارنامه رسمی، بیمه حمل و قیمت قطعی قبل از حرکت."
          />
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {routes.slice(0, 8).map((r) => (
              <li key={r.slug}>
                <Link href={`/routes/${r.slug}/`} className={darkCard}>
                  <span className="font-bold text-white">{r.title}</span>
                  <span className="text-sm text-[#A1A1AA]">
                    {r.distance} · {r.duration}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Link href="/routes/" className={amberLink}>
              همه مسیرها و شرایط حمل
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* سوالات متداول — کارت روشن برای خوانایی آکاردئون مشترک */}
      <section aria-labelledby="home-faq-title" className={darkSection}>
        <div className="mx-auto max-w-content">
          <HomeHeading id="home-faq-title" title="سوالات متداول" />
          <div className="mt-6 rounded-2xl bg-white p-3 text-primary-900 md:p-5">
            <FaqAccordion faqs={generalFaqs.slice(0, 5)} withSchema />
          </div>
          <div className="mt-6">
            <Link href="/faq/" className={amberLink}>
              همه سوالات متداول
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* مجله */}
      <section aria-labelledby="home-blog-title" className={darkSection}>
        <div className="mx-auto max-w-page">
          <HomeHeading
            id="home-blog-title"
            title="مجله سیروان"
            lead="راهنماهای کاربردی برای رانندگان — از حمل امن خودروی لوکس تا خرابی در جاده."
          />
          <ul className="mt-6 grid gap-3 md:grid-cols-3">
            {posts.slice(0, 3).map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}/`} className={darkCard}>
                  <span className="text-xs font-bold text-accent-500">{p.cluster}</span>
                  <h3 className="text-lg font-bold text-white">{p.title}</h3>
                  <p className="text-sm leading-7 text-[#A1A1AA]">{p.excerpt}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* سرویس ویژه — همراه با کارشناس */}
      <div className="bg-white text-primary-900">
        <ExpertHomeSection />
      </div>
      <section id="expert-service-banner" aria-label="معرفی حمل همراه با کارشناس" className="scroll-mt-24 bg-[#0A0A0C] px-4 pb-12 pt-4 md:px-8 md:pb-16">
        <div className="mx-auto max-w-page">
          <ExpertCtaBanner />
        </div>
      </section>
      <CtaBand />
    </div>
  )
}
