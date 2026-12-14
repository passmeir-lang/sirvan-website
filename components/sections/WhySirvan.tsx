import { Car, Headset, ShieldCheck, Zap } from 'lucide-react'
import { HomeHeading } from '@/components/sections/HomeHeading'
import { cn } from '@/lib/utils'

const REASONS = [
  { icon: Zap, title: 'اعزام سریع در سراسر تهران' },
  { icon: ShieldCheck, title: 'حمل ایمن با بیمه‌نامه' },
  { icon: Car, title: 'ناوگان مجهز و مدرن' },
  { icon: Headset, title: 'پشتیبانی ۲۴ ساعته' },
]

/**
 * Compact dark 2x2 card from the mockup: four equal cells, each with only a centered amber
 * line icon and a short centered title. The longer explanations moved to the light
 * sections below (service list lead, flatbed safety list, how-it-works steps).
 */
export function WhySirvan() {
  return (
    <section
      aria-labelledby='why-sirvan-title'
      className='bg-[#0A0A0C] px-4 pb-6 pt-8 text-white md:px-8 md:pb-10 md:pt-12'
    >
      <div className='mx-auto max-w-page'>
        <HomeHeading id='why-sirvan-title' title='چرا سیروان؟' />
        <ul
          data-why-grid
          className='mt-5 grid grid-cols-[repeat(2,minmax(0,1fr))] items-stretch overflow-hidden rounded-2xl border border-white/10 bg-[#141417] lg:grid-cols-[repeat(4,minmax(0,1fr))]'
        >
          {REASONS.map((r, i) => {
            const Icon = r.icon
            return (
              <li
                key={r.title}
                className={cn(
                  'flex h-full min-w-0 flex-col items-center justify-center gap-3 px-3 py-5 text-center md:py-7',
                  i % 2 === 1 && 'border-s border-white/10',
                  i >= 2 && 'border-t border-white/10 lg:border-t-0',
                  i === 2 && 'lg:border-s',
                )}
              >
                <Icon className='h-8 w-8 text-accent-500' strokeWidth={1.5} aria-hidden='true' />
                <h3 className='text-balance text-sm font-bold leading-6 text-white md:text-base'>{r.title}</h3>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
