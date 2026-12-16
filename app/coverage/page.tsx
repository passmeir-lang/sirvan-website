import { LeadForm } from "@/components/shared/LeadForm"
import { TehranHelp } from "@/components/sections/TehranHelp"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { CoverageSection } from "@/components/sections/CoverageSection"
import { Section } from "@/components/shared/Section"
import { CtaBand } from "@/components/shared/CtaBand"
import { IranMap } from "@/components/map/IranMap"
import { JsonLd } from "@/components/seo/JsonLd"
import { itemListSchema } from "@/lib/schema"
import { cities, coverageAreas, childAreas } from "@/content/cities"

export const metadata: Metadata = pageMetadata({
  title: "خودروبر در همه مناطق تهران و اطراف | اعزام کفی ۲۴ ساعته",
  description: "اعزام کفی خودروبر به غرب، شرق، شمال و جنوب تهران و شهرهای اطراف؛ رسیدن معمولاً ۲۰ تا ۴۵ دقیقه بسته به ترافیک و محل. قیمت را پیش از تماس ببینید.",
  path: "/coverage/",
})

export default function CoveragePage() {
  return (
    <>
      <JsonLd
        data={itemListSchema({
          name: "مناطق تحت پوشش خودروبر سیروان",
          items: coverageAreas.map((c) => ({ name: c.title, href: `/coverage/${c.slug}/` })),
        })}
      />
      <Breadcrumbs items={[{ name: "مناطق پوشش", href: "/coverage/" }]} />
      <h1 className="mx-auto max-w-page px-4 pt-6 text-3xl md:px-8 md:text-4xl">
        خودروبر در مناطق تهران و شهرهای اطراف
      </h1>
      <TehranHelp />
      <Section
        title="پوشش سراسری کفی خودروبر روی نقشه"
        lead="پایگاه اصلی ما تهران است و حمل بین‌شهری به تمام مراکز استان انجام می‌شود. برای برآورد مسیر و قیمت، از برآوردگر آنلاین استفاده کنید."
      >
        <div className="rounded-xl bg-primary-900 p-4 md:p-6">
          <IranMap labels="major" className="mx-auto max-w-3xl" />
        </div>
        <div className="mt-6">
          <Link
            href="/estimate/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-500 px-6 py-3 font-black text-primary-900 transition-colors hover:bg-accent-600"
          >
            برآورد آنلاین مسیر و قیمت
          </Link>
        </div>
      </Section>
      <CoverageSection />
      <Section
        id="mahalle-tehran"
        title="کفی خودروبر در محله‌های تهران"
        lead="برای هر محله، خیابان‌ها و بزرگراه‌های اصلی، موقعیت‌های رایج و مثال کرایه را جداگانه نوشته‌ایم. نرخ و زمان رسیدن در همهٔ محله‌های تهران یکسان است."
      >
        <div className="grid gap-6 md:grid-cols-2">
          {cities
            .filter((c) => c.slug.endsWith("-tehran"))
            .map((q) => {
              const kids = childAreas(q.slug)
              if (kids.length === 0) return null
              return (
                <div key={q.slug} className="rounded-xl border border-primary-900/15 bg-white p-5">
                  <h3 className="font-black">
                    <Link href={`/coverage/${q.slug}/`} className="text-accent-700">
                      {q.title}
                    </Link>
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm">
                    {kids.map((n) => (
                      <li key={n.slug}>
                        <Link href={`/coverage/${n.slug}/`} className="font-bold text-primary-900 hover:text-accent-700">
                          کفی خودروبر {n.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
        </div>
      </Section>
      <Section title="راهنماهای عملی حمل داخل تهران" tone="soft"><ul className="grid gap-4 md:grid-cols-2">{[
        ["استعلام هزینه بدون ابهام","estelam-ghimat-khodrobar-tehran"],
        ["ارسال موقعیت در بزرگراه","ersal-location-khodrobar-bozorgrah-tehran"],
        ["هماهنگی پذیرش تعمیرگاه","haml-khodro-be-tamirgah-tehran"],
        ["حمل خودروی کم‌ارتفاع","haml-khodro-kam-ertefa-tehran"],
      ].map(([label,slug])=><li key={slug}><Link className="block rounded-xl border border-primary-900/15 bg-white p-5 font-bold text-accent-700" href={"/blog/"+slug+"/"}>{label}</Link></li>)}</ul></Section>
      <Section id="tehran-request" title="هماهنگی حمل خودرو در تهران"><div className="grid gap-8 lg:grid-cols-2"><div className="space-y-4 leading-8 text-primary-500"><h3 className="text-xl font-black text-primary-900">از برآورد تا تأیید شرایط اعزام</h3><p>برای درخواست غیرفوری شماره تماس بگذارید و وضعیت خودرو، محله و مقصد را بنویسید. در بزرگراه یا موقعیت پرخطر منتظر پاسخ فرم نمانید؛ ایمنی، راهنمایی عوامل امدادی و تماس مستقیم مقدم است.</p><p>خروجی برآوردگر، قیمت یا زمان تضمینی نیست. مبلغ، روش بارگیری و امکان دسترسی به محل را پیش از اعزام با تیم تأیید کنید.</p><Link href="/reviews/" className="inline-block min-h-11 py-2 font-bold text-accent-700 underline">پرسش‌ها و تجربه‌های کاربران</Link></div><LeadForm service="حمل با کفی (درون تهران)" title="برای حمل در تهران هماهنگ کنیم" lead="برای درخواست غیرفوری اطلاعات را ثبت کنید؛ اگر فوری است، مستقیم تماس بگیرید."/></div></Section>
      <Section title="پرسش‌های رایج اعزام در تهران" tone="soft"><FaqAccordion withSchema faqs={[
        {q:"آیا در هر محله شعبه دارید؟",a:"محدوده پوشش به معنی شعبه یا استقرار دائمی خودروبر در آن محله نیست. امکان و زمان اعزام با توجه به موقعیت، دسترسی و شرایط روز هماهنگ می‌شود."},
        {q:"برای خودرو در پارکینگ چه اطلاعاتی لازم است؟",a:"طبقه، ارتفاع و عرض ورودی، شیب رمپ و وضعیت حرکت خودرو را بگویید. انتخاب تجهیزات و روش انتقال پس از بررسی شرایط انجام می‌شود."},
        {q:"چرا زمان رسیدن برای همه تهران ثابت نیست؟",a:"جهت مسیر، ترافیک، دسترسی و محل ناوگان روی زمان اثر دارند. زمان برآوردی باید هنگام هماهنگی تأیید شود و تضمین یکسان برای همه مناطق نیست."},
      ]}/></Section>
      <CtaBand title="برای حمل خودرو در تهران، شرایط را با ما هماهنگ کنید" subtitle="موقعیت و وضعیت خودرو را بگویید تا روش حمل، مبلغ و زمان برآوردی بررسی شود."/>
    </>
  )
}
