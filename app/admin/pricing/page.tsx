import type { Metadata } from "next"
import { PricingAdmin } from "@/components/admin/PricingAdmin"

export const metadata: Metadata = {
  title: "پنل مدیریت قیمت",
  description: "مدیریت تعرفه‌ها، شهرها، بیمه، بارنامه و ضرایب خودروبر سیروان.",
  robots: { index: false, follow: false },
}

export default function AdminPricingPage() {
  return <PricingAdmin />
}
