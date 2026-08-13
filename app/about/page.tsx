import type { Metadata } from "next"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { CtaBand } from "@/components/shared/CtaBand"
import { site } from "@/config/site"
import { JsonLd } from "@/components/seo/JsonLd"
import { webPageSchema } from "@/lib/schema"
import { PhotoFigure } from "@/components/media/PhotoFigure"
import { getPhoto } from "@/content/gallery"

export const metadata: Metadata = {
  title: "درباره ما",
  description:
    "خودروبر سیروان — مجموعه تخصصی امداد خودرو و حمل خودرو در تهران با پوشش سراسری حمل بین‌شهری.",
  alternates: { canonical: "/about/" },
}

export default function AboutPage() {
  const aboutPhoto = getPhoto("classic-tehran")

  return (
    <>
      <JsonLd
        data={webPageSchema({
          name: `درباره‌ی ${site.name}`,
          description:
            "مجموعه‌ی تخصصی امداد خودرو و حمل خودرو با کفی در تهران، با پوشش حمل بین‌شهری به سراسر کشور.",
          path: "/about/",
          type: "AboutPage",
        })}
      />
      <Breadcrumbs items={[{ name: "درباره ما", href: "/about/" }]} />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">درباره {site.name}</h1>
        <div className="mt-6 max-w-content space-y-4 text-primary-500">
          <p>
            خودروبر سیروان یک مجموعه تخصصی امداد خودرو و حمل خودرو است که با محوریت تهران،
            خدمات شبانه‌روزی ارائه می‌دهد: از رفع خرابی در محل و یدک‌کشی شهری تا حمل خودرو
            با کفی به سراسر کشور.
          </p>
          <p>
            اساس کار ما سه اصل ساده است: پاسخگویی واقعی در تمام ساعات شبانه‌روز، اعلام
            قیمت قطعی قبل از اعزام و حمل امن با تجهیزات استاندارد و بیمه حمل. همه خودروها
            — از خودروی کار تا خودروی لوکس — با مهار استاندارد از طوقه چرخ و صورت‌جلسه
            تحویل جابه‌جا می‌شوند.
          </p>
          <p>
            مسئول پاسخگویی مجموعه، آقای خالدیان است و در تماس تلفنی مستقیما شرایط خودرو،
            مسیر و هزینه را با شما هماهنگ می‌کند تا بدون واسطه و بدون ابهام، تصمیم بگیرید.
          </p>
        </div>
      </div>
      {aboutPhoto && (
        <div className="mx-auto max-w-page px-4 md:px-8">
          <PhotoFigure
            photo={aboutPhoto}
            sizes="(min-width: 1024px) 900px, 100vw"
            ratio="16 / 9"
            className="max-w-4xl"
            caption="یکی از کفی‌های ناوگان سیروان در حال حمل خودرو در تهران؛ تصویر مربوط به یک عملیات واقعی است."
          />
        </div>
      )}

      <Section title="چرا مشتریان به ما اعتماد می‌کنند؟" tone="soft">
        <ul className="grid max-w-content list-inside list-disc gap-2 text-primary-500">
          <li>پاسخگویی واقعی ۲۴ ساعته، ۷ روز هفته — حتی ایام تعطیل</li>
          <li>قیمت شفاف قبل از اعزام، بدون تغییر در مقصد</li>
          <li>ناوگان کفی مجهز برای حمل انواع خودرو، از جمله اتوماتیک و لوکس</li>
          <li>بیمه حمل و بارنامه رسمی برای مسیرهای بین‌شهری</li>
          <li>پاسخگویی مستقیم و بدون واسطه — از تماس اول تا تحویل خودرو</li>
        </ul>
      </Section>
      <CtaBand />
    </>
  )
}
