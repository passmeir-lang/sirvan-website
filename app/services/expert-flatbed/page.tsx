import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import Link from "next/link"
import { ArrowLeft, Check, X } from "lucide-react"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { CtaBand } from "@/components/shared/CtaBand"
import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"
import { JsonLd } from "@/components/seo/JsonLd"
import { serviceSchema } from "@/lib/schema"
import { PremiumServiceBadge } from "@/components/expert/badges"
import { InspectionTimeline } from "@/components/expert/InspectionTimeline"
import {
  ChecklistSummary,
  InspectionChecklist,
} from "@/components/expert/InspectionChecklist"
import {
  ExpertTeamGrid,
  ExpertTrustGrid,
  InspectionReportPreview,
} from "@/components/expert/ExpertTrust"
import {
  EXPERT_SERVICE_NAME,
  EXPERT_SERVICE_PATH,
  checklistItemCount,
  expertBenefits,
  expertComparisonRows,
  expertFaqs,
  expertLandings,
  landingHref,
  legalNotes,
  pricingFactors,
} from "@/content/expert"
import { PhotoFigure } from "@/components/media/PhotoFigure"
import { getPhoto } from "@/content/gallery"

const META_DESCRIPTION =
  "کارشناس خودرو و کفی خودروبر با هم به محل خرید می‌آیند: کارشناسی در محل، گزارش عکس‌دار و مکتوب، و سپس حمل ایمن با کفی. تهران و بین‌شهری."

export const metadata: Metadata = pageMetadata({
  title: "حمل خودرو همراه با کارشناس | کارشناسی در محل + کفی خودروبر",
  description: META_DESCRIPTION,
  path: EXPERT_SERVICE_PATH,
})

const affectsLabel: Record<"transport" | "inspection" | "both", string> = {
  transport: "حمل",
  inspection: "کارشناسی",
  both: "هر دو",
}

