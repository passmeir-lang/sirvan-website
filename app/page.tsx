import Link from "next/link"
import { ArrowLeft, Calculator, MapPin, ShieldCheck } from "lucide-react"
import { Hero } from "@/components/sections/Hero"
import { ServicesGrid } from "@/components/sections/ServicesGrid"
import { HowItWorks } from "@/components/sections/HowItWorks"
import { WhySirvan } from "@/components/sections/WhySirvan"
import { CoverageSection } from "@/components/sections/CoverageSection"
import { CtaBand } from "@/components/shared/CtaBand"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { segments } from "@/content/segments"
import { routes } from "@/content/routes"
import { posts } from "@/content/blog"
import { generalFaqs } from "@/content/faq"
import { PremiumServiceBadge } from "@/components/expert/badges"
import { ExpertCtaBanner } from "@/components/expert/ExpertCta"
import {
  EXPERT_SERVICE_PATH,
  checklistItemCount,
  expertBenefits,
  expertLandings,
  landingHref,
} from "@/content/expert"
import { toFaDigits } from "@/pricing/format"
import { JsonLd } from "@/components/seo/JsonLd"
import { itemListSchema } from "@/lib/schema"
import { pageMetadata } from "@/lib/seo"
import { services, serviceHref } from "@/content/services"
import { ProofStrip } from "@/components/media/ProofStrip"

/**
 * صفحه‌ی اصلی تا پیش از این هیچ metadata مختص خود نداشت و فقط title.default لیٔوت را
 * ارث می‌برد — یعنی مهم‌ترین صفحه‌ی سایت نه توضیح مختص داشت و نه openGraph مختص.
 * عنوان عمداً با کلمه‌ی کلیدی اصلی شروع می‌شود تا اگر گوگل برید، «کفی خودروبر تهران» بماند.
 */
export const metadata = pageMetadata({
  title: "کفی خودروبر تهران | حمل خودرو با کفی | خودروبر سیروان",
  description:
    "کفی خودروبر شبانه‌روزی در تهران و حمل خودرو بین‌شهری با بیمه حمل و بارنامه رسمی. قیمت قطعی پیش از اعزام، برآورد آنلاین روی نقشه و امکان حمل همراه با کارشناس فنی.",
  path: "/",
})

