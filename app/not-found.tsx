import Link from "next/link"
import type { Metadata } from "next"
import { CallButton } from "@/components/shared/CallButton"

export const metadata: Metadata = {
  title: { absolute: "صفحه پیدا نشد (۴۰۴) | خودروبر سیروان" },
  robots: { index: false, follow: true },
}

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-page flex-col items-center gap-6 px-4 py-24 text-center md:px-8">
      <p className="text-6xl font-black text-accent-700">۴۰۴</p>
      <h1 className="text-2xl md:text-3xl">این صفحه پیدا نشد</h1>
      <p className="max-w-md text-primary-500">
        اگر خودروی شما خراب شده و برای کمک آمده‌اید، معطل نشوید — همین حالا تماس بگیرید.
      </p>
      <CallButton size="lg" showNumber />
      <Link
        href="/"
        className="font-bold text-accent-700 underline-offset-4 hover:underline"
      >
        بازگشت به صفحه اصلی
      </Link>
    </div>
  )
}
