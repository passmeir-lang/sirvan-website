import { PhoneCall, Truck, ShieldCheck } from "lucide-react"
import { HomeHeading } from "@/components/sections/HomeHeading"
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
    text: "خودرو با تجهیزات استاندارد مهار و وضعیتش در صورتجلسه ثبت می‌شود؛ در مسیر بین‌شهری بارنامه و بیمه‌نامه حمل هم صادر می‌شود.",
  },
]

/** سه قدم ساده — کاهش اضطراب کاربر اورژانسی (تم تیرهٔ صفحهٔ اصلی) */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works-title" className="bg-[#0A0A0C] px-4 py-10 text-white md:px-8 md:py-14">
      <div className="mx-auto max-w-page">
        <HomeHeading
          id="how-it-works-title"
          title="چطور کار می‌کنیم؟"
          lead="از تماس تا تحویل امن خودرو، فقط سه قدم فاصله دارید."
        />
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => {
            const Icon = step.icon
            return (
              <li key={step.title} className="relative rounded-2xl border border-white/10 bg-[#151518] p-5 md:p-6">
                <span className="absolute -top-4 end-5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-accent-500/50 bg-[#0A0A0C] font-display text-sm font-black text-accent-500">
                  {faDigits(i + 1)}
                </span>
                <Icon className="h-7 w-7 text-accent-500" strokeWidth={1.5} aria-hidden="true" />
                <h3 className="mt-4 text-lg font-bold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-7 text-[#A1A1AA]">{step.text}</p>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
