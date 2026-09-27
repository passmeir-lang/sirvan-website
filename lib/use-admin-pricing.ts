"use client"

/**
 * lib/use-admin-pricing.ts — مغز پنل مدیریت قیمت
 * ════════════════════════════════════════════
 * همه‌ی رفتار «نرم‌افزار سازمانی» در یک جا:
 *   • خواندن پیکربندی زنده از KV
 *   • واگرد / ازنو (تا ۵۰ مرحله)
 *   • ذخیره‌ی خودکار + ذخیره‌ی دستی
 *   • نشانگر تغییر ذخیره‌نشده و هشدار هنگام خروج
 *   • اعتبارسنجی لحظه‌ای (نمایشی) + اعتبارسنجی قطعی سمت سرور
 *   • تشخیص تداخل (۴۰۹) وقتی کاربر دیگری زودتر ذخیره کرده
 *   • تاریخچه و بازگردانی
 *
 * نکته: اعتبارسنجی مرورگر فقط برای راحتی مالک است. تصمیم نهایی همیشه
 * با Worker است و هیچ پیکربندی نامعتبری به KV نمی‌رسد.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { refreshPricingConfig } from "@/lib/use-pricing-config"
import { createDefaultConfig } from "@/pricing/defaults"
import type { DiffEntry, VersionMeta } from "@/pricing/kv-schema"
import {
  fetchAdminConfig,
  fetchHistory,
  fetchWhoAmI,
  restoreRemote,
  saveRemoteConfig,
} from "@/pricing/remote"
import { notifyConfigChange } from "@/pricing/store"
import type { PricingConfig } from "@/pricing/types"
import { validateConfig } from "@/pricing/validator"
import type { ValidationReport } from "@/pricing/validator"

/** حداکثر مراحل واگرد — بیشتر از این حافظه‌ی مرورگر را بی‌دلیل پر می‌کند */
const UNDO_LIMIT = 50

/** فاصله‌ی ذخیره‌ی خودکار پس از آخرین تایپ (میلی‌ثانیه) */
const AUTOSAVE_DELAY = 1200

export type AdminStatus = "loading" | "ready" | "error"
export type SaveState = "idle" | "saving" | "saved" | "conflict" | "failed"

export type AdminPricingApi = {
  config: PricingConfig | null
  status: AdminStatus
  loadError: string | null

  identity: string | null
  mode: "access" | "development" | null
  source: "kv" | "defaults" | null
  revision: number
  updatedAt: string
  updatedBy: string
  historyCount: number

  dirty: boolean
  saveState: SaveState
  saveError: string | null
  saveIssues: string[]
  savedAt: string | null
  autosave: boolean
  setAutosave: (on: boolean) => void

  validation: ValidationReport | null

  canUndo: boolean
  canRedo: boolean
  undo: () => void
  redo: () => void

  update: (
    mutate: (draft: PricingConfig) => void,
    summary: string,
    section: string,
  ) => void
  replaceAll: (next: PricingConfig, summary: string, section: string) => void
  save: () => Promise<boolean>
  reload: () => Promise<void>

  history: VersionMeta[]
  historyLoading: boolean
  refreshHistory: () => Promise<void>
  restore: (revision: number) => Promise<boolean>
  lastDiff: DiffEntry[]
}

