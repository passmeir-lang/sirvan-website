import type { Metadata } from "next"
import { preload } from "react-dom"
import { EmergencyBanner } from "@/components/shared/EmergencyBanner"
import { Header } from "@/components/shared/Header"
import { Footer } from "@/components/shared/Footer"
import { StickyActionBar } from "@/components/shared/StickyActionBar"
import { SourceTracker } from "@/components/shared/SourceTracker"
import { JsonLd } from "@/components/seo/JsonLd"
import { localBusinessSchema, organizationSchema, webSiteSchema } from "@/lib/schema"
import { site } from "@/config/site"
import "./globals.css"
import { OG_IMAGE_HEIGHT, OG_IMAGE_PATH, OG_IMAGE_WIDTH } from "@/content/gallery"

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `کفی خودروبر تهران و بین‌شهری شبانه‌روزی | ${site.name}`,
    template: `%s | ${site.name}`,
  },
  description:
    "کفی خودروبر، یدک‌کش و امداد خودرو شبانه‌روزی در تهران؛ حمل خودروی لوکس، صفر و تصادفی و حمل بین‌شهری با بارنامه و بیمه‌نامه. برآورد آنلاین قیمت.",
  keywords: [
    "کفی خودروبر",
    "خودروبر کفی",
    "کفی حمل خودرو",
    "حمل خودرو با کفی",
    "کفی خودرو تهران",
    "کفی خودرو بین شهری",
    "کفی خودرو شبانه روزی",
    "حمل خودرو لوکس",
    "حمل خودرو صفر",
    "حمل خودرو تصادفی",
    "امداد خودرو تهران",
    "یدک کش شبانه روزی",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: site.name,
    // تصویر پیش‌فرض اشتراک‌گذاری — برشی ۱۲۰۰×۶۳۰ از یک عکس واقعی حمل، نه لوگو
    images: [
      {
        url: OG_IMAGE_PATH,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: "خودروی شاسی‌بلند سفید روی کفی خودروبر سیروان",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // فونت تیترها (Estedad) عنصر LCP صفحه‌ی اصلی را رنگ می‌کند؛ پیش‌بارگذاری آن
  // زمان swap را کوتاه می‌کند. فونت متن (Vazirmatn) عمداً preload نمی‌شود تا پهنای باند
  // اولیه‌ی موبایل صرف دو فایل هم‌زمان نشود.
  preload("/fonts/Estedad[wght].woff2", {
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  })
  return (
    <html lang="fa" dir="rtl">
      <body className="bg-white font-sans text-primary-900 antialiased">
        <JsonLd data={organizationSchema()} />
        <JsonLd data={localBusinessSchema()} />
        <JsonLd data={webSiteSchema()} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:right-3 focus:top-3 focus:z-[70] focus:rounded-full focus:bg-accent-500 focus:px-5 focus:py-3 focus:font-black focus:text-primary-900"
        >
          پرش به محتوای اصلی
        </a>
        <EmergencyBanner />
        <Header />
        <main id="main-content" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
        <Footer />
        <StickyActionBar />
        {/* رهگیری منبع مشتری و کلیک تماس — درون‌دامنه، بدون ابزار خارجی */}
        <SourceTracker />
      </body>
    </html>
  )
}
