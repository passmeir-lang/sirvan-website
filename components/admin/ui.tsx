"use client"

/**
 * ------------------------------------------------------------------
 * اجزای پایه‌ی پنل مدیریت قیمت — خودروبر سیروان
 * ------------------------------------------------------------------
 * همه‌ی بخش‌های پنل از همین چند جزء ساخته می‌شوند تا ظاهر یکدست بماند
 * و تغییر طراحی فقط در همین فایل انجام شود.
 *
 * قاعده‌ی مهم: هیچ منطق قیمتی در این فایل نیست. اینجا فقط «ظاهر» است.
 */

import { useEffect, useMemo, useRef, useState } from "react"
import type { ReactNode } from "react"
import type { FieldSchema } from "@/pricing/admin-schema"
import {
  formatMultiplierAsPercent,
  groupDigits,
  parseMoneyInput,
  toFaDigits,
} from "@/pricing/format"

/* ================================================================
   ۱) ابزار کوچک
   ================================================================ */

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ")
}

/* ================================================================
   ۲) چیدمان: کارت، سربرگ بخش، نوار ابزار
   ================================================================ */

export function Card({
  children,
  className,
  padded = true,
}: {
  children: ReactNode
  className?: string
  padded?: boolean
}) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-slate-200 bg-white shadow-ambient",
        "dark:border-primary-600 dark:bg-primary-900",
        padded && "p-5",
        className,
      )}
    >
      {children}
    </div>
  )
}

export function SectionHeader({
  title,
  intro,
  action,
}: {
  title: string
  intro?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-content">
        <h2 className="font-display text-xl font-bold text-primary-900 dark:text-white">
          {title}
        </h2>
        {intro ? (
          <p className="mt-2 text-sm leading-8 text-slate-600 dark:text-slate-300">
            {intro}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex items-center gap-2">{action}</div> : null}
    </div>
  )
}

export function Toolbar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-surface p-3 dark:border-primary-600 dark:bg-primary-800">
      {children}
    </div>
  )
}

export function GroupTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-3 mt-1 border-r-4 border-accent-500 pr-3 font-display text-base font-bold text-primary-900 dark:text-white">
      {children}
    </h3>
  )
}

/* ================================================================
   ۳) دکمه‌ها و نشان‌ها
   ================================================================ */

type ButtonTone = "primary" | "ghost" | "danger" | "success" | "accent"

const buttonTones: Record<ButtonTone, string> = {
  primary:
    "bg-primary-900 text-white hover:bg-primary-800 dark:bg-white dark:text-primary-900 dark:hover:bg-slate-200",
  accent: "bg-accent-500 text-primary-950 hover:bg-accent-600",
  success: "bg-success-600 text-white hover:bg-success-700",
  danger: "bg-danger-600 text-white hover:opacity-90",
  ghost:
    "border border-slate-300 bg-white text-primary-900 hover:bg-surface dark:border-primary-500 dark:bg-primary-800 dark:text-white dark:hover:bg-primary-700",
}

export function Button({
  children,
  onClick,
  tone = "ghost",
  disabled,
  title,
  type = "button",
  className,
}: {
  children: ReactNode
  onClick?: () => void
  tone?: ButtonTone
  disabled?: boolean
  title?: string
  type?: "button" | "submit"
  className?: string
}) {
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition",
        "disabled:cursor-not-allowed disabled:opacity-40",
        buttonTones[tone],
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode
  tone?: "neutral" | "good" | "warn" | "bad" | "info"
}) {
  const tones = {
    neutral:
      "bg-slate-100 text-slate-700 dark:bg-primary-700 dark:text-slate-200",
    good: "bg-success-100 text-success-700",
    warn: "bg-accent-100 text-accent-600",
    bad: "bg-danger-100 text-danger-600",
    info: "bg-sky-100 text-sky-700",
  }
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold",
        tones[tone],
      )}
    >
      {children}
    </span>
  )
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-primary-600 dark:text-slate-400">
      {text}
    </div>
  )
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-primary-600 dark:bg-primary-900">
      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 font-display text-lg font-bold text-primary-900 dark:text-white">
        {value}
      </div>
      {hint ? (
        <div className="mt-1 text-xs text-slate-400">{hint}</div>
      ) : null}
    </div>
  )
}

/* ================================================================
   ۴) ورودی‌ها
   ================================================================ */

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 outline-none transition focus:border-accent-500 dark:border-primary-500 dark:bg-primary-800 dark:text-white"

export function HelpText({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1.5 text-xs leading-6 text-slate-500 dark:text-slate-400">
      {children}
    </p>
  )
}

export function FieldRow({
  label,
  help,
  children,
  unit,
}: {
  label: string
  help?: string
  children: ReactNode
  unit?: string
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between gap-2 text-sm font-semibold text-primary-900 dark:text-white">
        <span>{label}</span>
        {unit ? (
          <span className="text-xs font-normal text-slate-400">{unit}</span>
        ) : null}
      </span>
      {children}
      {help ? <HelpText>{help}</HelpText> : null}
    </label>
  )
}

