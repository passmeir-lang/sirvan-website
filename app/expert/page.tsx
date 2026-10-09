import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { CtaBand } from "@/components/shared/CtaBand"
import { JsonLd } from "@/components/seo/JsonLd"
import { serviceSchema } from "@/lib/schema"
import { ExpertBadge } from "@/components/expert/badges"
import {
  EXPERT_SERVICE_NAME,
  EXPERT_SERVICE_PATH,
  expertLandings,
  landingHref,
} from "@/content/expert"

export const metadata: Metadata = pageMetadata({
  title: "حمل خودرو همراه با کارشناس — همه حالت‌ها | خودروبر سیروان",
  description: "نمایندگی، نمایشگاه، مزایده، خرید از شهر دیگر، خودروی وارداتی یا لوکس — برای هر حالت، راهنمای کارشناسی در محل و حمل با کفی.",
  path: "/expert/",
})

export default function ExpertIndexPage() {
  return (
    <>
      <JsonLd
        data={serviceSchema({
          name: EXPERT_SERVICE_NAME,
          description:
            "اعزام همزمان کارشناس خودرو و کفی خودروبر به محل خرید؛ کارشناسی در محل، گزارش مکتوب و سپس حمل ایمن خودرو.",
          path: "/expert/",
        })}
      />
      <Breadcrumbs
        items={[
          { name: "خدمات", href: "/services/" },
          { name: EXPERT_SERVICE_NAME, href: EXPERT_SERVICE_PATH },
          { name: "حالت‌های کاربرد", href: "/expert/" },
        ]}
      />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <ExpertBadge />
        <h1 className="mt-4 text-3xl md:text-4xl">
          حمل خودرو همراه با کارشناس — برای هر وضعیت خرید
        </h1>
        <p className="mt-6 max-w-content text-primary-500">
          خرید خودرو از نمایندگی با خرید از مزایده فرق دارد؛ خودروی صفر با خودروی کارکرده
          هم. برای هر کدام، چک‌لیست و ترتیب کار متفاوتی لازم است. حالتی را انتخاب کنید که
          به وضعیت شما نزدیک‌تر است.
        </p>
      </div>
      <Section title="حالت‌های کاربرد" tone="soft">
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {expertLandings.map((landing) => (
            <li key={landing.slug}>
              <Link
                href={landingHref(landing.slug)}
                className="flex h-full flex-col gap-3 rounded-2xl border border-primary-900/10 bg-white p-6 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
              >
                <span className="flex items-start gap-2">
                  <ShieldCheck
                    className="mt-1 h-5 w-5 shrink-0 text-accent-700"
                    aria-hidden="true"
                  />
                  <span className="text-lg font-black leading-7">{landing.title}</span>
                </span>
                <span className="text-sm text-primary-500">{landing.excerpt}</span>
                <span className="text-2xs text-primary-400">{landing.audience}</span>
                <span className="mt-auto flex items-center gap-1 font-bold text-accent-700">
                  جزئیات این حالت
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="مطمئن نیستید کدام حالت مناسب شماست؟">
        <div className="grid max-w-page gap-4 sm:grid-cols-2">
          <Link
            href={EXPERT_SERVICE_PATH}
            className="flex flex-col gap-2 rounded-xl bg-primary-900 p-6 text-white shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
          >
            <span className="text-lg font-black">معرفی کامل سرویس همراه با کارشناس</span>
            <span className="text-sm text-white/70">
              مراحل کار، چک‌لیست کارشناسی، نمونه‌ی گزارش و توضیح دقیق قیمت.
            </span>
            <span className="mt-auto font-bold text-accent-500">
              مطالعه‌ی صفحه‌ی سرویس ←
            </span>
          </Link>
          <Link
            href="/estimate/"
            className="flex flex-col gap-2 rounded-xl border border-primary-900/10 bg-white p-6 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
          >
            <span className="text-lg font-black">برآورد آنلاین حمل + کارشناسی</span>
            <span className="text-sm text-primary-500">
              نوع خودرو، مبدأ، مقصد و نوع کارشناسی را انتخاب کنید تا بازه‌ی قیمت را با
              تفکیک حمل و کارشناسی ببینید.
            </span>
            <span className="mt-auto font-bold text-accent-700">شروع برآورد ←</span>
          </Link>
        </div>
      </Section>
      <CtaBand title="قبل از تحویل خودرو، یک تماس بگیرید" />
    </>
  )
}
