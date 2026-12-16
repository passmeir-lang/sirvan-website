import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { Clock, Instagram, MapPin, Phone } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { LeadForm } from "@/components/shared/LeadForm"
import { site, telLink } from "@/config/site"
import { JsonLd } from "@/components/seo/JsonLd"
import { webPageSchema } from "@/lib/schema"

export const metadata: Metadata = pageMetadata({
  title: "تماس با خودروبر سیروان | ۰۹۱۰۲۵۵۷۰۹۲ | پاسخگویی ۲۴ ساعته",
  description: "تماس تلفنی و واتساپ با خودروبر سیروان، شبانه‌روزی: کفی خودروبر، یدک‌کش و امداد خودرو در تهران و حمل خودرو بین‌شهری. شماره تماس: ۰۹۱۰۲۵۵۷۰۹۲",
  path: "/contact/",
})

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={webPageSchema({
          name: `تماس با ${site.name}`,
          description:
            "شماره‌های تماس، واتس‌اپ و ساعات پاسخگویی خودروبر سیروان — شبانه‌روزی در تهران و حمل بین‌شهری.",
          path: "/contact/",
          type: "ContactPage",
        })}
      />
      <Breadcrumbs items={[{ name: "تماس با ما", href: "/contact/" }]} />
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <h1 className="text-3xl md:text-4xl">تماس با ما</h1>
        <p className="mt-4 max-w-content text-primary-500">
          در شرایط اضطراری معطل فرم نشوید — مستقیم تماس بگیرید. تلفن‌ها در تمام ساعات
          شبانه‌روز، حتی ایام تعطیل، پاسخگو هستند.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <CallButton size="lg" showNumber />
          <WhatsAppButton size="lg" />
        </div>
        {/*
          مسیر دوم تبدیل: مشتری‌ای که امروز فقط دارد قیمت می‌گیرد یا در محیط
          ساکت نمی‌تواند حرف بزند، تا پیش از این بی‌نشان می‌رفت.
        */}
        <div className="mt-8 max-w-content">
          <LeadForm />
        </div>
      </div>
      <Section title="راه‌های تماس" tone="soft">
        <div className="grid max-w-content gap-4">
          <div className="rounded-xl bg-white p-6 shadow-ambient">
            <h3 className="flex items-center gap-2 font-bold">
              <Phone className="h-5 w-5 text-accent-700" aria-hidden="true" />
              شماره‌های تماس (لمس کنید)
            </h3>
            <ul className="mt-3 grid gap-2">
              {site.phones.map((p) => (
                <li key={p.e164}>
                  <a
                    href={telLink(p.e164)}
                    className="ltr-numbers font-bold text-primary-900 underline-offset-4 hover:underline"
                  >
                    {p.display}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-primary-500">مسئول پاسخگویی: آقای خالدیان</p>
          </div>
          <div className="rounded-xl bg-white p-6 shadow-ambient">
            <h3 className="flex items-center gap-2 font-bold">
              <Instagram className="h-5 w-5 text-accent-700" aria-hidden="true" />
              اینستاگرام سیروان
            </h3>
            <a
              href={site.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-11 items-center py-2 font-bold text-primary-900 underline underline-offset-4 hover:text-accent-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
              aria-label={`اینستاگرام خودروبر سیروان: ${site.instagram.handle} (در تب جدید)`}
            >
              <span dir="ltr">@{site.instagram.handle}</span>
            </a>
          </div>
          <div className="rounded-xl bg-white p-6 shadow-ambient">
            <h3 className="flex items-center gap-2 font-bold">
              <Clock className="h-5 w-5 text-accent-700" aria-hidden="true" />
              ساعات کار
            </h3>
            <p className="mt-3 text-primary-500">{site.hoursHuman}</p>
          </div>
          <div className="rounded-xl bg-white p-6 shadow-ambient">
            <h3 className="flex items-center gap-2 font-bold">
              <MapPin className="h-5 w-5 text-accent-700" aria-hidden="true" />
              محدوده خدمات
            </h3>
            <p className="mt-3 text-primary-500">
              پایگاه اصلی: تهران — پوشش تمام مناطق تهران، کرج و حومه؛ حمل بین‌شهری به
              سراسر کشور.
            </p>
          </div>
        </div>
      </Section>
    </>
  )
}
