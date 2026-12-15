"use client"

import { useState } from "react"
import { ArrowRight, RotateCcw, Sparkles } from "lucide-react"

import type { EstimatorServiceId } from "@/lib/comparison"
import { usePricingConfig } from "@/lib/use-pricing-config"
import { findService } from "@/pricing/services"

type QuestionId =
  | "starts"
  | "automatic"
  | "luxury"
  | "electric"
  | "lowClearance"
  | "accident"
  | "lockedWheels"
  | "offroad"
  | "longDistance"
  | "dealer"

export type AdvisorResult = {
  serviceId: EstimatorServiceId
  reason: string
}

/** منطق توصیه — امن‌ترین سرویس بر اساس پاسخ‌ها، با دلیل فنی و صادقانه */
export function adviseService(a: Partial<Record<QuestionId, boolean>>): AdvisorResult {
  if (a.offroad) {
    return {
      serviceId: "winch",
      reason:
        "وقتی خودرو در گل، برف یا کانال گیر کرده، ابتدا باید با وینچ و تجهیزات رهاسازی به‌صورت کنترل‌شده خارج شود؛ کشیدن با سیم‌بکسل معمولی به شاسی و جلوبندی آسیب می‌زند. در صورت نیاز، ادامه مسیر با کفی انجام می‌شود.",
    }
  }
  if (a.accident || a.lockedWheels) {
    return {
      serviceId: "kafi",
      reason:
        "خودروی تصادفی یا با چرخ قفل‌شده نباید روی زمین کشیده شود. کفی هیدرولیک خودرو را کامل از زمین جدا می‌کند و از آسیب بیشتر به بدنه، جلوبندی و سیستم انتقال قدرت جلوگیری می‌کند.",
    }
  }
  if (a.electric) {
    return {
      serviceId: "kafi",
      reason:
        "در خودروهای برقی و هیبریدی، چرخش چرخ‌ها حتی در حالت خاموش می‌تواند به موتور الکتریکی و باتری آسیب بزند. روش توصیه‌شده در دفترچه بیشتر این خودروها، حمل کامل روی کفی است.",
    }
  }
  if (a.starts === false && a.automatic) {
    return {
      serviceId: "kafi",
      reason:
        "خودروی اتوماتیک خاموش را نمی‌توان با چرخ‌های روی زمین بکسل کرد؛ چون پمپ روغن گیربکس کار نمی‌کند و گیربکس آسیب می‌بیند. کفی خودروبر خودرو را کامل از زمین جدا حمل می‌کند.",
    }
  }
  if (a.lowClearance) {
    return {
      serviceId: "kafi",
      reason:
        "برای خودروی کم‌ارتفاع، کفی با زاویه کم و رمپ بلند بارگیری می‌کند تا سپر جلو و کف خودرو کوچک‌ترین تماسی با زمین نداشته باشد. یدک‌کش معمولی برای این خودروها ریسک بالایی دارد.",
    }
  }
  if (a.luxury || a.dealer) {
    return {
      serviceId: a.longDistance ? "intercity" : "kafi",
      reason:
        "برای خودروی لوکس، صفر یا تحویل به نمایندگی، حمل روی کفی با مهار چندنقطه‌ای و تسمه پهن تنها روشی است که کیلومتر کارکرد اضافه نمی‌اندازد و بدنه و جلوبندی را کاملاً بدون تماس با جاده نگه می‌دارد.",
    }
  }
  if (a.longDistance) {
    return {
      serviceId: "intercity",
      reason:
        "در مسیرهای طولانی، بکسل کردن باعث فرسایش لاستیک، گیربکس و جلوبندی می‌شود. حمل بین‌شهری روی کفی با بارنامه و بیمه حمل، هم ایمن‌تر است و هم خودرو بدون کیلومتر اضافه تحویل می‌شود.",
    }
  }
  if (a.starts === false) {
    return {
      serviceId: "emdad",
      reason:
        "وقتی خودرو فقط روشن نمی‌شود، در بسیاری از موارد مشکل از باتری یا سوخت‌رسانی است و در همان محل رفع می‌شود — بدون هزینه حمل. اگر قابل رفع نبود، همان لحظه کفی اعزام می‌کنیم.",
    }
  }
  return {
    serviceId: "kafi",
    reason:
      "برای جابه‌جایی مطمئن و بدون ریسک، کفی خودروبر انتخاب امن‌تر است؛ خودرو کامل از زمین جدا می‌شود و هیچ فشاری به گیربکس و جلوبندی وارد نمی‌شود. اگر فقط جابه‌جایی کوتاه می‌خواهید، یدک‌کش هم گزینه اقتصادی‌تری است.",
  }
}