export function TextInput({
  value,
  onChange,
  placeholder,
  dir,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  dir?: "rtl" | "ltr"
}) {
  return (
    <input
      type="text"
      dir={dir}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    />
  )
}

export function TextArea({
  value,
  onChange,
  rows = 3,
}: {
  value: string
  onChange: (v: string) => void
  rows?: number
}) {
  return (
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cx(inputClass, "leading-7")}
    />
  )
}

/**
 * ورودی مبلغ — هنگام تایپ عدد خام و بعد از خروج، سه‌رقم‌سه‌رقم فارسی.
 * ارقام فارسی و جداکننده‌ها هم پذیرفته می‌شوند.
 */
export function MoneyInput({
  value,
  onChange,
}: {
  value: number
  onChange: (v: number) => void
}) {
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState(String(value))

  useEffect(() => {
    if (!focused) setDraft(String(value))
  }, [value, focused])

  return (
    <input
      type="text"
      inputMode="numeric"
      dir="ltr"
      className={cx(inputClass, "text-left font-mono")}
      value={focused ? draft : toFaDigits(groupDigits(value))}
      onFocus={() => {
        setFocused(true)
        setDraft(String(value))
      }}
      onBlur={() => {
        setFocused(false)
        onChange(parseMoneyInput(draft))
      }}
      onChange={(e) => setDraft(e.target.value)}
    />
  )
}

export function NumberInput({
  value,
  onChange,
  step = 1,
  min,
  max,
}: {
  value: number
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
}) {
  return (
    <input
      type="number"
      dir="ltr"
      step={step}
      min={min}
      max={max}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => {
        const n = Number(e.target.value)
        onChange(Number.isFinite(n) ? n : 0)
      }}
      className={cx(inputClass, "text-left")}
    />
  )
}

export function Switch({
  checked,
  onChange,
  labelOn = "فعال",
  labelOff = "غیرفعال",
}: {
  checked: boolean
  onChange: (v: boolean) => void
  labelOn?: string
  labelOff?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cx(
        "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition",
        checked
          ? "border-success-600 bg-success-100 text-success-700"
          : "border-slate-300 bg-white text-slate-500 dark:border-primary-500 dark:bg-primary-800 dark:text-slate-300",
      )}
    >
      <span
        className={cx(
          "h-3 w-3 rounded-full",
          checked ? "bg-success-600" : "bg-slate-400",
        )}
      />
      {checked ? labelOn : labelOff}
    </button>
  )
}

export function SelectInput({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (v: string) => void
  options: ReadonlyArray<{ value: string; label: string }>
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function ColorInput({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value || "#F5A623"}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300 bg-white dark:border-primary-500"
      />
      <input
        type="text"
        dir="ltr"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cx(inputClass, "text-left font-mono")}
      />
    </div>
  )
}

