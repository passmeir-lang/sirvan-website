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

const QUESTIONS: Array<{ id: QuestionId; text: string; hint?: string }> = [
  { id: "starts", text: "خودرو روشن می‌شود و حرکت می‌کند؟" },
  { id: "offroad", text: "خودرو در گل، برف، کانال یا خارج از جاده گیر کرده؟" },
  { id: "accident", text: "خودرو تصادف کرده یا آسیب بدنه جدی دارد؟" },
  {
    id: "lockedWheels",
    text: "چرخ‌ها قفل شده یا فرمان قفل است؟",
    hint: "مثلاً ترمز دستی گیر کرده یا دنده پارک آزاد نمی‌شود",
  },
  { id: "automatic", text: "گیربکس اتوماتیک است؟" },
  { id: "electric", text: "خودرو برقی یا هیبریدی است؟" },
  {
    id: "lowClearance",
    text: "ارتفاع خودرو از زمین کم است؟",
    hint: "اسپرتی، کیت بدنه، کف‌خواب",
  },
  { id: "luxury", text: "خودرو لوکس، کلاسیک یا کم‌یاب است؟" },
  { id: "longDistance", text: "جابه‌جایی بین‌شهری یا مسافت طولانی است؟" },
  {
    id: "dealer",
    text: "تحویل به نمایندگی یا خریدار است؟",
    hint: "خودروی صفر یا فروخته‌شده",
  },
]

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

/**
 * راهنمای هوشمند انتخاب سرویس — چند سوال کوتاه بله/خیر، سپس توصیه
 * امن‌ترین سرویس با دلیل فنی و اعتمادساز.
 */
export function Advisor({ onRecommend }: AdvisorProps) {
  const config = usePricingConfig()
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Partial<Record<QuestionId, boolean>>>({})
  const [result, setResult] = useState<AdvisorResult | null>(null)

  function answer(value: boolean) {
    const q = QUESTIONS[index]
    const next = { ...answers, [q.id]: value }
    setAnswers(next)
    if (index + 1 >= QUESTIONS.length) {
      setResult(adviseService(next))
    } else {
      setIndex(index + 1)
    }
  }

  function reset() {
    setIndex(0)
    setAnswers({})
    setResult(null)
  }

  if (result) {
    const model = findService(config.services, result.serviceId)
    return (
      <div className="animate-step-in rounded-3xl border border-success-600/30 bg-primary-800 p-5">
        <p className="flex items-center gap-2 text-xs font-bold text-success-100">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          سرویس پیشنهادی برای شرایط شما
        </p>
        <h3 className="mt-2 text-lg font-black text-surface">
          {model?.title ?? "سرویس پیشنهادی"}
        </h3>
        <p className="mt-2 text-sm leading-7 text-primary-300">{result.reason}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onRecommend(result)}
            className="flex min-h-12 items-center gap-2 rounded-full bg-accent-500 px-6 text-sm font-black text-primary-900 transition hover:bg-accent-600 active:scale-95"
          >
            محاسبه قیمت همین سرویس
            <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={reset}
            className="flex min-h-12 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-primary-300 transition hover:text-surface"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            شروع دوباره
          </button>
        </div>
      </div>
    )
  }

  const q = QUESTIONS[index]
  return (
    <div className="animate-step-in rounded-3xl border border-primary-700 bg-primary-800 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-accent-100/80">راهنمای انتخاب سرویس</p>
        <p className="ltr-numbers text-xs font-bold text-primary-300">
          {index + 1} / {QUESTIONS.length}
        </p>
      </div>
      {/* نوار پیشرفت */}
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary-700"
        aria-hidden="true"
      >
        <div
          className="h-full rounded-full bg-accent-500 transition-all duration-300"
          style={{ width: `${((index + 1) / QUESTIONS.length) * 100}%` }}
        />
      </div>
      <h3 className="mt-4 text-base font-black leading-8 text-surface">{q.text}</h3>
      {q.hint ? <p className="mt-1 text-xs text-primary-300">{q.hint}</p> : null}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => answer(true)}
          className="min-h-12 rounded-2xl border border-primary-600 bg-primary-900 text-sm font-bold text-surface transition hover:border-accent-500/60 active:scale-95"
        >
          بله
        </button>
        <button
          type="button"
          onClick={() => answer(false)}
          className="min-h-12 rounded-2xl border border-primary-600 bg-primary-900 text-sm font-bold text-surface transition hover:border-accent-500/60 active:scale-95"
        >
          خیر
        </button>
      </div>
    </div>
  )
}

export default Advisor