export type AdvisorProps = {
  onRecommend: (result: AdvisorResult) => void
}

const SITUATION_BUTTON_CLASS =
  "min-h-12 w-full rounded-xl border border-primary-900/12 bg-white px-3.5 py-2.5 text-start text-xs sm:text-sm font-bold text-primary-900 transition hover:border-accent-500 hover:bg-accent-100/40 active:scale-[0.99]"

/**
 * تریاژ هوشمند یک‌لمسی — کاربر وضعیت خودرو را با یک لمس انتخاب می‌کند و
 * امن‌ترین سرویس با دلیل فنی و صادقانه بلافاصله نمایش داده می‌شود.
 */
export function Advisor({ onRecommend }: AdvisorProps) {
  const config = usePricingConfig()
  const [result, setResult] = useState<AdvisorResult | null>(null)

  if (result) {
    const model = findService(config.services, result.serviceId)
    return (
      <div
        className="animate-step-in rounded-2xl border border-success-600/30 bg-success-100/50 p-4"
        role="status"
        aria-live="polite"
      >
        <p className="flex items-center gap-1.5 text-xs font-bold text-success-800">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          سرویس پیشنهادی برای شرایط شما
        </p>
        <h3 className="mt-2 text-base font-black text-primary-900">
          {model?.title ?? "سرویس پیشنهادی"}
        </h3>
        <p className="mt-1.5 text-xs sm:text-sm leading-6 text-primary-700">{result.reason}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onRecommend(result)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-500 px-5 text-xs sm:text-sm font-black text-[#0A0A0C] transition hover:bg-accent-600"
          >
            انتخاب همین سرویس
            <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setResult(null)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-primary-500 hover:text-primary-900"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            تغییر وضعیت
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-step-in rounded-2xl border border-primary-900/10 bg-surface p-4">
      <h3 className="text-sm font-black text-primary-900 sm:text-base">
        وضعیت خودروی شما کدام است؟
      </h3>
      <div className="mt-3 grid gap-2">
        <button
          type="button"
          onClick={() => setResult(adviseService({ starts: false, automatic: true }))}
          className={SITUATION_BUTTON_CLASS}
        >
          خودرو اتوماتیک یا برقی است و روشن نمی‌شود
        </button>
        <button
          type="button"
          onClick={() => setResult(adviseService({ accident: true, lockedWheels: true }))}
          className={SITUATION_BUTTON_CLASS}
        >
          تصادف کرده یا چرخ / فرمان قفل شده است
        </button>
        <button
          type="button"
          onClick={() => setResult(adviseService({ offroad: true }))}
          className={SITUATION_BUTTON_CLASS}
        >
          در گل، برف، جدول یا رمپ گیر کرده است
        </button>
        <button
          type="button"
          onClick={() => setResult(adviseService({ starts: false }))}
          className={SITUATION_BUTTON_CLASS}
        >
          فقط استارت نمی‌خورد (مشکل باتری یا برق در محل)
        </button>
        <button
          type="button"
          onClick={() => setResult(adviseService({ luxury: true, longDistance: true }))}
          className={SITUATION_BUTTON_CLASS}
        >
          خودروی صفر، لوکس یا جابه‌جایی به شهر دیگر
        </button>
      </div>
    </div>
  )
}

export default Advisor