export default function ExpertFlatbedPage() {
  const expertPhoto = getPhoto("tahvil-sefr-namayandegi")

  return (
    <>
      <JsonLd
        data={serviceSchema({
          name: EXPERT_SERVICE_NAME,
          description: META_DESCRIPTION,
          path: EXPERT_SERVICE_PATH,
        })}
      />
      <Breadcrumbs
        items={[
          { name: "خدمات", href: "/services/" },
          { name: EXPERT_SERVICE_NAME, href: EXPERT_SERVICE_PATH },
        ]}
      />

      {/* هیرو */}
      <div className="mx-auto max-w-page px-4 pt-6 md:px-8">
        <PremiumServiceBadge />
        <h1 className="mt-4 text-3xl md:text-4xl">
          حمل خودرو همراه با کارشناس — پیش از اینکه امضا کنید
        </h1>
        <div className="mt-6 max-w-content space-y-4 text-primary-500">
          <p>
            خودرو را از نمایندگی، نمایشگاه، مزایده یا فروشنده‌ی شخصی خریده‌اید؛ اما تا
            وقتی یک نفر متخصص خودرو را ندیده باشد، فقط به روایت فروشنده اعتماد کرده‌اید.
            ما کارشناس و کفی را با هم می‌فرستیم.
          </p>
          <p>
            کارشناس در محل خودرو را بررسی می‌کند، ایرادها را با عکس مستند می‌کند و گزارش
            را همان لحظه برای شما می‌فرستد. تصمیم با شماست: اگر تأیید کنید، خودرو روی کفی
            می‌رود و تا مقصد می‌آید؛ اگر نه، خودرو حرکت نمی‌کند.
          </p>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <CallButton size="lg" showNumber />
          <WhatsAppButton size="lg" variant="soft" />
          <Link
            href="/estimate/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary-900/10 bg-white px-5 font-bold shadow-ambient transition hover:shadow-raised"
          >
            برآورد آنلاین حمل + کارشناسی
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <p className="mt-4 text-sm text-primary-500">
          چک‌لیست کارشناسی ما شامل{" "}
          <span className="ltr-numbers font-bold text-primary-900">
            {checklistItemCount}
          </span>{" "}
          بند است و همه‌ی آن در همین صفحه قابل مطالعه است.
        </p>
      </div>

      {/* مزایا */}
      {expertPhoto && (
        <div className="mx-auto max-w-page px-4 md:px-8">
          <PhotoFigure
            photo={expertPhoto}
            sizes="(min-width: 1024px) 900px, 100vw"
            ratio="16 / 9"
            className="max-w-4xl"
            context="service:expert-flatbed"
          />
        </div>
      )}

      <Section
        title="چرا این سرویس را ساختیم؟"
        lead="بیشتر اشتباه‌های گران، در فاصله‌ی چند دقیقه‌ای بین دیدن خودرو و امضا اتفاق می‌افتد."
      >
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {expertBenefits.map((benefit) => (
            <li
              key={benefit.title}
              className="rounded-2xl border border-primary-900/10 bg-white p-6 shadow-ambient"
            >
              <h3 className="text-lg font-black">{benefit.title}</h3>
              <p className="mt-2 text-sm text-primary-500">{benefit.description}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* مراحل کار */}
      <Section
        id="how-it-works"
        title="مرحله به مرحله چه اتفاقی می‌افتد؟"
        lead="دو مسیر موازی: کارشناسی و حمل. هیچ مرحله‌ای بدون تأیید شما جلو نمی‌رود."
        tone="soft"
      >
        <InspectionTimeline showTrackLabels />
      </Section>

      {/* چک‌لیست */}
      <Section
        id="checklist"
        title="دقیقاً چه چیزی را بررسی می‌کنیم؟"
        lead="چک‌لیست کامل کارشناسی ما را پیش از ثبت سفارش بخوانید — هیچ بندی مخفی نیست."
      >
        <div className="space-y-6">
          <ChecklistSummary />
          <InspectionChecklist />
        </div>
      </Section>

      {/* نمونه گزارش */}
      <Section
        title="گزارشی که تحویل می‌گیرید"
        lead="هر گزارش شماره‌ی یکتا دارد و به نام کارشناس مسئول ثبت می‌شود."
        tone="soft"
      >
        <InspectionReportPreview />
      </Section>

      {/* کارشناسان */}
      <Section title="کارشناسانی که اعزام می‌شوند">
        <ExpertTeamGrid />
      </Section>

      {/* اعتماد */}
      <Section title="چرا می‌توانید به این گزارش تکیه کنید؟" tone="soft">
        <ExpertTrustGrid />
      </Section>

      {/* تفاوت با حمل ساده */}
      <Section
        title="حمل ساده یا حمل همراه با کارشناس؟"
        lead="اگر خودرو را قبلاً دیده‌اید و فقط جابه‌جایی می‌خواهید، حمل ساده کافی است."
      >
        <div
          className="overflow-x-auto rounded-lg"
          tabIndex={0}
          role="region"
          aria-label="جدول مقایسه‌ی حمل ساده و حمل همراه با کارشناس (قابل پیمایش افقی)"
        >
          <table className="w-full min-w-[38rem] border-collapse text-right text-sm">
            <caption className="sr-only">
              مقایسه‌ی حمل ساده با کفی و حمل همراه با کارشناس
            </caption>
            <thead>
              <tr className="border-b border-primary-900/10">
                <th scope="col" className="p-3 font-black">
                  مورد
                </th>
                <th scope="col" className="p-3 font-black">
                  حمل ساده با کفی
                </th>
                <th scope="col" className="p-3 font-black text-accent-700">
                  همراه با کارشناس
                </th>
              </tr>
            </thead>
            <tbody>
              {expertComparisonRows.map((row) => (
                <tr key={row.label} className="border-b border-primary-900/5">
                  <th scope="row" className="p-3 text-right font-bold">
                    {row.label}
                  </th>
                  <td className="p-3 text-primary-500">{row.transportOnly}</td>
                  <td className="p-3">
                    <span className="flex items-start gap-2">
                      {row.decisive ? (
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-success-600"
                          aria-hidden="true"
                        />
                      ) : (
                        <X
                          className="mt-0.5 h-4 w-4 shrink-0 text-primary-400"
                          aria-hidden="true"
                        />
                      )}
                      <span className={row.decisive ? "font-bold" : "text-primary-500"}>
                        {row.withExpert}
                      </span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-primary-500">
          مقایسه‌ی کامل با یدک‌کش، امداد سیار، باتری و وینچ را در{" "}
          <Link href="/compare/" className="font-bold text-accent-700 hover:underline">
            مقایسه‌ی تعاملی خدمات
          </Link>{" "}
          ببینید.
        </p>
      </Section>

      {/* توضیح قیمت */}
      <Section
        id="pricing"
        title="قیمت چگونه حساب می‌شود؟"
        lead="هزینه‌ی حمل و کارمزد کارشناسی دو عدد جدا هستند و در فرم برآورد هم جداگانه نشان داده می‌شوند."
        tone="soft"
      >
        <ul className="grid gap-4 md:grid-cols-2">
          {pricingFactors.map((factor) => (
            <li
              key={factor.title}
              className="rounded-xl border border-primary-900/10 bg-white p-5 shadow-ambient"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-black">{factor.title}</h3>
                <span className="rounded-lg bg-surface px-2 py-1 text-2xs font-bold text-primary-500">
                  {affectsLabel[factor.affects]}
                </span>
              </div>
              <p className="mt-2 text-sm text-primary-500">{factor.description}</p>
            </li>
          ))}
        </ul>
        <div className="mt-8 rounded-xl border border-primary-900/10 bg-white p-6 shadow-ambient">
          <h3 className="font-black">محدودیت‌هایی که صریح اعلام می‌کنیم</h3>
          <ul className="mt-3 grid gap-2 text-sm text-primary-500">
            {legalNotes.map((note) => (
              <li key={note.slice(0, 24)} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-400"
                />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* لندینگ‌ها */}
      <Section
        title="خرید شما از کدام نوع است؟"
        lead="برای هر حالت، راهنمای جداگانه با چک‌لیست مختص همان وضعیت نوشته‌ایم."
      >
        <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {expertLandings.map((landing) => (
            <li key={landing.slug}>
              <Link
                href={landingHref(landing.slug)}
                className="flex h-full items-start gap-2 rounded-xl border border-primary-900/10 bg-white p-4 text-sm shadow-ambient transition hover:shadow-raised"
              >
                <ArrowLeft
                  className="mt-1 h-4 w-4 shrink-0 text-accent-700"
                  aria-hidden="true"
                />
                <span>
                  <span className="font-bold">{landing.title}</span>
                  <span className="mt-1 block text-primary-500">{landing.excerpt}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* سوالات متداول */}
      <Section id="faq" title="سوالات متداول درباره‌ی کارشناسی در محل" tone="soft">
        <div className="max-w-content">
          <FaqAccordion faqs={expertFaqs} withSchema />
        </div>
      </Section>

      <CtaBand
        title="پیش از تحویل خودرو، کارشناس را بفرستید"
        subtitle="زمان و محل را بگویید؛ کارشناس و کفی را با هم هماهنگ می‌کنیم."
      />
    </>
  )
}
