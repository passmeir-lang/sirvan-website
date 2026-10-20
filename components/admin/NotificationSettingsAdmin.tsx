"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { Mail, MessageCircle, Plus, ShieldCheck, Trash2 } from "lucide-react"
import type { EmailProvider, NotificationSettingsInput, NotificationSettingsView, TelegramSettingsView } from "@/lib/notification-settings-types"
import type { NotificationReport } from "@/server/lead-notifications"

type BotDraft = TelegramSettingsView & { chatsText: string; token: string; clearToken: boolean }
const inputClass = "mt-2 min-h-12 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-primary-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
const actionClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
const split = (s: string) => [...new Set(s.split(/[\n,;،]/).map(x => x.trim()).filter(Boolean))]
const stateLabel = { disabled: "غیرفعال", misconfigured: "تنظیمات ناقص", pending: "در انتظار پاسخ", accepted: "پذیرفته‌شده توسط سرویس", failed: "ارسال ناموفق" }
async function api<T>(body?: unknown): Promise<T> {
  const response = await fetch("/api/admin/notification-settings", { method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store", headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined })
  if (response.redirected || [401, 403].includes(response.status)) throw new Error("با حساب مجاز Cloudflare Access وارد پنل شوید.")
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.ok) throw new Error(data?.error ?? "تنظیمات دریافت یا ذخیره نشد؛ اتصال سرور را بررسی کنید.")
  return data as T
}
export function NotificationSettingsAdmin() {
  const [view, setView] = useState<NotificationSettingsView | null>(null)
  const [emailEnabled, setEmailEnabled] = useState(false)
  const [from, setFrom] = useState("")
  const [recipients, setRecipients] = useState("")
  const [provider, setProvider] = useState<EmailProvider>("cloudflare")
  const [accountId, setAccountId] = useState("")
  const [cloudflareToken, setCloudflareToken] = useState("")
  const [clearCloudflareToken, setClearCloudflareToken] = useState(false)
  const [apiKey, setApiKey] = useState("")
  const [clearApiKey, setClearApiKey] = useState(false)
  const [bots, setBots] = useState<BotDraft[]>([])
  const [busy, setBusy] = useState<"load" | "save" | "test" | null>("load")
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [report, setReport] = useState<NotificationReport | null>(null)
  const hydrate = useCallback((next: NotificationSettingsView) => {
    setView(next); setEmailEnabled(next.email.enabled); setFrom(next.email.from)
    setProvider(next.email.provider ?? "resend"); setAccountId(next.email.accountId ?? ""); setCloudflareToken(""); setClearCloudflareToken(false)
    setRecipients(next.email.recipients.join("\n")); setApiKey(""); setClearApiKey(false)
    setBots(next.telegram.map(bot => ({ ...bot, chatsText: bot.chatIds.join("\n"), token: "", clearToken: false })))
    setDirty(false)
  }, [])
  const load = useCallback(async () => {
    setBusy("load"); setError(""); setMessage(""); setReport(null)
    try { hydrate(await api<NotificationSettingsView>()) }
    catch (reason) { setError(reason instanceof Error ? reason.message : "بارگذاری ناموفق بود.") }
    finally { setBusy(null) }
  }, [hydrate])
  useEffect(() => { void load() }, [load]) // Load safe metadata only; credential fields are always blank.
  function edit() { setDirty(true); setMessage(""); setReport(null) }
  function prepareCloudflare() {
    edit(); setProvider("cloudflare"); setEmailEnabled(true); setFrom("forms@sirvankhodrobar.ir"); setRecipients([...new Set([...split(recipients), "mkhaledian45@gmail.com"])].join("\n"))
  }
  function updateBot(id: string, patch: Partial<BotDraft>) { edit(); setBots(previous => previous.map(bot => bot.id === id ? { ...bot, ...patch } : bot)) }
  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!view || busy || !view.encryptionReady) return
    setBusy("save"); setError(""); setMessage(""); setReport(null)
    const settings: NotificationSettingsInput = { revision: view.revision, email: { provider, accountId, ...(cloudflareToken.trim() ? { cloudflareToken } : {}), clearCloudflareToken, enabled: emailEnabled, from, recipients: split(recipients), ...(apiKey.trim() ? { apiKey } : {}), clearApiKey }, telegram: bots.map(bot => ({ id: bot.id, label: bot.label, enabled: bot.enabled, chatIds: split(bot.chatsText), ...(bot.token.trim() ? { token: bot.token } : {}), clearToken: bot.clearToken })) }
    try { hydrate(await api<NotificationSettingsView>({ action: "save", settings })); setMessage("ذخیره شد. تنظیمات جدید برای درخواست‌های بعدی استفاده می‌شود؛ حالا می‌توانید پیام آزمایشی بفرستید.") }
    catch (reason) { setError(reason instanceof Error ? reason.message : "ذخیره ناموفق بود.") }
    finally { setBusy(null) }
  }
  async function test() {
    if (!view || dirty || busy) return
    setBusy("test"); setError(""); setMessage(""); setReport(null)
    try { const result = await api<{ ok: true; report: NotificationReport }>({ action: "test", revision: view.revision }); setReport(result.report); setMessage("نتیجهٔ تست تنظیمات ذخیره‌شده؛ این پیام در آمار درخواست مشتری شمرده نمی‌شود.") }
    catch (reason) { setError(reason instanceof Error ? reason.message : "تست ناموفق بود.") }
    finally { setBusy(null) }
  }
  const locked = Boolean(busy) || !view?.encryptionReady
  return (
    <div className="admin-shell min-h-screen bg-slate-50 text-primary-900">
      <main className="mx-auto max-w-4xl px-4 py-8 md:px-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-blue-700">پنل خصوصی سیروان</p>
            <h1 className="mt-2 text-2xl font-black md:text-3xl">تنظیمات اعلان فرم‌ها</h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600">هر درخواست جدید را به چند ایمیل یا چند گفتگوی تلگرام بفرستید. مقصدها و کلیدها را همین‌جا مدیریت کنید.</p>
          </div>
          <Link href="/admin/leads/" className={actionClass}>درخواست‌ها و آمار</Link>
        </header>
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-7 text-blue-900">
          <ShieldCheck className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>کلیدها و توکن‌ها به‌صورت رمزگذاری‌شده ذخیره می‌شوند و پس از ذخیره قابل مشاهده نیستند. خالی‌گذاشتن فیلد رمز، مقدار قبلی را نگه می‌دارد؛ برای حذف از گزینهٔ مخصوص آن استفاده کنید.</p>
        </div>
        {view && !view.encryptionReady && <section className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-7" aria-label="راه‌اندازی رمزگذاری">
          <h2 className="font-black">ذخیرهٔ تغییرات پنل هنوز فعال نیست</h2>
          <p className="mt-2">ارسال و تست با تنظیمات فعلی سرور به کلید رمزگذاری پنل نیاز ندارد. این کلید فقط برای ذخیرهٔ تغییرات از داخل همین صفحه لازم است؛ فعلاً تنظیمات سرور استفاده می‌شود.</p>
          <p className="mt-2">برای فعال‌کردن ذخیرهٔ امن در آینده، یک کلید تصادفی ۳۲ بایتی با قالب Base64 در Secret سرور به نام <code className="break-all" dir="ltr">LEAD_SETTINGS_KEY</code> قرار دهید و دوباره منتشر کنید. این کلید با توکن تلگرام یا سرویس ایمیل فرق دارد.</p>
        </section>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className={actionClass} disabled={Boolean(busy)} onClick={() => void load()}>بارگذاری دوباره</button>
          {view && <p className="text-sm text-slate-600">منبع فعلی: {view.source === "panel" ? "تنظیمات ذخیره‌شدهٔ پنل" : "تنظیمات قبلی سرور"}{dirty ? " — تغییرات ذخیره نشده" : ""}</p>}
          {busy === "load" && <p role="status" className="text-sm">در حال دریافت تنظیمات…</p>}
        </div>
        {error && <p role="alert" className="mt-4 break-words rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800">{error}</p>}
        {message && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-900">{message}</p>}
        {view && <form onSubmit={save} noValidate autoComplete="off" className="mt-6 space-y-6">
          <fieldset disabled={locked} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <legend className="px-2 text-lg font-black">اعلان ایمیل</legend>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-slate-600"><Mail className="h-5 w-5" aria-hidden="true" />ارسال از طریق {provider === "cloudflare" ? "Cloudflare" : "Resend"}</p>
              <label className="inline-flex min-h-11 items-center gap-3 text-sm font-bold"><input type="checkbox" checked={emailEnabled} onChange={e => { edit(); setEmailEnabled(e.target.checked) }} className="h-5 w-5" />فعال‌بودن ایمیل</label>
            </div>
            <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
              <label className="min-w-0 text-sm font-bold">سرویس ارسال ایمیل
                <select value={provider} onChange={e => { edit(); setProvider(e.target.value as EmailProvider) }} className={inputClass}>
                  <option value="cloudflare">Cloudflare — بدون حساب سرویس جدید</option>
                  <option value="resend">Resend — تنظیمات قبلی</option>
                </select>
              </label>
              <div className="flex items-end"><button type="button" onClick={prepareCloudflare} className={actionClass}>آماده‌سازی Cloudflare برای سیروان</button></div>
            </div>
            {provider === "cloudflare" && <p className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm leading-7 text-blue-900">{view.email.serviceBindingConfigured ? "اتصال داخلی Worker ایمیل در دسترس است؛ این مسیر به توکن API یا Account ID نیاز ندارد. پذیرش ارسال فقط هنگام تست مشخص می‌شود. فرستنده و مقصدها باید در فهرست مجاز Worker باشند؛ افزودن مقصد جدید علاوه بر تأیید در Cloudflare، به به‌روزرسانی فهرست Worker نیاز دارد." : "اتصال داخلی Worker ایمیل در دسترس نیست. مسیر قدیمی REST به Account ID و توکن Email Sending نیاز دارد؛ وجود توکن به‌تنهایی موفقیت ارسال را تضمین نمی‌کند. دکمهٔ آماده‌سازی فقط فیلدها را پر می‌کند و هنوز ذخیره یا ارسال انجام نمی‌شود."}</p>}
            <div className="mt-4 grid min-w-0 gap-5 md:grid-cols-2">
              <label className="min-w-0 text-sm font-bold">ایمیل فرستنده
                <input type="email" dir="ltr" value={from} onChange={e => { edit(); setFrom(e.target.value) }} maxLength={254} placeholder="leads@your-domain.com" className={inputClass} />
                <span className="mt-2 block text-sm font-normal leading-6 text-slate-600">دامنهٔ این آدرس باید در {provider === "cloudflare" ? "Cloudflare Email Service" : "Resend"} تأیید شده باشد.</span>
              </label>
              {provider === "cloudflare" ? (!view.email.serviceBindingConfigured && <>
                <label className="min-w-0 text-sm font-bold">Account ID کلودفلر
                  <input dir="ltr" value={accountId} onChange={e => { edit(); setAccountId(e.target.value) }} maxLength={32} placeholder="شناسهٔ ۳۲ کاراکتری حساب، نه Zone ID" className={inputClass} />
                  <span className="mt-2 block text-sm font-normal leading-6 text-slate-600">شناسهٔ حساب مالک دامنه از Overview کلودفلر؛ این مقدار رمز نیست.</span>
                </label>
                <label className="min-w-0 text-sm font-bold md:col-span-2">توکن ارسال ایمیل Cloudflare
                  <input type="password" dir="ltr" autoComplete="new-password" value={cloudflareToken} onChange={e => { edit(); setCloudflareToken(e.target.value) }} disabled={clearCloudflareToken} maxLength={200} placeholder={view.email.cloudflareTokenConfigured ? "ذخیره شده؛ برای جایگزینی وارد کنید" : "توکن محدود به Email Sending: Edit"} className={inputClass} />
                  <span className="mt-2 block text-sm font-normal leading-6 text-slate-600">وضعیت توکن: {view.email.cloudflareTokenConfigured ? "ذخیره شده" : "هنوز تنظیم نشده"}. از Global API Key استفاده نکنید.</span>
                </label>
              </>) : <label className="min-w-0 text-sm font-bold">کلید API سرویس Resend
                <input type="password" dir="ltr" autoComplete="new-password" value={apiKey} onChange={e => { edit(); setApiKey(e.target.value) }} disabled={clearApiKey} maxLength={200} placeholder={view.email.apiKeyConfigured ? "ذخیره شده؛ برای جایگزینی وارد کنید" : "کلید Resend را وارد کنید"} className={inputClass} />
                <span className="mt-2 block text-sm font-normal text-slate-600">وضعیت کلید: {view.email.apiKeyConfigured ? "ذخیره شده" : "هنوز تنظیم نشده"}</span>
              </label>}
              <label className="min-w-0 text-sm font-bold md:col-span-2">ایمیل‌های مقصد
                <textarea dir="ltr" rows={3} value={recipients} onChange={e => { edit(); setRecipients(e.target.value) }} placeholder={"owner@example.com\nteam@example.com"} className={inputClass} />
                <span className="mt-2 block text-sm font-normal leading-6 text-slate-600">حداکثر ۱۰ آدرس؛ هر مقصد در یک خط. هر ایمیل جداگانه ارسال می‌شود و آدرس سایر گیرندگان را نمی‌بیند.</span>
              </label>
            </div>
            {provider === "cloudflare" && view.email.serviceBindingConfigured ? null : provider === "cloudflare" ? <label className="mt-3 inline-flex min-h-11 items-center gap-3 text-sm text-red-800"><input type="checkbox" checked={clearCloudflareToken} onChange={e => { edit(); setClearCloudflareToken(e.target.checked); if (e.target.checked) setCloudflareToken("") }} className="h-5 w-5" />حذف توکن Cloudflare هنگام ذخیره</label> : <label className="mt-3 inline-flex min-h-11 items-center gap-3 text-sm text-red-800"><input type="checkbox" checked={clearApiKey} onChange={e => { edit(); setClearApiKey(e.target.checked); if (e.target.checked) setApiKey("") }} className="h-5 w-5" />حذف کلید ذخیره‌شده هنگام ذخیره</label>}
          </fieldset>
          <fieldset disabled={locked} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <legend className="px-2 text-lg font-black">اعلان تلگرام</legend>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-slate-600"><MessageCircle className="h-5 w-5" aria-hidden="true" />چند ربات و چند گفتگو</p>
              <button type="button" className={actionClass} disabled={bots.length >= 5} onClick={() => { edit(); setBots(previous => [...previous, { id: "bot-" + crypto.randomUUID(), label: "", enabled: false, chatIds: [], chatsText: "", tokenConfigured: false, token: "", clearToken: false }]) }}><Plus className="h-4 w-4" aria-hidden="true" />افزودن ربات</button>
            </div>
            {!bots.length && <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-600">هنوز رباتی اضافه نشده است. می‌توانید فقط ایمیل را فعال کنید یا یک ربات تلگرام اضافه کنید.</p>}
            <div className="mt-5 space-y-5">{bots.map((bot, i) => <section key={bot.id} aria-label={`ربات ${i + 1}`} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex min-h-11 items-center gap-3 text-sm font-bold"><input type="checkbox" checked={bot.enabled} onChange={e => updateBot(bot.id, { enabled: e.target.checked })} className="h-5 w-5" />فعال‌بودن ربات {i + 1}</label>
                <button type="button" className={actionClass + " text-red-800"} aria-label={`حذف ربات ${i + 1}`} onClick={() => { edit(); setBots(previous => previous.filter(b => b.id !== bot.id)) }}><Trash2 className="h-4 w-4" aria-hidden="true" />حذف ربات</button>
              </div>
              <div className="mt-3 grid min-w-0 gap-4 md:grid-cols-2">
                <label className="min-w-0 text-sm font-bold">نام ربات {i + 1}<input value={bot.label} onChange={e => updateBot(bot.id, { label: e.target.value })} maxLength={60} placeholder="مثلاً تیم پاسخگویی" className={inputClass} /></label>
                <label className="min-w-0 text-sm font-bold">توکن ربات {i + 1}<input type="password" dir="ltr" autoComplete="new-password" value={bot.token} onChange={e => updateBot(bot.id, { token: e.target.value })} disabled={bot.clearToken} maxLength={256} placeholder={bot.tokenConfigured ? "ذخیره شده؛ برای جایگزینی وارد کنید" : "توکن BotFather"} className={inputClass} /><span className="mt-2 block text-sm font-normal text-slate-600">وضعیت توکن: {bot.tokenConfigured ? "ذخیره شده" : "هنوز تنظیم نشده"}</span></label>
                <label className="min-w-0 text-sm font-bold md:col-span-2">شناسه‌های گفتگو برای ربات {i + 1}<textarea dir="ltr" rows={2} value={bot.chatsText} onChange={e => updateBot(bot.id, { chatsText: e.target.value })} placeholder={"123456789\n-1001234567890"} className={inputClass} /><span className="mt-2 block text-sm font-normal leading-6 text-slate-600">حداکثر ۱۰ گفتگو برای هر ربات؛ هر شناسه در یک خط. برای گفتگوی شخصی ابتدا ربات را Start کنید؛ برای گروه یا کانال، ربات باید مجوز ارسال داشته باشد.</span></label>
              </div>
              <label className="mt-3 inline-flex min-h-11 items-center gap-3 text-sm text-red-800"><input type="checkbox" checked={bot.clearToken} onChange={e => updateBot(bot.id, { clearToken: e.target.checked, ...(e.target.checked ? { token: "" } : {}) })} className="h-5 w-5" />حذف توکن ذخیره‌شده هنگام ذخیره</label>
            </section>)}</div>
            <p className="mt-4 text-sm leading-7 text-slate-600">حداکثر ۵ ربات و در مجموع ۲۵ مقصد فعال. حذف ربات یا خاموش‌کردن اعلان‌ها فقط بعد از ذخیره اعمال می‌شود.</p>
          </fieldset>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={locked || !dirty} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy === "save" ? "در حال ذخیره…" : "ذخیره تنظیمات"}</button>
              <button type="button" onClick={() => void test()} disabled={Boolean(busy) || dirty} className={actionClass}>{busy === "test" ? "در حال ارسال تست…" : "ارسال پیام آزمایشی به مقصدهای فعال"}</button>
            </div>
            <p className="mt-3 text-sm leading-7 text-slate-600">اول ذخیره کنید، سپس تست بفرستید. تست به همهٔ مقصدهای فعالِ ذخیره‌شده ارسال می‌شود؛ بین دو تست ۳۰ ثانیه فاصله لازم است.</p>
            <p className="mt-2 text-sm leading-7 text-slate-600">پذیرش سرویس ایمیل به معنی رسیدن قطعی به صندوق ورودی نیست. درخواست مشتری حتی در صورت شکست اعلان در پنل ثبت می‌ماند.</p>
          </div>
        </form>}
        {report && <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5" aria-label="نتیجه تست">
          <h2 className="text-lg font-black">نتیجهٔ پیام آزمایشی</h2>
          {report.targets?.length ? <ul className="mt-4 space-y-3">{report.targets.map(target => <li key={target.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-slate-50 p-3 text-sm"><span className="min-w-0 break-all">{target.channel === "email" ? "ایمیل" : "تلگرام"}: <bdi>{target.label}</bdi></span><span className={target.state === "accepted" ? "font-bold text-emerald-800" : "font-bold text-red-800"}>{stateLabel[target.state]}</span>{target.message && <p className="w-full text-sm leading-7 text-red-800">{target.message}</p>}</li>)}</ul> : <p className="mt-3 text-sm leading-7">ایمیل: {stateLabel[report.email.state]} — تلگرام: {stateLabel[report.telegram.state]}. مقصد فعالی برای ارسال پیدا نشد.</p>}
        </section>}
      </main>
    </div>
  )
}
