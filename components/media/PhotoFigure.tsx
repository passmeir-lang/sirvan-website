import { cn } from "@/lib/utils"
import { SirvanImage } from "@/components/media/SirvanImage"
import { captionFor } from "@/content/gallery"
import type { SirvanPhoto } from "@/content/gallery"

type Props = {
  photo: SirvanPhoto
  sizes?: string
  priority?: boolean
  /** اگر داده شود، تصویر در همین نسبت برش می‌خورد؛ در غیر این صورت نسبت اصلی حفظ می‌شود */
  ratio?: string
  /** جایگزین صریح زیرنویس — بر captions رجحان دارد */
  caption?: string
  /** کلید زیرنویس وابسته به بافت، مثلاً "segment:haml-khodro-lux" */
  context?: string
  tone?: "light" | "dark"
  className?: string
}

/** عکس + زیرنویس — الگوی استاندارد نمایش عکس داخل متن صفحات و مقالات */
export function PhotoFigure({
  photo,
  sizes = "(min-width: 1024px) 720px, 100vw",
  priority = false,
  ratio,
  caption,
  context,
  tone = "light",
  className,
}: Props) {
  return (
    <figure className={cn("my-8", className)}>
      <div
        className={cn(
          "overflow-hidden rounded-2xl shadow-ambient",
          tone === "dark" ? "bg-white/5" : "bg-surface",
        )}
        style={ratio ? { aspectRatio: ratio } : undefined}
      >
        <SirvanImage
          photo={photo}
          sizes={sizes}
          priority={priority}
          className="h-full w-full"
          imgClassName={
            ratio ? "h-full w-full object-cover" : "h-auto w-full object-cover"
          }
        />
      </div>
      <figcaption
        className={cn(
          "mt-3 text-sm leading-relaxed",
          tone === "dark" ? "text-white/60" : "text-primary-500",
        )}
      >
        {caption ?? captionFor(photo, context)}
      </figcaption>
    </figure>
  )
}