export default function HomePage() {
  return (
    <>
      {/* فهرست خدمات — دقیقاً همان چیزی که در ServicesGrid دیده می‌شود */}
      <JsonLd
        data={itemListSchema({
          name: "خدمات حمل و امداد خودرو خودروبر سیروان",
          items: services.map((s) => ({ name: s.title, href: serviceHref(s) })),
        })}
      />
      <Hero />
      <ServicesGrid />
      <ProofStrip />

      {/* سرویس ویژه — همراه با کارشناس */}
      <Section
        title="همراه با کارشناس — خودرو را پیش از امضای تحویل بشناسید"
        lead="کفی و کارشناس خودرو با هم به محل تحویل می‌آیند: خودرو در محل بررسی و با عکس مستند می‌شود، گزارش را می‌بینید و پس از تأیید شما بارگیری انجام می‌شود."
      >
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <PremiumServiceBadge />
          <span className="text-sm text-primary-500">
            تا {toFaDigits(checklistItemCount)} نقطه بازرسی · گزارش مکتوب و عکس‌دار ·
            حمل کامل روی کفی
          </span>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {expertBenefits.map((b) => (
            <li
              key={b.title}
              className="flex h-full flex-col gap-2 rounded-xl border border-primary-900/10 bg-white p-5"
            >
              <span className="flex items-start gap-2 font-black">
                <ShieldCheck
                  className="mt-1 h-4 w-4 shrink-0 text-accent-600"
                  aria-hidden="true"
                />
                {b.title}
              </span>
              <span className="text-sm leading-7 text-primary-500">{b.description}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {expertLandings.slice(0, 4).map((l) => (
            <Link
              key={l.slug}
              href={landingHref(l.slug)}
              className="flex h-full flex-col gap-1 rounded-xl border border-primary-900/10 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
            >
              <span className="font-bold">{l.title}</span>
              <span className="text-sm text-primary-500">{l.audience}</span>
            </Link>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={EXPERT_SERVICE_PATH}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary-900 px-6 py-2.5 font-black text-white transition-colors hover:bg-primary-800"
          >
            معرفی کامل سرویس
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/estimate/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary-900/20 px-6 py-2.5 font-bold transition-colors hover:border-accent-600 hover:text-accent-600"
          >
            برآورد حمل + کارشناسی
          </Link>
          <Link
            href="/compare/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary-900/20 px-6 py-2.5 font-bold transition-colors hover:border-accent-600 hover:text-accent-600"
          >
            مقایسه با سایر سرویس‌ها
          </Link>
        </div>
      </Section>

      {/* سگمنت‌های تخصصی کفی خودروبر */}
      <Section
        title="هر خودرویی که ارزش مراقبت دارد، جایش روی کفی است"
        lead="برای هر موقعیت، تجهیزات و روش بارگیری مخصوص همان موقعیت را داریم — از خودروی لوکس و صفر تا تصادفی و برقی."
      >
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {segments.map((seg) => (
            <li key={seg.slug}>
              <Link
                href={`/khodrobar/${seg.slug}/`}
                className="flex h-full flex-col gap-2 rounded-xl border border-primary-900/10 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="font-black">{seg.title}</span>
                <span className="text-sm text-primary-500">{seg.excerpt}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <Link
            href="/khodrobar/"
            className="inline-flex items-center gap-1 font-bold text-accent-600"
          >
            همه‌چیز درباره کفی خودروبر
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>

      {/* آموزش چرا کفی + دعوت به برآوردگر */}
      <div className="bg-primary-900 text-white">
        <div className="mx-auto grid max-w-page gap-10 px-4 py-14 md:grid-cols-2 md:px-8 md:py-20">
          <div>
            <h2 className="text-2xl font-black md:text-3xl">
              چرا حمل با کفی تنها روش استاندارد است؟
            </h2>
            <ul className="mt-6 space-y-4 text-white/75">
              <li className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-1 h-5 w-5 shrink-0 text-accent-500"
                  aria-hidden="true"
                />
                <span>
                  هر چهار چرخ از زمین جدا می‌شود — هیچ فشاری به گیربکس، تعلیق یا بدنه وارد
                  نمی‌شود. برای خودروهای اتوماتیک و برقی، کفی تنها روش مجاز است.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-1 h-5 w-5 shrink-0 text-accent-500"
                  aria-hidden="true"
                />
                <span>
                  مهار فقط از طوقه چرخ انجام می‌شود؛ رنگ، سپر و بدنه در کل مسیر دست‌نخورده
                  می‌ماند.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-1 h-5 w-5 shrink-0 text-accent-500"
                  aria-hidden="true"
                />
                <span>
                  بیمه حمل از لحظه بارگیری تا تحویل — مسئولیت سلامت خودرو با ماست و برای
                  مسیرهای بین‌شهری بارنامه رسمی صادر می‌شود.
                </span>
              </li>
            </ul>
            <Link
              href="/khodrobar/"
              className="mt-6 inline-flex items-center gap-1 font-bold text-accent-500"
            >
              صفحه تخصصی کفی خودروبر
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="flex flex-col justify-center gap-4 rounded-xl border border-white/10 bg-white/5 p-6 md:p-8">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-500 text-primary-900">
              <Calculator className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="text-xl font-black">قیمت حمل خودروی شما چقدر می‌شود؟</h3>
            <p className="text-sm leading-7 text-white/70">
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
            <p className="flex items-center gap-2 text-xs text-white/50">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              پوشش تهران، کرج و مسیرهای بین‌شهری سراسر کشور
            </p>
          </div>
        </div>
      </div>

      <HowItWorks />
      <WhySirvan />
      <CoverageSection />
      <Section
        title="کفی خودرو بین‌شهری — مسیرهای پرتردد"
        lead="از تهران به تمام مراکز استان و شهرستان‌ها — با بارنامه رسمی، بیمه حمل و قیمت قطعی قبل از حرکت."
      >
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {routes.slice(0, 8).map((r) => (
            <li key={r.slug}>
              <Link
                href={`/routes/${r.slug}/`}
                className="flex h-full flex-col gap-1 rounded-xl border border-primary-900/10 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="font-bold">{r.title}</span>
                <span className="text-sm text-primary-500">
                  {r.distance} · {r.duration}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <Link
            href="/routes/"
            className="inline-flex items-center gap-1 font-bold text-accent-600"
          >
            همه مسیرها و شرایط حمل
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>
      <Section title="سوالات متداول" tone="soft">
        <div className="max-w-content">
          <FaqAccordion faqs={generalFaqs.slice(0, 5)} withSchema />
          <div className="mt-6">
            <Link
              href="/faq/"
              className="inline-flex items-center gap-1 font-bold text-accent-600"
            >
              همه سوالات متداول
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Section>
      <Section
        title="مجله سیروان"
        lead="راهنماهای کاربردی برای رانندگان — از حمل امن خودروی لوکس تا خرابی در جاده."
      >
        <ul className="grid gap-6 md:grid-cols-3">
          {posts.slice(0, 3).map((p) => (
            <li key={p.slug}>
              <Link
                href={`/blog/${p.slug}/`}
                className="flex h-full flex-col gap-3 rounded-xl border border-primary-900/10 p-6 transition duration-300 hover:-translate-y-0.5 hover:border-primary-900/20 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="text-xs font-bold text-accent-600">{p.cluster}</span>
                <h3 className="text-lg">{p.title}</h3>
                <p className="text-sm text-primary-500">{p.excerpt}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <ExpertCtaBanner />
      <CtaBand />
    </>
  )
}
