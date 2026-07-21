import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Hero } from "@/components/sections/Hero"
import { ServicesGrid } from "@/components/sections/ServicesGrid"
import { HowItWorks } from "@/components/sections/HowItWorks"
import { WhySirvan } from "@/components/sections/WhySirvan"
import { CoverageSection } from "@/components/sections/CoverageSection"
import { CtaBand } from "@/components/shared/CtaBand"
import { Section } from "@/components/shared/Section"
import { FaqAccordion } from "@/components/shared/FaqAccordion"
import { routes } from "@/content/routes"
import { posts } from "@/content/blog"
import { generalFaqs } from "@/content/faq"

export default function HomePage() {
  return (
    <>
      <Hero />
      <ServicesGrid />
      <HowItWorks />
      <WhySirvan />
      <CoverageSection />
      <Section
        title="حمل خودرو بین‌شهری"
        lead="از تهران به تمام مراکز استان و شهرستان‌ها — با بارنامه رسمی، بیمه حمل و قیمت قطعی قبل از حرکت."
      >
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {routes.map((r) => (
            <li key={r.slug}>
              <Link
                href={`/routes/${r.slug}/`}
                className="flex h-full flex-col gap-1 rounded-xl border border-primary-900/10 p-4 transition-shadow hover:shadow-ambient"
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
        lead="راهنماهای کاربردی برای رانندگان — از خرابی در جاده تا حمل امن خودروی لوکس."
      >
        <ul className="grid gap-6 md:grid-cols-3">
          {posts.slice(0, 3).map((p) => (
            <li key={p.slug}>
              <Link
                href={`/blog/${p.slug}/`}
                className="flex h-full flex-col gap-3 rounded-xl border border-primary-900/10 p-6 transition-shadow hover:shadow-ambient"
              >
                <span className="text-xs font-bold text-accent-600">{p.cluster}</span>
                <h3 className="text-lg">{p.title}</h3>
                <p className="text-sm text-primary-500">{p.excerpt}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <CtaBand />
    </>
  )
}
