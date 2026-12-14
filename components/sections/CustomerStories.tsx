import Link from 'next/link'
import { GalleryGrid } from '@/components/media/GalleryGrid'
import { CommentSection } from '@/components/comments/CommentSection'

/** Only registered fleet photos and moderated user submissions; no seeded testimonials. */
export function CustomerStories() {
  return <section id="nemoone-haml" className="home-stories border-y border-primary-900/10 bg-surface py-12 md:py-16">
    <div className="mx-auto max-w-page px-4 md:px-8">
      <h2 className="text-2xl md:text-3xl">تصاویر حمل، تجربه‌های شما</h2>
      <p className="mt-3 text-sm leading-7 text-primary-500">چند قاب از گالری سیروان و دیدگاه‌هایی که کاربران با ما به اشتراک گذاشته‌اند.</p>
      <div className="mt-6 grid items-start gap-6 md:grid-cols-2 md:gap-8">
        <div className="min-w-0"><GalleryGrid compact/><Link href="/gallery/" className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-accent-700 underline">همه تصاویر حمل خودرو</Link></div>
        <div className="min-w-0 rounded-2xl border border-primary-900/10 bg-white p-5 md:p-6"><CommentSection target="experience" title="از زبان کاربران" compact/></div>
      </div>
    </div>
  </section>
}
