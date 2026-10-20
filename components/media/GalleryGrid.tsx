"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react"
import { cn, faDigits } from "@/lib/utils"
import { SirvanImage } from "@/components/media/SirvanImage"
import { captionFor, galleryFilters, galleryPhotos, proofPhotos } from "@/content/gallery"

/**
 * گالری نمونه‌کارها + لایت‌باکس.
 * تنها بخش سمت کاربرِ این قابلیت همین کامپوننت است؛ بقیه‌ی صفحه سروری رندر می‌شود
 * تا متن و لینک‌ها برای خزنده‌ها قابل خواندن بماند.
 */
export function GalleryGrid({ compact = false }: { compact?: boolean }) {
  const [filterId, setFilterId] = useState("all")
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const touchStartX = useRef<number | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const lastTriggerId = useRef<string | null>(null)

  const active = galleryFilters.find((f) => f.id === filterId) ?? galleryFilters[0]
  const items = (compact ? proofPhotos : galleryPhotos).filter(
    (p) => active.id === "all" || active.categories.includes(p.category),
  )
  const current = openIndex === null ? null : (items[openIndex] ?? null)

  const close = useCallback(() => {
    setOpenIndex(null)
    const id = lastTriggerId.current
    if (id) window.setTimeout(() => document.getElementById(id)?.focus(), 0)
  }, [])

  const step = useCallback(
    (delta: number) => {
      setOpenIndex((i) => (i === null ? i : (i + delta + items.length) % items.length))
    },
    [items.length],
  )

  useEffect(() => {
    if (openIndex === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close()
        return
      }
      // در چیدمان راست‌به‌چپ، فلش راست یعنی تصویر قبلی
      if (e.key === "ArrowRight") {
        step(-1)
        return
      }
      if (e.key === "ArrowLeft") {
        step(1)
        return
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables =
          dialogRef.current.querySelectorAll<HTMLElement>("button, a[href]")
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener("keydown", onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeRef.current?.focus()
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [openIndex, close, step])

  return (
    <div>
      {!compact && <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر نوع خودرو">
        {galleryFilters.map((f) => {
          const isActive = f.id === filterId
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFilterId(f.id)
                setOpenIndex(null)
              }}
              aria-pressed={isActive}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-bold transition duration-300",
                isActive
                  ? "border-primary-900 bg-primary-900 text-white"
                  : "border-slate-200 bg-white text-primary-500 hover:border-primary-900 hover:text-primary-900",
              )}
            >
              {f.label}
            </button>
          )
        })}
      </div>}

      <ul className={compact ? "grid grid-cols-2 gap-3" : "mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"}>
        {items.map((photo, i) => (
          <li
            key={photo.id}
            className="group overflow-hidden rounded-2xl bg-white shadow-ambient transition duration-300 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
          >
            <button
              id={`${compact ? "home" : "gallery"}-item-${photo.id}`}
              type="button"
              onClick={() => {
                lastTriggerId.current = `${compact ? "home" : "gallery"}-item-${photo.id}`
                setOpenIndex(i)
              }}
              className="relative block w-full overflow-hidden text-right"
              style={{ aspectRatio: "4 / 3" }}
              aria-label={`بزرگ‌نمایی تصویر: ${photo.title}`}
            >
              <SirvanImage
                photo={photo}
                sizes={compact ? "(min-width: 768px) 25vw, 50vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
                className="h-full w-full"
                imgClassName="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
              />
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-primary-950/70 px-3 py-1.5 text-2xs font-bold text-white opacity-0 transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                بزرگ‌نمایی
              </span>
            </button>
            {compact ? <p className="px-3 py-2 text-sm font-bold">{photo.vehicleType}</p> : <div className="p-5">
              <p className="text-2xs font-bold text-accent-700">{photo.vehicleType}</p>
              <p className="mt-2 text-sm font-bold text-primary-900">{photo.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-primary-500">
                {captionFor(photo, "gallery")}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-primary-500">
                {photo.context}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {photo.relatedPages.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1.5 text-2xs font-bold text-primary-900 transition duration-300 hover:bg-accent-100"
                  >
                    {l.label}
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>}
          </li>
        ))}
      </ul>

      {current && openIndex !== null && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`نمایش بزرگ تصویر: ${current.title}`}
          className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-primary-950/95 backdrop-blur"
          onTouchStart={(e) => {
            touchStartX.current = e.changedTouches[0].clientX
          }}
          onTouchEnd={(e) => {
            const start = touchStartX.current
            touchStartX.current = null
            if (start === null) return
            const delta = e.changedTouches[0].clientX - start
            if (Math.abs(delta) < 48) return
            // کشیدن به راست = تصویر قبلی (منطق RTL)
            step(delta > 0 ? -1 : 1)
          }}
        >
          <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-8">
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-bold text-white transition duration-300 hover:bg-white/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              بستن
            </button>
            <p className="ltr-numbers text-sm text-white/60">
              {faDigits(String(openIndex + 1))} / {faDigits(String(items.length))}
            </p>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-12 md:px-16">
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="تصویر قبلی"
                className="absolute right-2 z-10 rounded-full bg-white/10 p-3 text-white transition duration-300 hover:bg-white/20 md:right-6"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
            <SirvanImage
              photo={current}
              sizes="(min-width: 1024px) 70vw, 100vw"
              className="max-h-full"
              imgClassName="max-h-[45vh] w-auto max-w-full rounded-2xl object-contain"
            />
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="تصویر بعدی"
                className="absolute left-2 z-10 rounded-full bg-white/10 p-3 text-white transition duration-300 hover:bg-white/20 md:left-6"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="mx-auto w-full max-w-content px-4 pb-8 pt-4 text-center md:px-8">
            <p className="text-2xs font-bold text-accent-500">{current.vehicleType}</p>
            <p className="mt-2 font-black text-white">{current.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              {captionFor(current, "gallery")}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {current.relatedPages.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-4 py-2 text-2xs font-bold text-white transition duration-300 hover:bg-white/20"
                >
                  {l.label}
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
