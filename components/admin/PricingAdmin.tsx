"use client"

/**
 * ==================================================================
 * پنل مدیریت قیمت سیروان
 * ==================================================================
 * پوسته‌ی اصلی: منو، جستجوی سراسری، تم روشن/تاریک، ذخیره‌ی خودکار،
 * واگرد، ورود/خروج JSON و نوار هشدار سلامت تنظیمات.
 *
 * همه‌ی داده در حافظه‌ی مرورگر همین دستگاه ذخیره می‌شود (سایت استاتیک است)،
 * بنابراین برای انتقال تنظیمات بین دستگاه‌ها از خروجی/ورودی JSON استفاده کنید.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createDefaultConfig } from "@/pricing/defaults"
import { formatMoney } from "@/pricing/format"
import {
  downloadTextFile,
  exportConfigJson,
  importConfigJson,
  loadConfig,
  resetToDefaults,
  saveConfig,
  undoLastChange,
} from "@/pricing/store"
import type { PricingConfig } from "@/pricing/types"
import { validateConfig } from "@/pricing/validator"
import {
  CoefficientsSection,
  DistanceSection,
  FallbackSection,
  GeneralSection,
  InsuranceSection,
  WaybillSection,
} from "./sections-core"
import { CitiesSection } from "./sections-cities"
import { ServicesSection } from "./sections-services"
import { ChangelogSection, MarketSection, PlaygroundSection } from "./sections-tools"
import type { UpdateFn } from "./shared"
import { Badge, Button, SearchBox, cx, useToast } from "./ui"

const NAV = [
  { id: "general", label: "تنظیمات عمومی", icon: "⚙️" },
  { id: "services", label: "سرویس‌ها", icon: "🚚" },
  { id: "cities", label: "شهرها و تعرفه", icon: "🗺️" },
  { id: "distance", label: "پله‌های مسافت", icon: "📏" },
  { id: "insurance", label: "بیمه", icon: "🛡️" },
  { id: "waybill", label: "بارنامه", icon: "🧾" },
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
  "سرویس‌ها": "services",
  "پله‌های مسافت": "distance",
  "بیمه": "insurance",
  "ضرایب": "coefficients",
  "بارنامه": "waybill",
  "زنجیره جایگزین": "fallback",
  "شهرها": "cities",
}

const THEME_KEY = "sirvan.admin.theme"
const SAVE_DELAY = 700

export function PricingAdmin() {
  const [config, setConfig] = useState<PricingConfig>(() => createDefaultConfig())
  const [ready, setReady] = useState(false)
  const [section, setSection] = useState<SectionId>("general")
  const [query, setQuery] = useState("")
  const [dark, setDark] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)

  const { show, node: toastNode } = useToast()

  const configRef = useRef<PricingConfig>(config)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRef = useRef<{ config: PricingConfig; summary: string; section: string } | null>(
    null,
  )
  const fileRef = useRef<HTMLInputElement | null>(null)

  /* ---------- بارگذاری پس از رندر (تا سایت استاتیک درست کار کند) ---------- */
  useEffect(() => {
    const loaded = loadConfig()
    configRef.current = loaded
    setConfig(loaded)
    setReady(true)

    const isDark = window.localStorage.getItem(THEME_KEY) === "dark"
    setDark(isDark)
    document.documentElement.classList.toggle("dark", isDark)
  }, [])

  /* ---------- پاک‌سازی هنگام خروج ---------- */
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      const pending = pendingRef.current
      if (pending) {
        saveConfig(pending.config, { section: pending.section, summary: pending.summary })
        pendingRef.current = null
      }
      document.documentElement.classList.remove("dark")
    }
  }, [])

  const flushNow = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    const pending = pendingRef.current
    if (!pending) return
    saveConfig(pending.config, { section: pending.section, summary: pending.summary })
    pendingRef.current = null
    setSaving(false)
    setSavedAt(new Date().toISOString())
    setRefreshKey((k) => k + 1)
  }, [])

  /* ---------- قلب پنل: هر تغییر یک کپی تازه می‌سازد و در تاریخچه ثبت می‌شود ---------- */
  const update = useCallback<UpdateFn>((mutate, summary, sectionLabel) => {
    const draft: PricingConfig = structuredClone(configRef.current)
    mutate(draft)
    draft.updatedAt = new Date().toISOString()

    configRef.current = draft
    setConfig(draft)
    setSaving(true)

    pendingRef.current = { config: draft, summary, section: sectionLabel }
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      const pending = pendingRef.current
      if (!pending) return
      saveConfig(pending.config, { section: pending.section, summary: pending.summary })
      pendingRef.current = null
      setSaving(false)
      setSavedAt(new Date().toISOString())
      setRefreshKey((k) => k + 1)
    }, SAVE_DELAY)
  }, [])

  /** جایگزینی کامل تنظیمات (واگرد، بازگرداندن نسخه، ورود فایل، بازنشانی) */
  const replaceConfig = useCallback((next: PricingConfig) => {
    configRef.current = next
    setConfig(next)
    setRefreshKey((k) => k + 1)
  }, [])

  /* ---------- کلید میانبر واگرد ---------- */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault()
        flushNow()
        const prev = undoLastChange()
        if (prev) {
          replaceConfig(prev)
          show("آخرین تغییر برگشت")
        } else {
          show("چیزی برای برگشتن نیست", "bad")
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [flushNow, replaceConfig, show])

  const validation = useMemo(() => validateConfig(config), [config])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle("dark", next)
    window.localStorage.setItem(THEME_KEY, next ? "dark" : "light")
  }

  const sectionProps = { config, update, query }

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
              <div className="font-display text-base font-bold leading-5">پنل مدیریت قیمت</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                خودروبر سیروان — نسخه‌ی {config.label}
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
            <span
              className={cx(
                "rounded-lg px-2.5 py-1 text-[11px] font-semibold",
                saving
                  ? "bg-accent-100 text-accent-600"
                  : "bg-success-100 text-success-700",
              )}
            >
              {saving ? "در حال ذخیره…" : savedAt ? "ذخیره شد" : "آماده"}
            </span>

            <Button
              onClick={() => {
                flushNow()
                const prev = undoLastChange()
                if (prev) {
                  replaceConfig(prev)
                  show("آخرین تغییر برگشت")
                } else {
                  show("چیزی برای برگشتن نیست", "bad")
                }
              }}
              title="میانبر: Ctrl+Z"
            >
              ↺ واگرد
            </Button>

            <Button
              onClick={() => {
                flushNow()
                downloadTextFile(
                  `sirvan-pricing-${new Date().toISOString().slice(0, 10)}.json`,
                  exportConfigJson(configRef.current),
                )
                show("فایل تنظیمات دانلود شد")
              }}
            >
              ⬇ خروجی JSON
            </Button>

            <Button onClick={() => fileRef.current?.click()}>⬆ ورود JSON</Button>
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
                    const saved = saveConfig(result.config, {
                      section: "پشتیبان‌گیری",
                      summary: `ورود تنظیمات از فایل ${file.name}`,
                    })
                    replaceConfig(saved)
                    show("تنظیمات با موفقیت جایگزین شد")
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
                  "همه‌ی تنظیمات به حالت کارخانه برگردد؟ تنظیمات فعلی به‌عنوان یک نسخه ذخیره می‌ماند و می‌توانید برگردانید.",
                )
                if (!sure) return
                flushNow()
                replaceConfig(resetToDefaults())
                show("تنظیمات به حالت پیش‌فرض برگشت")
              }}
            >
              بازنشانی
            </Button>

            <Button onClick={toggleTheme} title="تم روشن / تاریک">
              {dark ? "☀️" : "🌙"}
            </Button>
          </div>
        </div>

        {/* نوار سلامت تنظیمات */}
        {!validation.ok || validation.warnings.length > 0 ? (
          <div
            className={cx(
              "border-t px-4 py-2 text-xs leading-6",
              validation.errors.length > 0
                ? "border-danger-600/30 bg-danger-100 text-danger-600"
                : "border-accent-500/30 bg-accent-100 text-accent-600",
            )}
          >
            <div className="mx-auto flex max-w-[100rem] flex-wrap items-center gap-2">
              <strong>
                {validation.errors.length > 0
                  ? `${validation.errors.length} مشکل جدی`
                  : `${validation.warnings.length} هشدار`}
              </strong>
              {[...validation.errors, ...validation.warnings].slice(0, 3).map((issue, i) => (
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
            </div>
          </div>
        ) : null}
      </header>

      {/* ================= بدنه ================= */}
      <div className="mx-auto flex max-w-[100rem] gap-6 px-4 py-6">
        {/* منوی کناری */}
        <aside
          className={cx(
            "w-60 shrink-0 md:block",
            menuOpen ? "block" : "hidden",
          )}
        >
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

            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-[11px] leading-6 text-slate-500 dark:border-primary-600 dark:bg-primary-900 dark:text-slate-400">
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
            </div>
          </nav>
        </aside>

        {/* محتوا */}
        <main className="min-w-0 flex-1">
          {!ready ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-primary-600 dark:bg-primary-900">
              در حال باز کردن تنظیمات…
            </div>
          ) : (
            <>
              {section === "general" ? <GeneralSection {...sectionProps} /> : null}
              {section === "services" ? <ServicesSection {...sectionProps} /> : null}
              {section === "cities" ? <CitiesSection {...sectionProps} /> : null}
              {section === "distance" ? <DistanceSection {...sectionProps} /> : null}
              {section === "insurance" ? <InsuranceSection {...sectionProps} /> : null}
              {section === "waybill" ? <WaybillSection {...sectionProps} /> : null}
              {section === "coefficients" ? <CoefficientsSection {...sectionProps} /> : null}
              {section === "fallback" ? <FallbackSection {...sectionProps} /> : null}
              {section === "playground" ? <PlaygroundSection {...sectionProps} /> : null}
              {section === "market" ? <MarketSection {...sectionProps} /> : null}
              {section === "changelog" ? (
                <ChangelogSection
                  query={query}
                  refreshKey={refreshKey}
                  onRestore={(restored) => {
                    replaceConfig(restored)
                    show("نسخه‌ی انتخاب‌شده بازگردانده شد")
                  }}
                />
              ) : null}
            </>
          )}

          <footer className="mt-10 border-t border-slate-200 pt-4 text-[11px] leading-6 text-slate-400 dark:border-primary-700">
            تنظیمات فقط روی همین مرورگر ذخیره می‌شود. برای پشتیبان‌گیری یا انتقال به کامپیوتر دیگر،
            از دکمه‌ی «خروجی JSON» استفاده کنید.
          </footer>
        </main>
      </div>

      {toastNode}
    </div>
  )
}
