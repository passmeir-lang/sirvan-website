import Link from 'next/link'
import { ArrowLeft, Camera, MapPin } from 'lucide-react'
import { HomeHeading } from '@/components/sections/HomeHeading'
import { SirvanImage } from '@/components/media/SirvanImage'
import { captionFor, recentJobPhotos } from '@/content/gallery'
import { getService, serviceHref } from '@/content/services'

/**
 * «کارهای اخیر سیروان» — اثبات واقعی روی صفحهٔ اصلی (تم تیره).
 * فقط عکس‌های ثبت‌شدهٔ content/gallery.ts؛ محل فقط وقتی نمایش داده می‌شود که در دادهٔ عکس ثبت شده باشد.
 */
export function RecentJobs() {
  if (recentJobPhotos.length === 0) return null
  return (
    <section
      id='karhaye-akhir'
      aria-labelledby='karhaye-akhir-title'
      className='scroll-mt-24 bg-[#0A0A0C] px-4 py-10 text-white md:px-8 md:py-14'
    >
      <div className='mx-auto max-w-page'>
        <HomeHeading
          id='karhaye-akhir-title'
          title='کارهای اخیر سیروان'
          lead='شش نمونه از حمل‌های واقعی ناوگان سیروان؛ نوع خودرو و سرویس هر کار کنار عکس آمده است. محل فقط وقتی نوشته شده که در خود عکس پیداست؛ هویت مشتری و نشانی دقیق منتشر نمی‌شود.'
        />
        <ul className='mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {recentJobPhotos.map((photo) => {
            const service = getService(photo.services[0] ?? '')
            return (
              <li key={photo.id}>
                <figure className='flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151518]'>
                  <span className='block overflow-hidden' style={{ aspectRatio: '4 / 3' }}>
                    <SirvanImage
                      photo={photo}
                      sizes='(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'
                      className='h-full w-full'
                      imgClassName='h-full w-full object-cover'
                    />
                  </span>
                  <figcaption className='flex flex-1 flex-col gap-3 p-4'>
                    <span className='flex flex-wrap gap-2 text-xs font-bold'>
                      <span className='rounded-full border border-accent-500/40 px-3 py-1 text-accent-500'>{photo.vehicleType}</span>
                      {photo.area && (
                        <span className='inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#D4D4D8]'>
                          <MapPin className='h-3.5 w-3.5' aria-hidden='true' />
                          {photo.area}
                        </span>
                      )}
                    </span>
                    <span className='text-sm leading-7 text-[#A1A1AA]'>{captionFor(photo, 'recent')}</span>
                    {service && (
                      <Link
                        href={serviceHref(service)}
                        className='mt-auto inline-flex min-h-11 items-center gap-1 text-sm font-bold text-white transition-colors hover:text-accent-500'
                      >
                        سرویس: {service.title}
                        <ArrowLeft className='h-4 w-4' aria-hidden='true' />
                      </Link>
                    )}
                  </figcaption>
                </figure>
              </li>
            )
          })}
        </ul>
        <div className='mt-6'>
          <Link href='/gallery/' className='inline-flex min-h-11 items-center gap-2 font-bold text-accent-500 underline underline-offset-4'>
            <Camera className='h-4 w-4' aria-hidden='true' />
            همهٔ نمونه‌های حمل در گالری
          </Link>
        </div>
      </div>
    </section>
  )
}