export function TagsInput({
  value,
  onChange,
  options,
}: {
  value: string[]
  onChange: (v: string[]) => void
  options: ReadonlyArray<{ value: string; label: string }>
}) {
  const set = new Set(value)
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = set.has(o.value)
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => {
              const next = new Set(set)
              if (on) next.delete(o.value)
              else next.add(o.value)
              onChange(options.filter((x) => next.has(x.value)).map((x) => x.value))
            }}
            className={cx(
              "rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
              on
                ? "border-accent-500 bg-accent-100 text-accent-600"
                : "border-slate-300 bg-white text-slate-500 dark:border-primary-500 dark:bg-primary-800 dark:text-slate-300",
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function SearchBox({
  value,
  onChange,
  placeholder = "جستجو…",
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="relative min-w-[14rem] flex-1">
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cx(inputClass, "pr-9")}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
        ⌕
      </span>
    </div>
  )
}

/* ================================================================
   ۵) فیلد هوشمند — از روی admin-schema رندر می‌شود
   ================================================================ */

/** فیلد کامل: برچسب + کنترل + راهنمای فارسی */
export function SmartField({
  field,
  value,
  onChange,
}: {
  field: FieldSchema
  value: unknown
  onChange: (v: unknown) => void
}) {
  return (
    <FieldRow label={field.label} help={field.help} unit={field.unit}>
      <FieldControl field={field} value={value} onChange={onChange} />
    </FieldRow>
  )
}

/** فقط کنترل — برای خانه‌های جدول که برچسب در سرستون است */
export function SmartCell({
  field,
  value,
  onChange,
}: {
  field: FieldSchema
  value: unknown
  onChange: (v: unknown) => void
}) {
  return <FieldControl field={field} value={value} onChange={onChange} hideHelp />
}

function FieldControl({
  field,
  value,
  onChange,
  hideHelp,
}: {
  field: FieldSchema
  value: unknown
  onChange: (v: unknown) => void
  hideHelp?: boolean
}) {
  const num = typeof value === "number" ? value : 0
  const str = typeof value === "string" ? value : ""

  let control: ReactNode
  let extraHelp: string | null = null

  switch (field.type) {
    case "money":
      control = <MoneyInput value={num} onChange={(v) => onChange(v)} />
      break
    case "percent":
      control = (
        <NumberInput
          value={num}
          step={field.step ?? 0.05}
          min={field.min}
          max={field.max}
          onChange={(v) => onChange(v)}
        />
      )
      break
    case "multiplier":
      control = (
        <NumberInput
          value={num}
          step={field.step ?? 0.01}
          min={field.min}
          max={field.max}
          onChange={(v) => onChange(v)}
        />
      )
      extraHelp = `یعنی ${formatMultiplierAsPercent(num)} نسبت به قیمت پایه.`
      break
    case "hour":
      control = (
        <NumberInput
          value={num}
          step={1}
          min={0}
          max={23}
          onChange={(v) => onChange(v)}
        />
      )
      extraHelp = `ساعت ${toFaDigits(String(num))}`
      break
    case "number":
      control = (
        <NumberInput
          value={num}
          step={field.step ?? 1}
          min={field.min}
          max={field.max}
          onChange={(v) => onChange(v)}
        />
      )
      break
    case "boolean":
      control = (
        <Switch checked={value === true} onChange={(v) => onChange(v)} />
      )
      break
    case "select":
      control = (
        <SelectInput
          value={str}
          options={field.options ?? []}
          onChange={(v) => onChange(v)}
        />
      )
      break
    case "color":
      control = <ColorInput value={str} onChange={(v) => onChange(v)} />
      break
    case "textarea":
      control = <TextArea value={str} onChange={(v) => onChange(v)} />
      break
    case "tags":
      control = (
        <TagsInput
          value={Array.isArray(value) ? (value as string[]) : []}
          options={field.options ?? []}
          onChange={(v) => onChange(v)}
        />
      )
      break
    default:
      control = <TextInput value={str} onChange={(v) => onChange(v)} />
  }

  return (
    <>
      {control}
      {extraHelp && !hideHelp ? <HelpText>{extraHelp}</HelpText> : null}
    </>
  )
}

/* ================================================================
   ۶) جدول
   ================================================================ */

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-primary-600">
      <table className="w-full min-w-[52rem] border-collapse text-sm">
        {children}
      </table>
    </div>
  )
}

export function Th({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <th
      className={cx(
        "whitespace-nowrap border-b border-slate-200 bg-surface px-3 py-2.5 text-right text-xs font-bold text-slate-600",
        "dark:border-primary-600 dark:bg-primary-800 dark:text-slate-300",
        className,
      )}
    >
      {children}
    </th>
  )
}

export function Td({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <td
      className={cx(
        "border-b border-slate-100 px-3 py-2 align-middle dark:border-primary-700",
        className,
      )}
    >
      {children}
    </td>
  )
}

/* ================================================================
   ۷) پیام موقت (Toast)
   ================================================================ */

export function Toast({
  message,
  tone = "good",
}: {
  message: string
  tone?: "good" | "bad"
}) {
  return (
    <div
      className={cx(
        "fixed bottom-6 left-6 z-50 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-overlay",
        tone === "good" ? "bg-success-600" : "bg-danger-600",
      )}
    >
      {message}
    </div>
  )
}

export function useToast() {
  const [toast, setToast] = useState<{ message: string; tone: "good" | "bad" } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function show(message: string, tone: "good" | "bad" = "good") {
    setToast({ message, tone })
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 2600)
  }

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  const node = toast ? <Toast message={toast.message} tone={toast.tone} /> : null
  return { show, node }
}

/* ================================================================
   ۸) پنجره تایید
   ================================================================ */

export function Modal({
  open,
  title,
  children,
  onClose,
  footer,
}: {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
  footer?: ReactNode
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-overlay dark:bg-primary-900">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="font-display text-lg font-bold text-primary-900 dark:text-white">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-surface dark:hover:bg-primary-800"
            aria-label="بستن"
          >
            ✕
          </button>
        </div>
        {children}
        {footer ? (
          <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>
        ) : null}
      </div>
    </div>
  )
}

/* ================================================================
   ۹) فیلتر متنی ساده — برای «جستجو در همه جا»
   ================================================================ */

export function useTextFilter<T>(
  items: readonly T[],
  query: string,
  toText: (item: T) => string,
): T[] {
  return useMemo(() => {
    const q = query.trim()
    if (!q) return [...items]
    const needle = q.toLowerCase()
    return items.filter((it) => toText(it).toLowerCase().includes(needle))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, query])
}
