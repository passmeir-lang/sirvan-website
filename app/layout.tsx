import type { Metadata, Viewport } from "next"
import { EmergencyBanner } from "@/components/shared/EmergencyBanner"
import { Header } from "@/components/shared/Header"
import { Footer } from "@/components/shared/Footer"
import { StickyActionBar } from "@/components/shared/StickyActionBar"
import { JsonLd } from "@/components/seo/JsonLd"
import { localBusinessSchema, organizationSchema } from "@/lib/schema"
import { site } from "@/config/site"
import "./globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `کفی خودروبر تهران و بین‌شهری شبانه‌روزی | ${site.name}`,
    template: `%s | ${site.name}`,
  },
  description:
    "کفی خودروبر و حمل خودرو با کفی در تهران و مسیرهای بین‌شهری — حمل خودروی لوکس، صفر و تصادفی با بیمه حمل. امداد خودرو و یدک‌کش شبانه‌روزی، قیمت شفاف قبل از اعزام.",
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
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // فعال‌سازی env(safe-area-inset-*) در iOS برای نوار اقدام شناور
  viewportFit: "cover",
  // رنگ نوار مرورگر موبایل مطابق هویت برند
  themeColor: "#0E0F12",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="bg-white font-sans text-primary-900 antialiased">
        <JsonLd data={organizationSchema()} />
        <JsonLd data={localBusinessSchema()} />
        <EmergencyBanner />
        <Header />
        <main>{children}</main>
        <Footer />
        <StickyActionBar />
      </body>
    </html>
  )
}
