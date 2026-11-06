"use client"

/**
 * ==================================================================
 * پنل مدیریت قیمت سیروان — مرکز کنترل رسمی قیمت‌ها
 * ==================================================================
 * این پنل تنها جایی است که قیمت‌ها تغییر می‌کنند.
 *
 * هر تغییری که اینجا ذخیره کنید مستقیماً در Cloudflare KV می‌نشیند و
 * بلافاصله روی برآوردگر، موتور مقایسه، صفحات خدمات و آزمایشگاه قیمت
 * اثر می‌گذارد — بدون انتشار مجدد سایت و بدون دست‌زدن به کد.
 *
 * دیگر هیچ چیزی در حافظه‌ی مرورگر ذخیره نمی‌شود.
 */

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { useAdminPricing } from "@/lib/use-admin-pricing"
import { createDefaultConfig } from "@/pricing/defaults"
import { formatMoney } from "@/pricing/format"
import { downloadTextFile, exportConfigJson, importConfigJson } from "@/pricing/store"
import {
  CoefficientsSection,
  DistanceSection,
  DocumentFeesSection,
  FallbackSection,
  GeneralSection,
  InsuranceSection,
  WaybillSection,
} from "./sections-core"
import { CitiesSection } from "./sections-cities"
import { InspectionSection } from "./sections-inspection"
import { ServicesSection } from "./sections-services"
import { YadakSection } from "./sections-yadak"
import { SpecialVehiclesSection } from "./sections-special"
import { ChangelogSection, MarketSection, PlaygroundSection } from "./sections-tools"
import { Badge, Button, SearchBox, cx, useToast } from "./ui"

const NAV = [
  { id: "general", label: "تنظیمات عمومی", icon: "⚙️" },
  { id: "services", label: "سرویس‌ها", icon: "🚚" },
  { id: "cities", label: "شهرها و تعرفه", icon: "🗺️" },
  { id: "distance", label: "پله‌های مسافت", icon: "📏" },
  { id: "insurance", label: "بیمه", icon: "🛡️" },
  { id: "waybill", label: "بارنامه", icon: "🧾" },
  { id: "documentFees", label: "بارنامه و بیمه‌نامه", icon: "📄" },
  { id: "inspection", label: "کارشناسی خودرو", icon: "🔎" },
  { id: "yadak", label: "یدک‌کش", icon: "🪝" },
  { id: "special", label: "حمل ویژه (توافقی)", icon: "🚜" },
  { id: "coefficients", label: "ضرایب", icon: "✖️" },
  { id: "fallback", label: "زنجیره جایگزین", icon: "🔀" },
  { id: "playground", label: "آزمایش قیمت", icon: "🧮" },
  { id: "market", label: "داده بازار", icon: "📊" },
  { id: "changelog", label: "تاریخچه تغییرات", icon: "🕘" },
] as const

type SectionId = (typeof NAV)[number]["id"]

/** برچسب بخشی که اعتبارسنج برمی‌گرداند ← شناسه‌ی منو */
const SECTION_BY_LABEL: Record<string, SectionId> = {
  "تنظیمات عمومی": "general",
  سرویس‌ها: "services",
  "پله‌های مسافت": "distance",
  بیمه: "insurance",
  ضرایب: "coefficients",
  بارنامه: "waybill",
  "بارنامه و بیمه‌نامه": "documentFees",
  کارشناسی: "inspection",
  یدک‌کش: "yadak",
  "حمل ویژه": "special",
  "زنجیره جایگزین": "fallback",
  شهرها: "cities",
}

const THEME_KEY = "sirvan.admin.theme"

function faTime(iso: string): string {
  if (!iso) return "—"
  try {
    return new Date(iso).toLocaleString("fa-IR", {
      dateStyle: "short",
      timeStyle: "short",
    })
  } catch {
    return iso
  }
}

