"use client"

import { useState } from "react"
import { BadgeCheck, Loader2, MessageCircle, Phone, ShieldCheck } from "lucide-react"
import { site, telLink, waLink } from "@/config/site"
import { readSource } from "@/lib/track"

/**
 * فرم «شما تماس بگیرید» — دریچه‌ی دوم تبدیل
 * ══════════════════════════════════════════
 * تماس تلفنی برای موقعیت اضطراری عالی است، اما بخش بزرگی از بازار
 * «فردا باید ماشین را منتقل کنم» است: این مشتری حاضر نیست نیمه‌شب تلفن بزند
 * و اگر راهی جز تماس نباشد، به رقیب می‌رود.
 *
 * طراحی: فقط یک فیلد اجباری (شماره‌ی موبایل). هر فیلد اجباری اضافه، لید کمتر.
 * اگر ارسال به سرور شکست بخورد، مسیر جایگزین واتساپ بلافاصله پیشنهاد می‌شود.
 */

type LeadFormProps = {
  /** سرویس پیش‌فرض — مانند «حمل با کفی» */
  service?: string
  title?: string
  lead?: string
  tone?: "light" | "dark"
}

const SERVICE_OPTIONS = [
  "حمل با کفی (درون تهران)",
  "حمل بین‌شهری",
  "حمل همراه کارشناسی",
  "یدک‌کش / جرثقیل",
  "امداد خودرو (باتری، تعمیر در محل)",
  "مورد دیگر",
]

