import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { ArrowLeft, BadgeCheck, Clock, ShieldCheck } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { CtaBand } from "@/components/shared/CtaBand"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { TrustChip } from "@/components/shared/TrustChip"
import { JsonLd } from "@/components/seo/JsonLd"
import { serviceSchema } from "@/lib/schema"
import { flagshipService } from "@/content/services"
import { segments } from "@/content/segments"
import { routes } from "@/content/routes"
import { site } from "@/config/site"
import { SirvanImage } from "@/components/media/SirvanImage"
import { captionFor, proofPhotos } from "@/content/gallery"

export const metadata: Metadata = pageMetadata({
  title: "حمل خودرو با کفی | لوکس، صفر، تصادفی و برقی | سیروان",
  description: "حمل خودرو با کفی در تهران و بین‌شهری: خودرو کامل روی کفی و با مهار از طوقه چرخ جابه‌جا می‌شود؛ نرخ هر کیلومتر در سایت است و قیمت قطعی پیش از اعزام اعلام می‌شود.",
  path: "/khodrobar/",
})

export default function KhodrobarPage() {
  return (
    <>
      <JsonLd
        data={serviceSchema({
          name: "کفی خودروبر (حمل خودرو با کفی)",
          description:
            "حمل خودرو با کفی خودروبر در تهران و مسیرهای بین‌شهری، شبانه‌روزی و با مهار استاندارد.",
          path: "/khodrobar/",
        })}
      />
      {/* هیروی تیره اختصاصی پیلار */}
      <div className="bg-primary-900 text-white">
        <div className="mx-auto flex max-w-page flex-col items-start gap-6 px-4 py-14 md:px-8 md:py-20">
          <p className="inline-flex items-center gap-2 rounded-full bg-accent-500/15 px-4 py-1.5 text-sm font-bold text-accent-500">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            تخصص اصلی سیروان
          </p>
          <h1 className="max-w-3xl text-3xl leading-snug md:text-5xl md:leading-snug">
            کفی خودروبر — حمل خودرو با کفی،{" "}
            <span className="text-accent-500">بدون یک متر حرکت روی زمین</span>
          </h1>
          <p className="max-w-content text-base text-white/70 md:text-lg">
            در حمل با کفی، هر چهار چرخ خودرو از زمین جدا می‌شود؛ نه گیربکس درگیر می‌شود،
            نه تعلیق و نه بدنه. به همین دلیل برای خودروی لوکس، صفر، اتوماتیک، برقی و
            تصادفی امن‌ترین گزینه است. زمان معمول رسیدن کفی در تهران:{" "}
            {site.avgResponseTehran}.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <CallButton size="lg" showNumber />
            <WhatsAppButton size="lg" />
            <Link
              href="/estimate/"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 font-bold text-white transition-colors hover:border-accent-500 hover:text-accent-500"
            >
              برآورد آنلاین قیمت
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-2 flex flex-wrap gap-3">
            <TrustChip icon={Clock} label="اعزام شبانه‌روزی" />
            <TrustChip icon={ShieldCheck} label="بارنامه و بیمه‌نامه در حمل بین‌شهری" />
            <TrustChip icon={BadgeCheck} label="مهار استاندارد بدون تماس با بدنه" />
          </div>
        </div>
      </div>
      <Breadcrumbs items={[{ name: "کفی خودروبر", href: "/khodrobar/" }]} />

      <Section
        title="نمونه‌های واقعی حمل با کفی سیروان"
        lead="در هر چهار تصویر، خودرو کاملاً روی سطح کفی نشسته و هیچ چرخی روی زمین نیست — همان تفاوتی که کفی خودروبر را از یدک‌کش چرخ‌گیر جدا می‌کند."
      >
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {proofPhotos.map((photo) => (
            <figure
              key={photo.id}
              className="overflow-hidden rounded-2xl bg-white shadow-ambient"
            >
              <div className="overflow-hidden" style={{ aspectRatio: "4 / 3" }}>
                <SirvanImage
                  photo={photo}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="h-full w-full"
                  imgClassName="h-full w-full object-cover"
                />
              </div>
              <figcaption className="p-4 text-sm leading-relaxed text-primary-500">
                {captionFor(photo, "pillar")}
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-6">
          <Link
            href="/gallery/"
            className="inline-flex items-center gap-1 text-sm font-bold text-accent-700"
          >
            همه‌ی نمونه حمل‌های انجام‌شده
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>

      <Section
        title="چرا حمل با کفی امن‌ترین روش است؟"
        lead="تفاوت کفی با یدک‌کش و جرثقیل چرخ‌گیر فقط ظاهری نیست — مسئله سلامت مکانیکی خودروی شماست."
      >
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: "صفر فشار به گیربکس و تعلیق",
              body: "در بکسل یا حمل با چرخ روی زمین، گیربکس — به‌خصوص در خودروهای اتوماتیک — بدون روغن‌کاری فعال می‌چرخد و آسیب می‌بیند. روی کفی، خودرو کاملاً ساکن است.",
            },
            {
              title: "مهار از طوقه چرخ، نه بدنه",
              body: "تسمه‌های مهار استاندارد فقط به طوقه چرخ بسته می‌شوند؛ هیچ قلابی به شاسی، سپر یا بدنه وصل نمی‌شود و رنگ و بدنه در کل مسیر دست‌نخورده می‌ماند.",
            },
            {
              title: "صورت‌جلسه، بارنامه و بیمه‌نامه",
              body: "وضعیت ظاهری خودرو پیش از بارگیری و هنگام تحویل در صورت‌جلسه ثبت می‌شود. برای مسیرهای بین‌شهری بارنامه و بیمه‌نامه حمل صادر و هزینه‌اش جداگانه در برآورد نشان داده می‌شود.",
            },
          ].map((c) => (
            <div key={c.title} className="rounded-xl border border-primary-900/10 p-6">
              <h3 className="text-lg">{c.title}</h3>
              <p className="mt-2 text-sm leading-7 text-primary-500">{c.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="برای هر خودرو، یک راهکار تخصصی"
        lead="حمل خودروی لوکس با حمل خودروی تصادفی یکسان نیست. برای هر موقعیت، تجهیزات و روش بارگیری مخصوص همان موقعیت را داریم."
        tone="soft"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {segments.map((seg) => (
            <Link
              key={seg.slug}
              href={`/khodrobar/${seg.slug}/`}
              className="group flex h-full flex-col gap-2 rounded-xl bg-white p-5 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
            >
              <h3 className="text-base font-black">{seg.title}</h3>
              <p className="text-sm text-primary-500">{seg.excerpt}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-bold text-accent-700">
                جزئیات و شرایط حمل
                <ArrowLeft
                  className="h-4 w-4 transition-transform group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-6 max-w-content text-sm text-primary-500">
          برای حمل خودروهای سنگین و ماشین‌آلات، شرایط و تجهیزات را در صفحهٔ{" "}
          <Link
            href="/khodrobar/haml-mashinalat-va-khodro-sangin/"
            className="font-bold text-accent-700 underline underline-offset-4"
          >
            خودروبر سنگین
          </Link>{" "}
          ببینید.
        </p>
      </Section>

      <Section
        title="هزینه کفی خودروبر چقدر است؟"
        lead="هزینه به مسافت، نوع خودرو و شرایط آن بستگی دارد — و همیشه قبل از اعزام به‌صورت قطعی اعلام می‌شود."
      >
        <div className="grid max-w-page gap-4 sm:grid-cols-2">
          <Link
            href="/estimate/"
            className="flex flex-col gap-2 rounded-xl bg-primary-900 p-6 text-white shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
          >
            <span className="text-lg font-black">برآورد آنلاین در ۵ گام ساده</span>
            <span className="text-sm text-white/70">
              مبدأ و مقصد را روی نقشه انتخاب کنید، نوع و وضعیت خودرو را مشخص کنید و بازه
              قیمت، زمان حمل و سرویس پیشنهادی را همان لحظه ببینید.
            </span>
            <span className="mt-auto font-bold text-accent-500">شروع برآورد ←</span>
          </Link>
          <Link
            href="/pricing/"
            className="flex flex-col gap-2 rounded-xl border border-primary-900/10 bg-white p-6 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
          >
            <span className="text-lg font-black">تعرفه‌ها و عوامل قیمت</span>
            <span className="text-sm text-primary-500">
              می‌خواهید بدانید قیمت دقیقاً از چه عواملی ساخته می‌شود؟ تعرفه‌های پایه و
              مثال‌های واقعی را در صفحه تعرفه‌ها ببینید.
            </span>
            <span className="mt-auto font-bold text-accent-700">مشاهده تعرفه‌ها ←</span>
          </Link>
        </div>
      </Section>

      <Section
        title="کفی خودرو بین‌شهری — از تهران به سراسر کشور"
        lead="حمل با کفی در مسیرهای پرتردد به‌صورت روزانه برقرار است — با بارنامه رسمی و تحویل درب‌به‌درب."
        tone="soft"
      >
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {routes.slice(0, 8).map((r) => (
            <li key={r.slug}>
              <Link
                href={`/routes/${r.slug}/`}
                className="flex h-full flex-col gap-1 rounded-xl bg-white p-4 shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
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
            className="inline-flex items-center gap-1 font-bold text-accent-700"
          >
            همه مسیرهای بین‌شهری
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>

      <Section title="سوالات متداول کفی خودروبر">
        <div className="max-w-content">
          <FaqAccordion faqs={flagshipService.faqs} withSchema />
        </div>
      </Section>

      <CtaBand title="برای اعزام کفی خودروبر همین حالا تماس بگیرید" />
    </>
  )
}
