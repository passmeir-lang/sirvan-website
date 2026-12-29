"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  ClipboardList,
  Eye,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  Send,
} from "lucide-react"
import { contactSourceLabel, summarizeContacts } from "@/lib/contact-summary"
import type { NotificationReport, AlertState } from "@/server/lead-notifications"
import type { LeadListResponse, LeadRecord, StatsResponse } from "@/server/leads"

const alertLabel = (state?: AlertState) => ({
  disabled: "غیرفعال — تنظیم نشده",
  misconfigured: "تنظیمات ناقص یا نامعتبر",
  pending: "در حال ارسال",
  accepted: "پذیرفته‌شده توسط سرویس",
  failed: "ارسال ناموفق — نیاز به بررسی",
}[state ?? "disabled"])
const number = (value: number) => value.toLocaleString("fa-IR")
const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date(day + "T12:00:00Z"))
const timeLabel = (iso: string) => {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? "زمان نامشخص"
    : new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Asia/Tehran",
      }).format(date)
}
async function request<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store" })
  if (response.redirected || [401, 403].includes(response.status))
    throw new Error(
      "برای دیدن آمار باید با حساب مجاز Cloudflare Access وارد شوید. ابتدا پنل قیمت را باز کنید.",
    )
  const body = await response.json().catch(() => null)
  if (!response.ok || !body?.ok)
    throw new Error(
      body?.error ?? "آمار دریافت نشد؛ اتصال KV و تنظیمات دسترسی مدیریت را بررسی کنید.",
    )
  return body as T
}

