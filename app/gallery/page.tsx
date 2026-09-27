import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, Camera, ShieldCheck } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { CtaBand } from "@/components/shared/CtaBand"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { JsonLd } from "@/components/seo/JsonLd"
import { GalleryGrid } from "@/components/media/GalleryGrid"
import { BUSINESS_ID, WEBSITE_ID } from "@/lib/schema"
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_PATH,
  OG_IMAGE_WIDTH,
  galleryPhotos,
  photoImageObjects,
} from "@/content/gallery"
import { site } from "@/config/site"
import { faDigits } from "@/lib/utils"

const DESCRIPTION =
  "تصاویر واقعی از حمل خودرو با کفی خودروبر سیروان؛ خودروی لوکس، برقی، وارداتی، کلاسیک و خودروی نو روی کفی. عکس‌ها دست‌اول و مربوط به عملیات واقعی ما هستند."

export const metadata: Metadata = {
  title: {
    absolute: "نمونه حمل خودرو با کفی | تصاویر واقعی خودروبر سیروان",
  },
  description: DESCRIPTION,
  alternates: { canonical: "/gallery/" },
  openGraph: {
    type: "website",
    images: [
      {
        url: OG_IMAGE_PATH,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: "خودروی شاسی‌بلند روی کفی خودروبر سیروان",
      },
    ],
  },
}

export default function GalleryPage() {
  const gallerySchema = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    "@id": `${site.url}/gallery/#gallery`,
    name: `نمونه حمل‌های انجام‌شده توسط ${site.name}`,
    description: DESCRIPTION,
    url: `${site.url}/gallery/`,
    inLanguage: "fa-IR",
    isPartOf: { "@id": WEBSITE_ID },
    publisher: { "@id": BUSINESS_ID },
    associatedMedia: photoImageObjects(site.url),
  }

  return (
    <>
      <JsonLd data={gallerySchema} />
      <Breadcrumbs items={[{ name: "نمونه حمل‌ها", href: "/gallery/" }]} />

      <div className="bg-primary-900 text-white">
        <div className="mx-auto flex max-w-page flex-col items-start gap-6 px-4 py-12 md:px-8 md:py-16">
          <p className="inline-flex items-center gap-2 rounded-full bg-accent-500/15 px-4 py-1.5 text-sm font-bold text-accent-500">
            <Camera className="h-4 w-4" aria-hidden="true" />
            تصاویر دست‌اول
          </p>
          <h1 className="max-w-3xl text-3xl leading-snug md:text-4xl md:leading-snug">
            نمونه حمل‌های انجام‌شده با{" "}
            <span className="text-accent-500">کفی خودروبر سیروان</span>
          </h1>
          <p className="max-w-content text-base text-white/70 md:text-lg">
            {faDigits(String(galleryPhotos.length))} تصویر زیر مربوط به خودروهایی است که
            واقعاً توسط ما جابه‌جا شده‌اند: شاسی‌بلند لوکس، خودروی برقی و وارداتی، خودروی
            کلاسیک، وانت چهارچرخ‌محرک و خودروی نوی تحویل‌گرفته از نمایندگی. هیچ تصویر
            استوک، رندر یا عکس آرشیوی در این صفحه وجود ندارد.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <CallButton size="lg" showNumber />
            <WhatsAppButton size="lg" />
          </div>
          <p className="inline-flex items-start gap-2 text-sm text-white/60">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-success-600"
              aria-hidden="true"
            />
            زیرنویس هر عکس فقط چیزی را توصیف می‌کند که در خود قاب دیده می‌شود؛ ما مسیر،
            مشتری یا تاریخ فرضی به تصاویر اضافه نمی‌کنیم.
          </p>
        </div>
      </div>

      <Section>
        <GalleryGrid />
      </Section>

      <Section
        tone="soft"
        title="این تصاویر چه چیزی را نشان می‌دهند؟"
        lead="وجه مشترک همه‌ی عکس‌ها یک چیز است: خودرو کامل روی سطح کفی قرار دارد و هیچ چرخی روی زمین نیست."
      >
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-ambient">
            <h3 className="text-lg">تنوع واقعی خودروها</h3>
            <p className="mt-3 text-sm leading-relaxed text-primary-500">
              شاسی‌بلند سنگین، خودروی برقی، خودروی کلاسیک و وانت چهارچرخ‌محرک هرکدام روش
              مهار و نقطه‌ی بستن متفاوتی دارند. تجربه‌ی کار با هر چهار دسته چیزی است که در
              لحظه‌ی بارگیری خودش را نشان می‌دهد.
            </p>
            <Link
              href="/khodrobar/"
              className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-accent-600"
            >
              صفحه‌ی کفی خودروبر
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-ambient">
            <h3 className="text-lg">خودروی نو و تحویل از نمایندگی</h3>
            <p className="mt-3 text-sm leading-relaxed text-primary-500">
              در تصاویر خودروی نو، روکش محافظ کارخانه و محوطه‌ی نمایندگی دیده می‌شود. این
              دقیقاً همان لحظه‌ای است که حمل با کفی مهم‌ترین اثر را دارد: خودرو بدون یک
              کیلومتر کارکرد به مقصد می‌رسد.
            </p>
            <Link
              href="/khodrobar/tahvil-khodro-sefr-nemayandegi/"
              className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-accent-600"
            >
              تحویل خودروی صفر از نمایندگی
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-ambient">
            <h3 className="text-lg">همراهی کارشناس در تحویل</h3>
            <p className="mt-3 text-sm leading-relaxed text-primary-500">
              عکس‌های این صفحه خودِ حمل را نشان می‌دهند، نه مرحله‌ی کارشناسی را. اگر پیش
              از تحویل خودرو به بررسی فنی نیاز دارید، سرویس جداگانه‌ی حمل همراه با کارشناس
              برای همین کار طراحی شده است.
            </p>
            <Link
              href="/services/expert-flatbed/"
              className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-accent-600"
            >
              حمل همراه با کارشناس
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
          <p className="font-black">می‌خواهید قیمت حمل خودروی خودتان را بدانید؟</p>
          <p className="mt-2 text-sm leading-relaxed text-primary-500">
            برآوردگر آنلاین سیروان بر اساس مبدأ، مقصد و نوع خودرو محدوده‌ی قیمت را مشخص
            می‌کند؛ بدون تماس و بدون ثبت‌نام.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/estimate/"
              className="inline-flex items-center gap-2 rounded-xl bg-primary-900 px-5 py-3 text-sm font-bold text-white transition duration-300 hover:bg-primary-800"
            >
              برآورد آنلاین قیمت
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/pricing/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-primary-900 transition duration-300 hover:border-primary-900"
            >
              جدول قیمت حمل خودرو
            </Link>
          </div>
        </div>
      </Section>

      <CtaBand
        title="خودروی شما هم همین‌طور جابه‌جا می‌شود"
        subtitle="تماس بگیرید تا نزدیک‌ترین کفی را اعزام کنیم."
      />
    </>
  )
}
