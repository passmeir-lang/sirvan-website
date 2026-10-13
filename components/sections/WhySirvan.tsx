import { Clock4, FileCheck2, HandCoins, Headset, ShieldCheck, Truck } from "lucide-react"
import { Section } from "@/components/shared/Section"

const REASONS = [
  {
    icon: Clock4,
    title: "واقعاً شبانه‌روزی",
    text: "نیمه‌شب یا تعطیلات، خطوط ما همیشه پاسخگو است و اعزام در تمام ساعات انجام می‌شود.",
  },
  {
    icon: HandCoins,
    title: "قیمت شفاف قبل از اعزام",
    text: "هزینه را پشت تلفن و پیش از حرکت اعلام می‌کنیم؛ در مقصد مبلغ غیرمنتظره‌ای در کار نیست.",
  },
  {
    icon: ShieldCheck,
    title: "مستندسازی و بیمه‌نامه بین‌شهری",
    text: "وضعیت خودرو پیش از بارگیری و هنگام تحویل ثبت می‌شود؛ برای حمل بین‌شهری بارنامه و بیمه‌نامه حمل صادر می‌شود.",
  },
  {
    icon: Truck,
    title: "ناوگان کفی مجهز",
    text: "حمل با کفی استاندارد و مهاربند تسمه‌ای — امن‌ترین روش برای خودروهای دنده اتوماتیک و لوکس.",
  },
  {
    icon: Headset,
    title: "همراهی تا پایان کار",
    text: "از لحظه تماس تا تحویل خودرو، یک کارشناس مشخص پاسخگوی شماست.",
  },
  {
    icon: FileCheck2,
    title: "مجوز و قرارداد رسمی",
    text: "فعالیت شفاف با مدارک رسمی — برخلاف امدادهای متفرقه و بدون هویت کنار جاده.",
  },
]

/** چرا سیروان — پاسخ به اصلی‌ترین نگرانی بازار: اعتماد */
export function WhySirvan() {
  return (
    <Section
      title="چرا خودروبر سیروان؟"
      lead="در بازاری که پر از امدادهای متفرقه و قیمت‌های غیرشفاف است، ما با شفافیت و مسئولیت‌پذیری کار می‌کنیم."
    >
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {REASONS.map((r) => {
          const Icon = r.icon
          return (
            <li
              key={r.title}
              className="glass-card rounded-xl border border-primary-900/10 bg-white p-6 shadow-ambient"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg">{r.title}</h3>
              <p className="mt-2 text-sm text-primary-500">{r.text}</p>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