export function LeadForm({
  service,
  title = "شماره را بگذارید — خودمان تماس می‌گیریم",
  lead = "در ساعات کاری معمولاً زیر ۱۵ دقیقه تماس می‌گیریم. اگر فوری است، معطل فرم نشوید و مستقیم تماس بگیرید.",
  tone = "light",
}: LeadFormProps) {
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [selected, setSelected] = useState(service ?? SERVICE_OPTIONS[0])
  const [city, setCity] = useState("")
  const [note, setNote] = useState("")
  /** تله‌ی ربات — انسان این فیلد را نمی‌بیند و پر نمی‌کند */
  const [company, setCompany] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle")
  const [message, setMessage] = useState("")

  const dark = tone === "dark"
  const cardClass = dark
    ? "rounded-3xl border border-primary-700 bg-primary-800 p-5"
    : "glass-form rounded-3xl border border-primary-900/10 bg-white p-5 shadow-ambient"
  const labelClass = dark
    ? "text-xs font-bold text-surface"
    : "text-xs font-bold text-primary-900"
  const inputClass = dark
    ? "mt-1.5 w-full rounded-2xl border border-primary-700 bg-primary-900 px-3.5 py-2.5 text-sm text-surface outline-none transition placeholder:text-primary-300/70 focus:border-accent-500/60"
    : "mt-1.5 w-full rounded-2xl border border-primary-900/15 bg-surface px-3.5 py-2.5 text-sm text-primary-900 outline-none transition placeholder:text-primary-500 focus:border-accent-500"
  const hintClass = dark
    ? "text-sm leading-7 text-primary-300"
    : "text-sm leading-7 text-primary-500"

  const waMessage =
    "سلام؛ درخواست " +
    selected +
    (name ? " — نام: " + name : "") +
    (city ? " — " + city : "") +
    (note ? " — " + note : "") +
    (phone ? " — شماره‌ی من: " + phone : "")

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (state === "sending") return
    setState("sending")
    setMessage("")

    const src = readSource()
    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          service: selected,
          city,
          note,
          company,
          source: src?.source,
          campaign: src?.campaign,
          path: typeof window === "undefined" ? undefined : window.location.pathname,
        }),
      })

      const data = (await response.json().catch(() => null)) as
        { ok: true } | { ok: false; error?: string } | null

      if (response.ok && data && data.ok) {
        // ثبت موفق فرم فقط در سرور شمرده می‌شود؛ شمارش دوباره در مرورگر ممنوع.
        setState("done")
        return
      }

      setState("error")
      setMessage(
        data && !data.ok && data.error
          ? data.error
          : "ثبت نشد. لطفاً تماس بگیرید یا همین مشخصات را در واتساپ بفرستید.",
      )
    } catch {
      setState("error")
      setMessage("اتصال برقرار نشد. با یک تماس یا پیام واتساپ همین الان پاسخ می‌گیرید.")
    }
  }

  if (state === "done") {
    return (
      <div className={cardClass}>
        <div className="flex items-center gap-2">
          <BadgeCheck className="h-5 w-5 text-success-600" aria-hidden="true" />
          <h2
            className={
              dark ? "text-base font-black text-surface" : "text-base font-black"
            }
          >
            {"ثبت شد — منتظر تماس ما باشید"}
          </h2>
        </div>
        <p className={"mt-2 " + hintClass}>
          {
            "درخواست شما در سامانه ثبت شد. اگر عجله دارید، مستقیم تماس بگیرید یا یک نسخه از مشخصات را در واتساپ ارسال کنید."
          }
        </p>
        <a
          href={telLink()}
          data-analytics="call-click-lead-success"
          className="call-with-number mt-3 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-accent-500 px-5 text-sm font-black text-primary-900"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          <span className="whitespace-nowrap">تماس فوری</span>
          <span className="call-number ltr-numbers whitespace-nowrap">{site.primaryPhone.display}</span>
        </a>
        <a
          href={waLink(waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          data-analytics="whatsapp-click-lead-success"
          className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-success-700/40 bg-success-100 px-4 text-sm font-bold text-success-700"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ارسال یک نسخه در واتساپ
        </a>
        <p className={"mt-2 " + hintClass}>این گزینه واتساپ را باز می‌کند؛ ارسال پیام با تأیید خود شما انجام می‌شود.</p>
      </div>
    )
  }

  return (
    <form className={"relative " + cardClass} onSubmit={submit} noValidate>
      <h2 className={dark ? "text-base font-black text-surface" : "text-base font-black"}>
        {title}
      </h2>
      <p className={"mt-1.5 " + hintClass}>{lead}</p>

      {/* تله‌ی ربات: بیرون از دید و ترتیب Tab؛ صفحه‌خوان هم آن را نمی‌خواند */}
      <div aria-hidden="true" className="sr-only">
        <label>
          Company
          <input
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>{"شماره‌ی موبایل شما"}</span>
          <input
            className={inputClass + " ltr-numbers"}
            inputMode="tel"
            name="phone"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="09xxxxxxxxx"
          />
        </label>
        <label className="block">
          <span className={labelClass}>{"نام (اختیاری)"}</span>
          <input
            className={inputClass}
            name="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={"مانند رضا"}
          />
        </label>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>{"چه خدمتی لازم دارید؟"}</span>
          <select
            className={inputClass}
            name="service"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {SERVICE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelClass}>{"محله یا مسیر"}</span>
          <input
            className={inputClass}
            name="city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder={"مانند تهرانپارس ← کرج"}
          />
        </label>
      </div>

      <label className="mt-3 block">
        <span className={labelClass}>{"توضیح کوتاه (اختیاری)"}</span>
        <textarea
          className={inputClass}
          name="note"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={"مانند پژو پارس، روشن نمی‌شود، پارکینگ منفی ۱"}
        />
      </label>

      <button
        type="submit"
        disabled={state === "sending"}
        data-analytics="lead-submit"
        className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent-500 px-5 text-sm font-black text-primary-900 transition hover:bg-accent-600 disabled:opacity-70"
      >
        {state === "sending" ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Phone className="h-4 w-4" aria-hidden="true" />
        )}
        {state === "sending" ? "در حال ارسال…" : "درخواست تماس"}
      </button>

      {state === "error" ? (
        <div className="mt-3 rounded-2xl border border-danger-600/40 bg-danger-100 p-3">
          <p className="text-2xs font-bold leading-6 text-danger-600">{message}</p>
          <a
            href={waLink(waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            data-analytics="whatsapp-click-lead-fallback"
            className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-2xl border border-success-600/50 bg-success-100 px-4 text-xs font-black text-success-700"
          >
            {"ارسال همین مشخصات در واتساپ"}
          </a>
        </div>
      ) : null}

      <p className={"mt-3 flex items-start gap-1.5 " + hintClass}>
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {
          "اطلاعات شما برای پیگیری همین درخواست ذخیره می‌شود؛ در صورت فعال‌بودن اعلان، برای تیم پاسخگویی به ایمیل یا تلگرام ارسال می‌شود."
        }
      </p>
    </form>
  )
}
