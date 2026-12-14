import Image from "next/image"
import { cn } from "@/lib/utils"

/**
 * لوگوی خودروبر سیروان — بازطراحی ضدبرش (نتیجه ممیزی هدر):
 *
 * ۱) آیکون SVG اکنون width/height صریح دارد؛ بنابراین نسبت تصویر ذاتی در همه
 *    مرورگرها حفظ می‌شود و «w-auto» دیگر به عرض نامعتبر و برشِ
 *    overflow:hidden پیش‌فرض SVG منجر نمی‌شود.
 * ۲) وردمارک از <text> داخل SVG (که به نام فونت «Estedad/Vazirmatn» تکیه داشت —
 *    نام‌هایی که next/font هرگز با همین نام ثبت نمی‌کند — و با فروریختن به Tahoma
 *    از کادر بیرون می‌زد) به متن واقعی HTML منتقل شد: بدون برش، RTL بومی،
 *    رندر برداری/رتینا با فونت‌های اصلی سایت.
 * ۳) پشتیبانی اختیاری از فایل لوگو (SVG/PNG/WebP) با object-contain — کانتینر
 *    خودکار با ابعاد تصویر تطبیق می‌یابد و هرگز کراپ نمی‌کند.
 *
 * روی زمینه تیره استفاده شود.
 */

/** آیکون کامیون کفی + سواری — لاین‌آرت مطابق کارت ویزیت */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 68 48"
      width={68}
      height={48}
      aria-hidden="true"
      className={cn("shrink-0 overflow-visible", className)}
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* کابین کامیون */}
        <path d="M6 34v-9c0-1.5 1-2.5 2.5-2.5H15l4-6h8v17.5" />
        <path d="M15 22.5V34" />
        {/* سطح کفی */}
        <path d="M27 31.5 62 26.5" />
        <path d="M27 34h37" />
        {/* خودروی سواری روی کفی */}
        <path d="M38 29.5c2-3.5 5-5.5 9-5.5 3 0 5.5 1 7.5 3l4 2" />
        {/* چرخ‌ها */}
        <circle cx="14" cy="38" r="3.5" />
        <circle cx="32" cy="38" r="3.5" />
        <circle cx="52" cy="38" r="3.5" />
      </g>
    </svg>
  )
}

export function Logo({
  className,
  src,
}: {
  className?: string
  /** مسیر اختیاری فایل لوگو (SVG/PNG/WebP) — جایگزین لوگوی برداری درون‌خطی */
  src?: string
}) {
  if (src) {
    return (
      <span className={cn("inline-flex h-9 items-center md:h-10", className)}>
        {/* فایل لوگو: object-contain = هرگز برش نمی‌خورد، نسبت تصویر حفظ می‌شود */}
        <Image
          src={src}
          alt="خودروبر سیروان"
          width={160}
          height={40}
          unoptimized
          className="h-full w-auto max-w-none object-contain"
        />
      </span>
    )
  }

  return (
    <span
      role="img"
      aria-label="خودروبر سیروان"
      className={cn("inline-flex select-none items-center gap-2.5", className)}
    >
      {/* وردمارک — متن واقعی با فونت‌های بارگذاری‌شده سایت (در RTL سمت راست) */}
      <span className="flex flex-col items-start">
        <span className="font-display text-lg font-black leading-none text-accent-500 md:text-xl">
          سیروان
        </span>
        <span className="mt-1 text-2xs font-medium leading-none text-white/80">
          خودروبر
        </span>
      </span>
      <LogoMark className="h-8 w-auto text-white md:h-9" />
    </span>
  )
}