export function PricingAdmin() {
  const admin = useAdminPricing()
  const [section, setSection] = useState<SectionId>("general")
  const [query, setQuery] = useState("")
  const [dark, setDark] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const { show, node: toastNode } = useToast()
  const fileRef = useRef<HTMLInputElement | null>(null)

  const { config, save, undo, redo, replaceAll, dirty, canUndo, canRedo } = admin

  /* ---------- تم روشن / تاریک ---------- */
  useEffect(() => {
    const isDark = window.localStorage.getItem(THEME_KEY) === "dark"
    setDark(isDark)
    document.documentElement.classList.toggle("dark", isDark)
    return () => document.documentElement.classList.remove("dark")
  }, [])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle("dark", next)
    window.localStorage.setItem(THEME_KEY, next ? "dark" : "light")
  }

  /* ---------- ذخیره‌ی دستی ---------- */
  const manualSave = useCallback(async () => {
    const ok = await save()
    show(ok ? "قیمت‌ها روی سرور ذخیره شد" : "ذخیره انجام نشد", ok ? "good" : "bad")
  }, [save, show])

  /* ---------- کلیدهای میانبر: Ctrl+S ، Ctrl+Z ، Ctrl+Shift+Z ---------- */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return
      const key = e.key.toLowerCase()

      if (key === "s") {
        e.preventDefault()
        void manualSave()
        return
      }
      if (key === "z" && !e.shiftKey) {
        e.preventDefault()
        if (canUndo) {
          undo()
          show("یک مرحله به عقب برگشت")
        } else {
          show("چیزی برای برگشتن نیست", "bad")
        }
        return
      }
      if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault()
        if (canRedo) {
          redo()
          show("تغییر دوباره اعمال شد")
        } else {
          show("چیزی برای انجام دوباره نیست", "bad")
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [canRedo, canUndo, manualSave, redo, show, undo])

  /* ---------- تا وقتی چیزی برای نمایش نداریم ---------- */
  if (!config) {
    return (
      <div className="admin-shell flex min-h-screen items-center justify-center bg-surface p-6 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-600 shadow-raised">
          {admin.status === "error" ? (
            <>
              <div className="mb-2 text-2xl">⚠️</div>
              <div className="font-semibold text-danger-600">
                {admin.loadError ?? "سامانه‌ی قیمت‌گذاری در دسترس نیست."}
              </div>
              <button
                type="button"
                className="mt-4 rounded-xl bg-primary-900 px-4 py-2 text-white"
                onClick={() => void admin.reload()}
              >
                تلاش دوباره
              </button>
            </>
          ) : (
            "در حال باز کردن تنظیمات…"
          )}
        </div>
      </div>
    )
  }

  const validation = admin.validation
  const sectionProps = { config, update: admin.update, query }

  const statusChip =
    admin.saveState === "saving"
      ? { text: "در حال ذخیره…", cls: "bg-accent-100 text-accent-700" }
      : admin.saveState === "conflict"
        ? { text: "تداخل نسخه", cls: "bg-danger-100 text-danger-600" }
        : admin.saveState === "failed"
          ? { text: "ذخیره نشد", cls: "bg-danger-100 text-danger-600" }
          : dirty
            ? { text: "تغییر ذخیره‌نشده", cls: "bg-accent-100 text-accent-700" }
            : {
                text: admin.savedAt ? "ذخیره شد" : "هماهنگ با سرور",
                cls: "bg-success-100 text-success-700",
              }

  return (
    <div className="admin-shell min-h-screen bg-surface text-primary-900 dark:bg-primary-950 dark:text-slate-100">
      {/* ================= نوار بالا ================= */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-primary-700 dark:bg-primary-900/95">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center gap-3 px-4 py-3">
          <button
            type="button"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm md:hidden dark:border-primary-600"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="منو"
          >
            ☰
          </button>

          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-500 text-lg">
              🚛
            </span>
            <div>
              <h1 className="font-display text-base font-bold leading-5">
                پنل مدیریت قیمت
              </h1>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                نسخه‌ی {admin.revision} · {admin.identity ?? "—"}
              </div>
            </div>
          </div>

          <div className="min-w-[12rem] flex-1">
            <SearchBox
              value={query}
              onChange={setQuery}
              placeholder="جستجو در همه‌ی تنظیمات…"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/leads/" className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-3 text-sm font-bold dark:border-primary-600">
              آمار تماس و پیام
            </Link>
            <span
              className={cx(
                "rounded-lg px-2.5 py-1 text-[11px] font-semibold",
                statusChip.cls,
              )}
            >
              {statusChip.text}
            </span>

            <Button
              onClick={() => void manualSave()}
              tone={dirty ? "primary" : undefined}
              title="میانبر: Ctrl+S"
            >
              💾 ذخیره
            </Button>

            <Button
              onClick={() => (canUndo ? undo() : show("چیزی برای برگشتن نیست", "bad"))}
              title="میانبر: Ctrl+Z"
            >
              ↺ واگرد
            </Button>

            <Button
              onClick={() =>
                canRedo ? redo() : show("چیزی برای انجام دوباره نیست", "bad")
              }
              title="میانبر: Ctrl+Shift+Z"
            >
              ↻ ازنو
            </Button>

            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold dark:border-primary-600">
              <input
                type="checkbox"
                checked={admin.autosave}
                onChange={(e) => admin.setAutosave(e.target.checked)}
              />
              ذخیره‌ی خودکار
            </label>

            <Button
              onClick={() => {
                downloadTextFile(
                  `sirvan-pricing-${new Date().toISOString().slice(0, 10)}.json`,
                  exportConfigJson(config),
                )
                show("نسخه‌ی پشتیبان دانلود شد")
              }}
              title="پشتیبان‌گیری — قیمت‌های زنده روی سرور هستند"
            >
              ⬇ پشتیبان
            </Button>

            <Button onClick={() => fileRef.current?.click()}>⬆ بازیابی از فایل</Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (!file) return
                const reader = new FileReader()
                reader.onload = () => {
                  const result = importConfigJson(String(reader.result ?? ""))
                  if (result.ok) {
                    replaceAll(
                      result.config,
                      `بازیابی از فایل ${file.name}`,
                      "پشتیبان‌گیری",
                    )
                    show("فایل خوانده شد — برای اعمال روی سرور ذخیره کنید")
                  } else {
                    show(result.error, "bad")
                  }
                }
                reader.readAsText(file, "utf-8")
                e.target.value = ""
              }}
            />

            <Button
              tone="danger"
              onClick={() => {
                const sure = window.confirm(
                  "همه‌ی تنظیمات به حالت کارخانه برگردد؟ نسخه‌ی فعلی در تاریخچه می‌ماند و قابل بازگرداندن است.",
                )
                if (!sure) return
                replaceAll(
                  createDefaultConfig(),
                  "بازنشانی به مقادیر کارخانه",
                  "بازنشانی",
                )
                show("پیش‌فرض‌ها بارگذاری شد — برای اعمال ذخیره کنید")
              }}
            >
              بازنشانی
            </Button>

            <Button onClick={toggleTheme} title="تم روشن / تاریک">
              {dark ? "☀️" : "🌙"}
            </Button>
          </div>
        </div>

        {/* نوار تداخل نسخه */}
        {admin.saveState === "conflict" ? (
          <div className="border-t border-danger-600/30 bg-danger-100 px-4 py-2 text-xs leading-6 text-danger-600">
            <div className="mx-auto flex max-w-[100rem] flex-wrap items-center gap-3">
              <strong>کاربر دیگری زودتر ذخیره کرده است.</strong>
              <span>برای جلوگیری از پاک‌شدن تغییرات او، ذخیره انجام نشد.</span>
              <button
                type="button"
                className="rounded-lg bg-white/80 px-2 py-0.5 font-semibold underline-offset-2 hover:underline"
                onClick={() => void admin.reload()}
              >
                بارگذاری نسخه‌ی تازه
              </button>
            </div>
          </div>
        ) : null}

        {/* نوار خطای ذخیره / اعتبارسنجی سرور */}
        {admin.saveState === "failed" && admin.saveError ? (
          <div className="border-t border-danger-600/30 bg-danger-100 px-4 py-2 text-xs leading-6 text-danger-600">
            <div className="mx-auto max-w-[100rem]">
              <strong>{admin.saveError}</strong>
              {admin.saveIssues.length > 0 ? (
                <ul className="mt-1 list-inside list-disc">
                  {admin.saveIssues.slice(0, 6).map((issue, i) => (
                    <li key={i}>{issue}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* نوار سلامت تنظیمات */}
        {validation && (!validation.ok || validation.warnings.length > 0) ? (
          <div
            className={cx(
              "border-t px-4 py-2 text-xs leading-6",
              validation.errors.length > 0
                ? "border-danger-600/30 bg-danger-100 text-danger-600"
                : "border-accent-500/30 bg-accent-100 text-accent-700",
            )}
          >
            <div className="mx-auto flex max-w-[100rem] flex-wrap items-center gap-2">
              <strong>
                {validation.errors.length > 0
                  ? `${validation.errors.length} مشکل جدی`
                  : `${validation.warnings.length} هشدار`}
              </strong>
              {[...validation.errors, ...validation.warnings]
                .slice(0, 3)
                .map((issue, i) => (
                  <button
                    key={i}
                    type="button"
                    className="rounded-lg bg-white/70 px-2 py-0.5 underline-offset-2 hover:underline dark:bg-primary-900/60"
                    onClick={() => {
                      const target = SECTION_BY_LABEL[issue.section]
                      if (target) setSection(target)
                    }}
                  >
                    {issue.section}: {issue.message}
                  </button>
                ))}
              {validation.errors.length > 0 ? (
                <span className="opacity-80">
                  تا رفع این موارد، سرور ذخیره را نمی‌پذیرد.
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* نوار حالت پیش‌فرض */}
        {admin.source === "defaults" ? (
          <div className="border-t border-accent-500/30 bg-accent-100 px-4 py-2 text-xs leading-6 text-accent-700">
            <div className="mx-auto max-w-[100rem]">
              هنوز هیچ قیمتی روی سرور ذخیره نشده است. آنچه می‌بینید مقادیر کارخانه است؛ با
              اولین ذخیره، این مقادیر رسمی و زنده می‌شوند.
            </div>
          </div>
        ) : null}
      </header>

      {/* ================= بدنه ================= */}
      <div className="mx-auto flex max-w-[100rem] gap-6 px-4 py-6">
        {/* منوی کناری */}
        <aside className={cx("w-60 shrink-0 md:block", menuOpen ? "block" : "hidden")}>
          <nav className="sticky top-28 space-y-1">
            {NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id)
                  setMenuOpen(false)
                }}
                className={cx(
                  "flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-right text-sm font-semibold transition",
                  section === item.id
                    ? "bg-primary-900 text-white shadow-raised dark:bg-accent-500 dark:text-primary-950"
                    : "text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-primary-800",
                )}
              >
                <span aria-hidden>{item.icon}</span>
                <span className="flex-1">{item.label}</span>
              </button>
            ))}

            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-[11px] leading-6 text-slate-500 dark:border-primary-600 dark:bg-primary-900">
              <div className="mb-1 font-semibold text-primary-900 dark:text-white">
                کف قیمت فعلی
              </div>
              {formatMoney(config.general.minimumCharge)}
              <div className="mt-2 mb-1 font-semibold text-primary-900 dark:text-white">
                ورودیه تهران
              </div>
              {formatMoney(config.general.cityEntryFee)}
              <div className="mt-2">
                <Badge tone="info">{config.cities.length} شهر</Badge>
              </div>

              <div className="mt-3 border-t border-slate-200 pt-2 dark:border-primary-700">
                <div className="font-semibold text-primary-900 dark:text-white">
                  وضعیت سرور
                </div>
                <div>نسخه: {admin.revision}</div>
                <div>آخرین ذخیره: {faTime(admin.updatedAt)}</div>
                <div>توسط: {admin.updatedBy || "—"}</div>
                <div>{admin.historyCount} نسخه در تاریخچه</div>
              </div>
            </div>
          </nav>
        </aside>

        {/* محتوا */}
        <div className="min-w-0 flex-1">
          {section === "general" ? <GeneralSection {...sectionProps} /> : null}
          {section === "services" ? <ServicesSection {...sectionProps} /> : null}
          {section === "cities" ? <CitiesSection {...sectionProps} /> : null}
          {section === "distance" ? <DistanceSection {...sectionProps} /> : null}
          {section === "insurance" ? <InsuranceSection {...sectionProps} /> : null}
          {section === "waybill" ? <WaybillSection {...sectionProps} /> : null}
          {section === "documentFees" ? <DocumentFeesSection {...sectionProps} /> : null}
          {section === "inspection" ? <InspectionSection {...sectionProps} /> : null}
          {section === "yadak" ? <YadakSection {...sectionProps} /> : null}
          {section === "special" ? <SpecialVehiclesSection {...sectionProps} /> : null}
          {section === "coefficients" ? <CoefficientsSection {...sectionProps} /> : null}
          {section === "fallback" ? <FallbackSection {...sectionProps} /> : null}
          {section === "playground" ? <PlaygroundSection {...sectionProps} /> : null}
          {section === "market" ? <MarketSection {...sectionProps} /> : null}
          {section === "changelog" ? (
            <ChangelogSection
              query={query}
              history={admin.history}
              loading={admin.historyLoading}
              currentRevision={admin.revision}
              onRefresh={() => void admin.refreshHistory()}
              onRestore={async (revision) => {
                const ok = await admin.restore(revision)
                show(
                  ok ? "نسخه‌ی انتخاب‌شده بازگردانده شد" : "بازگرداندن انجام نشد",
                  ok ? "good" : "bad",
                )
              }}
            />
          ) : null}

          <footer className="mt-10 border-t border-slate-200 pt-4 text-xs leading-6 text-slate-600 dark:text-slate-400 dark:border-primary-700">
            قیمت‌ها روی سرور Cloudflare ذخیره می‌شوند و بلافاصله پس از ذخیره، روی کل سایت
            اعمال می‌گردند. دکمه‌ی «پشتیبان» فقط برای نگهداری یک کپی آفلاین است و نیازی به
            آن برای انتشار قیمت‌ها نیست.
          </footer>
        </div>
      </div>

      {toastNode}
    </div>
  )
}