export function LeadsAdmin() {
  const [days, setDays] = useState(14)
  const [refresh, setRefresh] = useState(0)
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [leads, setLeads] = useState<LeadRecord[]>([])
  const [cursor, setCursor] = useState<string | undefined>()
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState("")
  const [moreError, setMoreError] = useState("")
  const [more, setMore] = useState(false)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [notificationError, setNotificationError] = useState("")
  useEffect(() => {
    let active = true
    setStatus("loading")
    setError("")
    setMoreError("")
    setStats(null)
    setLeads([])
    setCursor(undefined)
    void Promise.all([
      request<StatsResponse>(`/api/admin/leads?view=stats&days=${days}`),
      request<LeadListResponse>("/api/admin/leads?view=leads&limit=50"),
    ])
      .then(([nextStats, nextLeads]) => {
        if (!active) return
        if (!Array.isArray(nextStats.days) || !Array.isArray(nextLeads.leads))
          throw new Error("پاسخ آمار معتبر نیست.")
        setStats(nextStats)
        setLeads(nextLeads.leads)
        setCursor(nextLeads.cursor)
        setStatus("ready")
      })
      .catch((reason: unknown) => {
        if (!active) return
        setError(reason instanceof Error ? reason.message : "دریافت آمار ناموفق بود.")
        setStatus("error")
      })
    return () => {
      active = false
    }
  }, [days, refresh])

  async function loadMore() {
    if (!cursor || more) return
    setMore(true)
    setMoreError("")
    try {
      const result = await request<LeadListResponse>(
        `/api/admin/leads?view=leads&limit=50&cursor=${encodeURIComponent(cursor)}`,
      )
      if (!Array.isArray(result.leads)) throw new Error("فهرست درخواست‌ها معتبر نیست.")
      setLeads((previous) => [
        ...previous,
        ...result.leads.filter((row) => !previous.some((p) => p.id === row.id)),
      ])
      setCursor(result.cursor)
    } catch (reason) {
      setMoreError(
        reason instanceof Error ? reason.message : "دریافت درخواست‌های بعدی ناموفق بود.",
      )
    } finally {
      setMore(false)
    }
  }

  async function retryNotification(lead: LeadRecord) {
    if (retryingId) return
    setRetryingId(lead.id)
    setNotificationError("")
    try {
      const response = await fetch("/api/admin/lead-notification", {
        method: "POST", credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: lead.id, createdAt: lead.createdAt }),
      })
      const body = await response.json().catch(() => null) as { ok?: boolean; error?: string; notification?: NotificationReport } | null
      if (!response.ok || !body?.ok || !body.notification) throw new Error(body?.error ?? "اعلان ارسال نشد؛ دسترسی مدیریت و تنظیمات سرویس را بررسی کنید.")
      setLeads((previous) => previous.map((row) => row.id === lead.id ? { ...row, notification: body.notification } : row))
    } catch (reason) {
      setNotificationError(reason instanceof Error ? reason.message : "ارسال اعلان ناموفق بود.")
    } finally { setRetryingId(null) }
  }

  const summary = stats ? summarizeContacts(stats) : null
  const cards = summary
    ? [
        {
          label: "کلیک روی تماس",
          value: summary.total.call,
          Icon: Phone,
          hint: "نه تعداد تماس برقرارشده",
        },
        {
          label: "کلیک روی واتساپ",
          value: summary.total.whatsapp,
          Icon: MessageCircle,
          hint: "نه تعداد پیام ارسال‌شده",
        },
        {
          label: "ثبت فرم درخواست",
          value: summary.total.lead,
          Icon: ClipboardList,
          hint: "از رکوردهای ذخیره‌شده، بدون دوباره‌شماری",
        },
        {
          label: "تلاش برای ثبت فرم",
          value: summary.total["lead-submit"],
          Icon: Send,
          hint: "کلیک دکمه ارسال، پیش از نتیجه",
        },
        {
          label: "بازدید صفحه",
          value: summary.total.pageview,
          Icon: Eye,
          hint: "نه تعداد افراد یکتا",
        },
      ]
    : []
  const tableWrap = "overflow-x-auto rounded-xl border border-slate-200 bg-white"
  const cell = "px-3 py-3 text-start text-sm"

  return (
    <div className="admin-shell min-h-screen bg-slate-50 text-primary-900">
      <div className="mx-auto max-w-page px-4 py-8 md:px-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-accent-700">پنل خصوصی سیروان</p>
            <h1 className="mt-2 text-2xl font-black md:text-3xl">آمار تماس و پیام</h1>
            <p className="mt-2 text-sm text-slate-600">
              عملکرد راه‌های ارتباطی سایت؛ بدون نمایش آمار ساختگی.
            </p>
          </div>
          <Link href="/admin/comments/" className="inline-flex min-h-11 items-center rounded-xl border border-blue-300 bg-blue-50 px-4 text-sm font-bold text-blue-800">مدیریت دیدگاه‌ها</Link>
          <Link href="/admin/notifications/" className="inline-flex min-h-11 items-center rounded-xl border border-blue-300 bg-blue-50 px-4 text-sm font-bold text-blue-800">تنظیمات اعلان فرم‌ها</Link>
          <Link
            href="/admin/pricing/"
            className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold"
          >
            مدیریت قیمت‌ها
          </Link>
        </header>
        <div className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <label className="grid gap-2 text-sm font-bold">
            بازه گزارش
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-4"
            >
              {[7, 14, 30, 60].map((d) => (
                <option key={d} value={d}>
                  {number(d)} روز اخیر
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setRefresh((v) => v + 1)}
            disabled={status === "loading"}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-900 px-4 text-sm font-bold text-white disabled:opacity-60"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            به‌روزرسانی
          </button>
          <p className="text-sm text-slate-600">
            روزهای گزارش از این نسخه بر اساس ساعت تهران هستند.
          </p>
        </div>
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-primary-900">
          <p>
            کلیک با تماس یا پیام واقعی فرق دارد و افراد یکتا شمرده نمی‌شوند. تعداد فرم‌ها
            از درخواست‌های ذخیره‌شده محاسبه می‌شود.
          </p>
          <details className="mt-2">
            <summary className="min-h-11 cursor-pointer py-2 font-bold">
              دقت آمار و محدودیت‌ها
            </summary>
            <p className="mt-2">
              شمارش کلیک‌ها در KV تقریبی است؛ اختلال، مسدودکننده‌ها یا کلیک‌های هم‌زمان
              ممکن است باعث ثبت‌نشدن بعضی رویدادها شوند. فرم‌ها از رکوردهای معتبر
              ذخیره‌شده شمرده می‌شوند، نه شمارشگر قدیمیِ دوباره‌شماری‌شده. مرز روز برای
              کلیک‌های قدیمی UTC بوده و از این نسخه ساعت تهران است. KV ممکن است در نمایش
              داده تازه کمی تأخیر داشته باشد.
            </p>
          </details>
        </div>
        {status === "loading" && (
          <div role="status" className="mt-8 flex items-center gap-3 text-slate-600">
            <Loader2
              className="h-5 w-5 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            در حال دریافت آمار…
          </div>
        )}
        {status === "error" && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-danger-700"
          >
            {error}
          </p>
        )}
        {status === "ready" && summary && (
          <>
            <section
              aria-label="خلاصه رویدادها"
              className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4"
            >
              {cards.map(({ label, value, Icon, hint }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-start gap-2 text-sm font-bold">
                    <Icon
                      className="h-5 w-5 shrink-0 text-accent-700"
                      aria-hidden="true"
                    />
                    {label}
                  </div>
                  <p className="mt-3 text-3xl font-black">{number(value)}</p>
                  <p className="mt-2 text-sm text-slate-600">{hint}</p>
                </div>
              ))}
            </section>
            <section className="mt-10">
              <h2 className="mb-4 text-xl font-black">منبع ورود به سایت</h2>
              {summary.sources.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">
                  در این بازه هنوز رویدادی ثبت نشده است.
                </p>
              ) : (
                <div
                  className={tableWrap}
                  role="region"
                  aria-label="آمار به تفکیک منبع"
                  tabIndex={0}
                >
                  <table className="w-full">
                    <caption className="sr-only">
                      منبع ورود و تعداد رویدادهای همان بازه؛ بدون جمع دوباره کمپین‌ها
                    </caption>
                    <thead className="bg-slate-100">
                      <tr>
                        {["منبع", "تماس", "واتساپ", "فرم"].map((label) => (
                          <th key={label} className={cell}>
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {summary.sources.map((row) => (
                        <tr key={row.source} className="border-t border-slate-200">
                          <th scope="row" className={cell + " font-bold"}>
                            {contactSourceLabel(row.source)}
                          </th>
                          <td className={cell}>{number(row.call)}</td>
                          <td className={cell}>{number(row.whatsapp)}</td>
                          <td className={cell}>{number(row.lead)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <section className="mt-10">
              <h2 className="mb-4 text-xl font-black">گزارش روزانه</h2>
              <div
                className={tableWrap}
                role="region"
                aria-label="گزارش روزانه تماس و پیام"
                tabIndex={0}
              >
                <table className="w-full">
                  <caption className="sr-only">رویدادها به تفکیک روز</caption>
                  <thead className="bg-slate-100">
                    <tr>
                      {["روز", "تماس", "واتساپ", "فرم", "بازدید"].map((label) => (
                        <th key={label} className={cell}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {summary.days.map((row) => (
                      <tr key={row.day} className="border-t border-slate-200">
                        <th scope="row" className={cell + " whitespace-nowrap font-bold"}>
                          {dayLabel(row.day)}
                        </th>
                        <td className={cell}>{number(row.call)}</td>
                        <td className={cell}>{number(row.whatsapp)}</td>
                        <td className={cell}>{number(row.lead)}</td>
                        <td className={cell}>{number(row.pageview)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="mt-10">
              <h2 className="text-xl font-black">درخواست‌های ثبت‌شده مشتریان</h2>
              <p className="mb-4 mt-2 text-sm text-slate-600">
                تازه‌ترین فرم‌ها در دوره نگهداری ۱۸۰ روزه؛ مستقل از بازه گزارش بالا.
                شماره‌ها فقط در این پنل خصوصی نمایش داده می‌شوند. وضعیت اعلان به معنی پذیرش توسط سرویس است، نه تأیید رسیدن به صندوق ایمیل یا خوانده‌شدن پیام.
              </p>
              {leads.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">
                  هنوز درخواست تماسی ثبت نشده است.
                </p>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {leads.map((lead) => (
                    <article
                      key={lead.id}
                      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-bold">{lead.name || "بدون نام"}</h3>
                        <a
                          href={`tel:${lead.phone}`}
                          dir="ltr"
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent-100 px-3 font-bold text-primary-900"
                        >
                          <Phone className="h-4 w-4" aria-hidden="true" />
                          {lead.phone}
                        </a>
                      </div>
                      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
                        <dt className="text-slate-600">سرویس</dt>
                        <dd className="break-words">{lead.service || "—"}</dd>
                        <dt className="text-slate-600">منطقه</dt>
                        <dd>{lead.city || "—"}</dd>
                        <dt className="text-slate-600">منبع</dt>
                        <dd className="break-words">
                          {contactSourceLabel(lead.source || "direct")}
                        </dd>
                        <dt className="text-slate-600">ثبت</dt>
                        <dd>{timeLabel(lead.createdAt)}</dd>
                      </dl>
                      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
                        {lead.notification ? (
                          <div className="space-y-2">
                            <p><b>اعلان ایمیل:</b> {alertLabel(lead.notification.email.state)}</p>
                            <p><b>اعلان تلگرام:</b> {alertLabel(lead.notification.telegram.state)}</p>
                            {Boolean(lead.notification.targets?.length) && <ul className="space-y-2 border-t border-slate-200 pt-2">{lead.notification.targets?.map(target => <li key={target.id} className="min-w-0 break-all"><bdi>{target.label}</bdi>: {alertLabel(target.state)}{target.message && <p className="mt-1 text-sm leading-7 text-red-800">{target.message}</p>}</li>)}</ul>}
                          </div>
                        ) : <p className="text-slate-600">وضعیت اعلان ثبت نشده؛ درخواست قدیمی است یا پردازش هنوز کامل نشده.</p>}
                        <button
                          type="button"
                          onClick={() => void retryNotification(lead)}
                          disabled={retryingId !== null || Boolean(lead.notification?.email.state === "accepted" && lead.notification?.telegram.state === "accepted")}
                          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 font-bold disabled:opacity-50"
                        >
                          <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {retryingId === lead.id ? "در حال ارسال…" : "ارسال / تلاش دوبارهٔ اعلان"}
                        </button>
                      </div>
                      {lead.note && (
                        <p className="mt-3 break-words border-t border-slate-200 pt-3 text-sm leading-7 text-slate-600">
                          {lead.note}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
              {notificationError && <p role="alert" className="mt-3 text-sm text-danger-700">{notificationError}</p>}
              {cursor && (
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  disabled={more}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold"
                >
                  {more ? "در حال دریافت…" : "درخواست‌های بیشتر"}
                </button>
              )}
              {moreError && (
                <p role="alert" className="mt-3 text-sm text-danger-700">
                  {moreError}
                </p>
              )}
            </section>
          </>
        )}
        <p className="mt-10 text-sm text-slate-600">
          برای دیدن آمار، اتصال PRICING_KV و دسترسی مجاز Cloudflare Access لازم است.
          به‌روزرسانی را برای دریافت تازه‌ترین داده‌ها بزنید؛ KV ممکن است کمی تأخیر داشته
          باشد.
        </p>
      </div>
    </div>
  )
}
