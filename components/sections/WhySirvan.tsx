import { Car, Headset, ShieldCheck, Zap } from 'lucide-react'
import { HomeHeading } from '@/components/sections/HomeHeading'
import { cn } from '@/lib/utils'

const REASONS = [
  {
    icon: Zap,
    title: 'اعزام سریع در سراسر تهران',
    text: 'شبانه‌روزی و در تعطیلات؛ نزدیک‌ترین کفی آزاد به محل شما اعزام می‌شود.',
  },
  {
    icon: ShieldCheck,
    title: 'حمل ایمن با بیمه‌نامه و بارنامه',
    text: 'وضعیت خودرو پیش از بارگیری ثبت می‌شود؛ برای حمل بین‌شهری بارنامه و بیمه‌نامه حمل صادر می‌شود.',
  },
  {
    icon: Car,
    title: 'ناوگان مجهز و مدرن',
    text: 'کفی استاندارد با مهاربند تسمه‌ای؛ مناسب خودروهای دنده اتوماتیک، برقی و لوکس.',
  },
  {
    icon: Headset,
    title: 'پشتیبانی ۲۴ ساعته',
    text: 'قیمت پیش از اعزام اعلام می‌شود و از تماس تا تحویل، یک کارشناس مشخص پاسخگوی شماست.',
  },
]

/** چرا سیروان — کارت ۲×۲ تیره با خطوط جداکنندهٔ ظریف و آیکن‌های خطی کهربایی */
export function WhySirvan() {
  return (
    <section aria-labelledby='why-sirvan-title' className='bg-[#0A0A0C] px-4 py-10 text-white md:px-8 md:py-14'>
      <div className='mx-auto max-w-page'>
        <HomeHeading
          id='why-sirvan-title'
          title='چرا سیروان؟'
          lead='در بازاری پر از امدادهای متفرقه و قیمت‌های غیرشفاف، ما با شفافیت و مسئولیت‌پذیری کار می‌کنیم.'
        />
        <ul className='mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-white/10 bg-[#151518] lg:grid-cols-4'>
          {REASONS.map((r, i) => {
            const Icon = r.icon
            return (
              <li
                key={r.title}
                className={cn(
                  'flex min-w-0 flex-col gap-2 p-4 md:p-6',
                  i % 2 === 1 && 'border-s border-white/10',
                  i >= 2 && 'border-t border-white/10 lg:border-t-0',
                  i === 2 && 'lg:border-s',
                )}
              >
                <Icon className='h-7 w-7 text-accent-500' strokeWidth={1.5} aria-hidden='true' />
                <h3 className='text-sm font-bold leading-6 text-white md:text-base'>{r.title}</h3>
                <p className='text-xs leading-6 text-[#A1A1AA] md:text-sm md:leading-7'>{r.text}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
