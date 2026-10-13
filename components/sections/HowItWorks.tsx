import { PhoneCall, Truck, ShieldCheck } from "lucide-react"
import { Section } from "@/components/shared/Section"
import { faDigits } from "@/lib/utils"

const STEPS = [
  {
    icon: PhoneCall,
    title: "تماس بگیرید",
    text: "کارشناس ما در چند ثانیه پاسخ می‌دهد، موقعیت و نوع خودرو را می‌پرسد و هزینه را شفاف اعلام می‌کند.",
  },
  {
    icon: Truck,
    title: "نزدیک‌ترین امدادگر اعزام می‌شود",
    text: "زمان دقیق رسیدن را همان لحظه اعلام می‌کنیم و تا رسیدن خودروبر، پشت خط کنار شما می‌مانیم.",
  },
  {
    icon: ShieldCheck,
    title: "تحویل امن",
    text: "خودرو با تجهیزات استاندارد مهار و وضعیتش در صورت‌جلسه ثبت می‌شود؛ در مسیر بین‌شهری بارنامه و بیمه‌نامه حمل هم صادر می‌شود.",
  },
]

/** سه قدم ساده — کاهش اضطراب کاربر اورژانسی */
export function HowItWorks() {
  return (
    <Section
      title="چطور کار می‌کنیم؟"
      lead="از تماس تا تحویل امن خودرو، فقط سه قدم فاصله دارید."
    >
      <ol className="grid gap-6 md:grid-cols-3">
        {STEPS.map((step, i) => {
          const Icon = step.icon
          return (
            <li
              key={step.title}
              className="relative glass-card rounded-xl border border-primary-900/10 bg-white p-6 shadow-ambient"
            >
              <span className="absolute -top-4 end-6 inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-900 font-display text-sm font-black text-accent-500">
                {faDigits(i + 1)}
              </span>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg">{step.title}</h3>
              <p className="mt-2 text-sm text-primary-500">{step.text}</p>
            </li>
          )
        })}
      </ol>
    </Section>
  )
}
