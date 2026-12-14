import { cn } from "@/lib/utils"
import { photoFallbackSrc, photoSrcSet, type SirvanPhoto } from "@/content/gallery"

type Props = {
  photo: SirvanPhoto
  /** توصیف اندازه‌ی نمایش برای انتخاب درست نسخه در مرورگر */
  sizes: string
  /** فقط برای تصویر بالای صفحه‌ی اول (LCP) true شود */
  priority?: boolean
  /** کلاس روی تگ picture */
  className?: string
  /** کلاس روی تگ img */
  imgClassName?: string
  /** object-position for this slot; defaults to the photo's registered focalPoint */
  objectPosition?: string
}

/**
 * تگ تصویر پایه‌ی پروژه.
 *
 * چرا picture و نه next/image؟ در next.config.mjs گزینه‌ی images.unoptimized
 * فعال است (خروجی استاتیک روی Cloudflare Pages)، بنابراین next/image هیچ
 * بهینه‌سازی‌ای انجام نمی‌دهد. نسخه‌های AVIF/WebP/JPEG را خودمان در زمان بیلد
 * با scripts/optimize-images.mjs می‌سازیم و اینجا فقط سِرو می‌کنیم.
 */
export function SirvanImage({
  photo,
  sizes,
  priority = false,
  className,
  imgClassName,
  objectPosition,
}: Props) {
  return (
    <picture className={cn("block", className)}>
      <source type="image/avif" srcSet={photoSrcSet(photo, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={photoSrcSet(photo, "webp")} sizes={sizes} />
      <img
        src={photoFallbackSrc(photo)}
        srcSet={photoSrcSet(photo, "jpg")}
        sizes={sizes}
        alt={photo.alt}
        title={photo.title}
        width={photo.width}
        height={photo.height}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : "auto"}
        className={imgClassName}
        style={{ objectPosition: objectPosition ?? photo.focalPoint }}
      />
    </picture>
  )
}