export function useAdminPricing(): AdminPricingApi {
  const [config, setConfig] = useState<PricingConfig | null>(null)
  const [status, setStatus] = useState<AdminStatus>("loading")
  const [loadError, setLoadError] = useState<string | null>(null)

  const [identity, setIdentity] = useState<string | null>(null)
  const [mode, setMode] = useState<"access" | "development" | null>(null)
  const [source, setSource] = useState<"kv" | "defaults" | null>(null)
  const [revision, setRevision] = useState(0)
  const [updatedAt, setUpdatedAt] = useState("")
  const [updatedBy, setUpdatedBy] = useState("")
  const [historyCount, setHistoryCount] = useState(0)

  const [dirty, setDirty] = useState(false)
  const [saveState, setSaveState] = useState<SaveState>("idle")
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveIssues, setSaveIssues] = useState<string[]>([])
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [autosave, setAutosaveState] = useState(true)

  const [history, setHistory] = useState<VersionMeta[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [lastDiff, setLastDiff] = useState<DiffEntry[]>([])

  // تک‌رقمی فقط برای رندر مجدد پس از تغییر پشته‌ها
  const [, setStackTick] = useState(0)

  const configRef = useRef<PricingConfig | null>(null)
  const revisionRef = useRef(0)
  const dirtyRef = useRef(false)
  const autosaveRef = useRef(true)
  const savingRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRef = useRef<{ summary: string; section: string } | null>(null)
  const undoRef = useRef<PricingConfig[]>([])
  const redoRef = useRef<PricingConfig[]>([])
  const saveRef = useRef<() => Promise<boolean>>(async () => false)

  const bumpStacks = useCallback(() => setStackTick((tick) => tick + 1), [])

  /* ───── تاریخچه ───── */

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true)
    const result = await fetchHistory()
    setHistoryLoading(false)
    if (result.ok) {
      setHistory(result.value.versions)
      setHistoryCount(result.value.total)
    }
  }, [])

  /* ───── بارگذاری اولیه ───── */

  const reload = useCallback(async () => {
    setStatus("loading")
    setLoadError(null)

    const [who, current] = await Promise.all([fetchWhoAmI(), fetchAdminConfig()])

    if (who.ok) {
      setIdentity(who.value.email)
      setMode(who.value.mode)
    }

    if (!current.ok) {
      // پنل را خالی نمی‌گذاریم؛ پیش‌فرض‌ها را نشان می‌دهیم و خطا را صریح می‌گوییم.
      const fallback = createDefaultConfig()
      configRef.current = fallback
      setConfig(fallback)
      setSource("defaults")
      setStatus("error")
      setLoadError(current.error.message)
      return
    }

    const body = current.value
    configRef.current = body.config
    revisionRef.current = body.revision
    dirtyRef.current = false
    undoRef.current = []
    redoRef.current = []
    pendingRef.current = null

    setConfig(body.config)
    setRevision(body.revision)
    setUpdatedAt(body.updatedAt)
    setUpdatedBy(body.updatedBy)
    setSource(body.source)
    setHistoryCount(body.historyCount)
    setDirty(false)
    setSaveState("idle")
    setSaveError(null)
    setSaveIssues([])
    setStatus("ready")
    bumpStacks()

    void refreshHistory()
  }, [bumpStacks, refreshHistory])

  useEffect(() => {
    void reload()
  }, [reload])

  /* ───── ذخیره ───── */

  const save = useCallback(async (): Promise<boolean> => {
    const current = configRef.current
    if (!current || savingRef.current) return false

    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    const pending = pendingRef.current
    pendingRef.current = null
    savingRef.current = true
    setSaveState("saving")
    setSaveError(null)
    setSaveIssues([])

    const result = await saveRemoteConfig({
      config: current,
      summary: pending?.summary,
      section: pending?.section,
      baseRevision: revisionRef.current,
    })

    savingRef.current = false

    if (!result.ok) {
      setSaveState(result.error.code === "conflict" ? "conflict" : "failed")
      setSaveError(result.error.message)
      setSaveIssues(result.error.issues ?? [])
      return false
    }

    const body = result.value
    revisionRef.current = body.revision
    dirtyRef.current = false

    setRevision(body.revision)
    setUpdatedAt(body.updatedAt)
    setUpdatedBy(body.updatedBy)
    setSource("kv")
    setLastDiff(body.diff)
    setSaveIssues(body.warnings ?? [])
    setDirty(false)
    setSaveState("saved")
    setSavedAt(new Date().toISOString())

    // پیش‌نمایش زنده: برآوردگر، مقایسه، صفحات خدمات و آزمایشگاه
    // بدون رفرش و بدون انتشار مجدد به‌روز می‌شوند.
    notifyConfigChange(body.config)
    void refreshPricingConfig({ force: true })
    void refreshHistory()
    return true
  }, [refreshHistory])

  useEffect(() => {
    saveRef.current = save
  }, [save])

  const scheduleAutosave = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (!autosaveRef.current) return
    timerRef.current = setTimeout(() => {
      void saveRef.current()
    }, AUTOSAVE_DELAY)
  }, [])

  const setAutosave = useCallback((on: boolean) => {
    autosaveRef.current = on
    setAutosaveState(on)
    if (!on && timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  /* ───── ویرایش ───── */

  const commit = useCallback(
    (draft: PricingConfig, summary: string, section: string) => {
      const base = configRef.current
      if (base) {
        undoRef.current = [...undoRef.current, base].slice(-UNDO_LIMIT)
        redoRef.current = []
      }
      configRef.current = draft
      dirtyRef.current = true

      setConfig(draft)
      setDirty(true)
      setSaveState("idle")
      setSaveError(null)
      pendingRef.current = { summary, section }
      bumpStacks()
      scheduleAutosave()
    },
    [bumpStacks, scheduleAutosave],
  )

  /** همان امضای UpdateFn پنل — بخش‌های موجود بدون تغییر کار می‌کنند */
  const update = useCallback(
    (mutate: (draft: PricingConfig) => void, summary: string, section: string) => {
      const base = configRef.current
      if (!base) return
      const draft: PricingConfig = structuredClone(base)
      mutate(draft)
      draft.updatedAt = new Date().toISOString()
      commit(draft, summary, section)
    },
    [commit],
  )

  const replaceAll = useCallback(
    (next: PricingConfig, summary: string, section: string) => {
      commit({ ...next, updatedAt: new Date().toISOString() }, summary, section)
    },
    [commit],
  )

  /* ───── واگرد / ازنو ───── */

  const undo = useCallback(() => {
    const stack = undoRef.current
    if (stack.length === 0) return
    const target = stack[stack.length - 1]
    undoRef.current = stack.slice(0, -1)

    const current = configRef.current
    if (current) redoRef.current = [...redoRef.current, current].slice(-UNDO_LIMIT)

    configRef.current = target
    dirtyRef.current = true
    setConfig(target)
    setDirty(true)
    setSaveState("idle")
    pendingRef.current = { summary: "واگرد آخرین تغییر", section: "واگرد" }
    bumpStacks()
    scheduleAutosave()
  }, [bumpStacks, scheduleAutosave])

  const redo = useCallback(() => {
    const stack = redoRef.current
    if (stack.length === 0) return
    const target = stack[stack.length - 1]
    redoRef.current = stack.slice(0, -1)

    const current = configRef.current
    if (current) undoRef.current = [...undoRef.current, current].slice(-UNDO_LIMIT)

    configRef.current = target
    dirtyRef.current = true
    setConfig(target)
    setDirty(true)
    setSaveState("idle")
    pendingRef.current = { summary: "انجام دوباره‌ی تغییر", section: "ازنو" }
    bumpStacks()
    scheduleAutosave()
  }, [bumpStacks, scheduleAutosave])

  /* ───── بازگردانی نسخه ───── */

  const restore = useCallback(
    async (targetRevision: number): Promise<boolean> => {
      setSaveState("saving")
      const result = await restoreRemote({ revision: targetRevision })

      if (!result.ok) {
        setSaveState("failed")
        setSaveError(result.error.message)
        setSaveIssues(result.error.issues ?? [])
        return false
      }

      const body = result.value
      configRef.current = body.config
      revisionRef.current = body.revision
      dirtyRef.current = false
      undoRef.current = []
      redoRef.current = []
      pendingRef.current = null

      setConfig(body.config)
      setRevision(body.revision)
      setUpdatedAt(body.updatedAt)
      setUpdatedBy(body.updatedBy)
      setLastDiff(body.diff)
      setSource("kv")
      setDirty(false)
      setSaveState("saved")
      setSavedAt(new Date().toISOString())
      bumpStacks()

      notifyConfigChange(body.config)
      void refreshPricingConfig({ force: true })
      void refreshHistory()
      return true
    },
    [bumpStacks, refreshHistory],
  )

  /* ───── محافظت از کار ذخیره‌نشده ───── */

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      // اگر چیزی در صف ذخیره مانده، آخرین تلاش را می‌کنیم
      if (dirtyRef.current && pendingRef.current) void saveRef.current()
    }
  }, [])

  /* ───── اعتبارسنجی نمایشی ───── */

  const validation = useMemo<ValidationReport | null>(() => {
    if (!config) return null
    try {
      return validateConfig(config)
    } catch {
      return null
    }
  }, [config])

  return {
    config,
    status,
    loadError,
    identity,
    mode,
    source,
    revision,
    updatedAt,
    updatedBy,
    historyCount,
    dirty,
    saveState,
    saveError,
    saveIssues,
    savedAt,
    autosave,
    setAutosave,
    validation,
    canUndo: undoRef.current.length > 0,
    canRedo: redoRef.current.length > 0,
    undo,
    redo,
    update,
    replaceAll,
    save,
    reload,
    history,
    historyLoading,
    refreshHistory,
    restore,
    lastDiff,
  }
}
