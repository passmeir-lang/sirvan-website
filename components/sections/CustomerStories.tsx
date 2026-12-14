import Link from 'next/link'
import { GalleryGrid } from '@/components/media/GalleryGrid'
import { CommentSection } from '@/components/comments/CommentSection'
import { HomeHeading } from '@/components/sections/HomeHeading'

/** Only registered fleet photos and moderated user submissions; no seeded testimonials. Dark section, light content cards for contrast. */
export function CustomerStories() {
  return <section id="nemoone-haml" aria-labelledby="nemoone-haml-title" className="home-stories bg-[#0A0A0C] px-4 pb-10 pt-4 text-white md:px-8 md:pb-14">
    <div className="mx-auto max-w-page">
      <HomeHeading id="nemoone-haml-title" title="تصاویر حمل، تجربه‌های شما" lead="چند قاب از گالری سیروان و دیدگاه‌هایی که کاربران با ما به اشتراک گذاشته‌اند."/>
      <div className="mt-6 grid items-start gap-6 md:grid-cols-2 md:gap-8">
        <div className="min-w-0 text-primary-900"><GalleryGrid compact/><Link href="/gallery/" className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-accent-500 underline">همه تصاویر حمل خودرو</Link></div>
        <div className="min-w-0 rounded-2xl border border-white/10 bg-white p-5 text-primary-900 md:p-6"><CommentSection target="experience" title="از زبان کاربران" compact/></div>
      </div>
    </div>
  </section>
}
