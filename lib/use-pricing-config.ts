"use client"

/**
 * lib/use-pricing-config.ts — تنها راه دسترسی سایت به قیمت‌ها
 * ══════════════════════════════════════════════
 * تخمین‌گر، مقایسه‌گر، صفحات خدمات و مشاور همه از همین قلاب می‌خوانند.
 *
 * زنجیره‌ی اطمینان (دقیقاً همان چیزی که خواسته شده):
 *   ۱) Cloudflare KV — قیمت زنده
 *   ۲) اگر KV در دسترس نبود → defaults.ts همراه یک نوار هشدار
 *   ۳) اگر پیش‌فرض‌ها هم نبودند → خطای کنترل‌شده (نه صفحه‌ی سفید)
 *
 * مهم: هیچ قیمتی در localStorage کش نمی‌شود. دیدن قیمت کهنه بدتر از
 * دیدن یک نوار هشدار است.
 */

import { useEffect, useState } from "react"
import { createDefaultConfig } from "@/pricing/defaults"
import { fetchPublicConfig } from "@/pricing/remote"
import { PRICING_CHANNEL, subscribe } from "@/pricing/store"
import type { PricingConfig } from "@/pricing/types"

export type PricingStatus = "loading" | "live" | "fallback" | "error"
export type PricingSource = "kv" | "defaults" | "none"

export const PRICING_MESSAGES = {
  fallback: "قیمت‌های زنده در دسترس نیست؛ نمایش بر اساس نسخه‌ی پیش‌فرض سیستم است.",
  fatal:
    "سامانه‌ی قیمت‌گذاری در دسترس نیست. لطفاً چند دقیقه بعد دوباره تلاش کنید یا تماس بگیرید.",
} as const

export type PricingSnapshot = {
  config: PricingConfig | null
  status: PricingStatus
  source: PricingSource
  revision: number
  updatedAt: string
  error: string | null
}

/** خطای کنترل‌شده — توسط error boundary گرفته می‌شود، کرش نیست */
export class PricingUnavailableError extends Error {
  constructor(message: string = PRICING_MESSAGES.fatal) {
    super(message)
    this.name = "PricingUnavailableError"
  }
}

const REVALIDATE_AFTER_MS = 30_000

/* ═════ حالت مشترک ماژول — یک بار برای کل صفحه ══════════════ */

let bootDefaults: PricingConfig | null = null
let bootFailed = false

/** پیش‌فرض‌ها فقط یک بار ساخته می‌شوند — هم سریع‌تر است هم hydration را نمی‌شکند */
function getBootDefaults(): PricingConfig | null {
  if (bootDefaults) return bootDefaults
  if (bootFailed) return null
  try {
    bootDefaults = createDefaultConfig()
    return bootDefaults
  } catch {
    bootFailed = true
    return null
  }
}

let snapshot: PricingSnapshot = {
  config: null,
  status: "loading",
  source: "none",
  revision: 0,
  updatedAt: "",
  error: null,
}

let started = false
let inflight: Promise<void> | null = null
let lastLoadedAt = 0
const watchers = new Set<() => void>()

function emit(): void {
  watchers.forEach((notify) => {
    try {
      notify()
    } catch {
      /* یک شنونده‌ی خراب نباید بقیه را متوقف کند */
    }
  })
}

function setSnapshot(next: PricingSnapshot): void {
  snapshot = next
  emit()
}

export function getPricingSnapshot(): PricingSnapshot {
  return snapshot
}

/** گرفتن قیمت زنده از KV. هرگز خطا پرتاب نمی‌کند. */
export async function refreshPricingConfig(options?: { force?: boolean }): Promise<void> {
  if (typeof window === "undefined") return

  const force = options?.force === true
  if (!force && Date.now() - lastLoadedAt < REVALIDATE_AFTER_MS) return
  if (inflight) return inflight

  inflight = (async () => {
    const result = await fetchPublicConfig()
    lastLoadedAt = Date.now()

    if (result.ok) {
      setSnapshot({
        config: result.value.config,
        status: result.value.source === "kv" ? "live" : "fallback",
        source: result.value.source,
        revision: result.value.revision,
        updatedAt: result.value.updatedAt,
        error: result.value.source === "kv" ? null : PRICING_MESSAGES.fallback,
      })
      return
    }

    // سرور در دسترس نبود — سراغ پیش‌فرض‌ها می‌رویم
    const fallback = getBootDefaults()
    setSnapshot({
      config: fallback,
      status: fallback ? "fallback" : "error",
      source: fallback ? "defaults" : "none",
      revision: 0,
      updatedAt: fallback ? fallback.updatedAt : "",
      error: fallback ? PRICING_MESSAGES.fallback : PRICING_MESSAGES.fatal,
    })
  })()

  try {
    await inflight
  } finally {
    inflight = null
  }
}

/* ═════ قلاب‌ها ═════════════════════════════════════════ */

function useSharedSnapshot(): PricingSnapshot {
  const [local, setLocal] = useState<PricingSnapshot>(() => snapshot)

  useEffect(() => {
    const watcher = () => setLocal(snapshot)
    watchers.add(watcher)
    watcher()

    // اولین بارگذاری همیشه اجباری است
    void refreshPricingConfig({ force: !started })
    started = true

    // پیش‌نمایش زنده — همین تب (پس از ذخیره در پنل)
    const unsubscribe = subscribe(() => {
      void refreshPricingConfig({ force: true })
    })

    // پیش‌نمایش زنده — تب‌های دیگر مرورگر
    let channel: BroadcastChannel | null = null
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(PRICING_CHANNEL)
        channel.onmessage = () => {
          void refreshPricingConfig({ force: true })
        }
      } catch {
        channel = null
      }
    }

    // بازگشت به تب پس از مدتی — تازه‌سازی محتاطانه
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return
      if (Date.now() - lastLoadedAt < REVALIDATE_AFTER_MS) return
      void refreshPricingConfig({ force: true })
    }
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      watchers.delete(watcher)
      unsubscribe()
      if (channel) channel.close()
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  return local
}

/**
 * قلاب اصلی — امضای آن عمداً دست‌نخورده مانده تا کامپوننت‌های موجود
 * بدون تغییر کار کنند.
 *
 * ترتیب: قیمت زنده‌ی KV ← پیش‌فرض‌ها ← خطای کنترل‌شده
 */
export function usePricingConfig(): PricingConfig {
  const state = useSharedSnapshot()
  const config = state.config ?? getBootDefaults()
  if (!config) throw new PricingUnavailableError()
  return config
}

/** برای کامپوننت‌هایی که می‌خواهند وضعیت و نوار هشدار را هم ببینند */
export function usePricingConfigState(): PricingSnapshot {
  const state = useSharedSnapshot()
  if (state.config) return state
  const fallback = getBootDefaults()
  if (!fallback) return state
  return {
    config: fallback,
    status: state.status === "loading" ? "loading" : "fallback",
    source: "defaults",
    revision: 0,
    updatedAt: fallback.updatedAt,
    error: state.status === "loading" ? null : PRICING_MESSAGES.fallback,
  }
}
