import { CallButton } from "@/components/shared/CallButton"
import { WhatsAppButton } from "@/components/shared/WhatsAppButton"

type CtaBandProps = {
  title?: string
  subtitle?: string
}

/** بلوک CTA پایانی — بعد از هر بخش اصلی تکرار می‌شود */
export function CtaBand({
  title = "همین حالا تماس بگیرید",
  subtitle = "موقعیت و وضعیت خودرو را بگویید تا روش حمل، مبلغ و زمان برآوردی بررسی شود.",
}: CtaBandProps) {
  return (
    <section className="glass-cta relative isolate overflow-hidden bg-primary-900">
      <div className="relative mx-auto flex max-w-page flex-col items-center gap-6 px-4 py-16 text-center md:px-8 md:py-20">
        <h2 className="text-2xl text-white md:text-4xl">{title}</h2>
        <p className="max-w-content text-white/70">{subtitle}</p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <CallButton size="lg" showNumber />
          <WhatsAppButton size="lg" variant="soft" />
        </div>
      </div>
    </section>
  )
}
