import type { Metadata } from "next"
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
    default: `${site.name} | امداد خودرو و حمل خودرو شبانه‌روزی تهران`,
    template: `%s | ${site.name}`,
  },
  description:
    "امداد خودرو، یدک‌کش و خودروبر کفی در تهران و حمل خودرو بین‌شهری به سراسر کشور. شبانه‌روزی، با بیمه حمل و قیمت شفاف قبل از اعزام.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: site.name,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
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
