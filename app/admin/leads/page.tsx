import type { Metadata } from "next"
import { LeadsAdmin } from "@/components/admin/LeadsAdmin"
export const metadata: Metadata = {
  title: "آمار تماس و پیام | پنل سیروان",
  description: "پنل خصوصی کلیک تماس، واتساپ و درخواست‌های ثبت‌شده.",
  robots: { index: false, follow: false, noarchive: true },
}
export default function AdminLeadsPage() {
  return <LeadsAdmin />
}
