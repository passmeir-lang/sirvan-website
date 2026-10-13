import type { Metadata } from "next"
import { NotificationSettingsAdmin } from "@/components/admin/NotificationSettingsAdmin"
export const metadata: Metadata = { title: "تنظیمات اعلان | پنل سیروان", description: "تنظیمات خصوصی مقصدهای ایمیل و تلگرام.", robots: { index: false, follow: false, noarchive: true } }
export default function NotificationSettingsPage() { return <NotificationSettingsAdmin /> }
