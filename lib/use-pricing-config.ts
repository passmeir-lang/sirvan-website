"use client"

/**
 * ------------------------------------------------------------------
 * پل بین پنل مدیریت و سایت
 * ------------------------------------------------------------------
 * هر جای سایت که قیمت نشان داده می‌شود از این هوک استفاده می‌کند؛
 * پس هر تغییری که مدیر در پنل ذخیره کند، بدون دست زدن به کد در سایت دیده می‌شود.
 *
 * نکته‌ی مهم: رندر اول همیشه با تنظیمات پیش‌فرض انجام می‌شود تا خروجی استاتیک
 * و صفحه‌ی مرورگر یکی باشند؛ سپس بلافاصله تنظیمات ذخیره‌شده جایگزین می‌شود.
 */

import { useEffect, useState } from "react"
import { createDefaultConfig } from "@/pricing/defaults"
import { loadConfig, storageKeys, subscribe } from "@/pricing/store"
import type { PricingConfig } from "@/pricing/types"

export function usePricingConfig(): PricingConfig {
  const [config, setConfig] = useState<PricingConfig>(() => createDefaultConfig())

  useEffect(() => {
    setConfig(loadConfig())

    // تغییر در همین تب
    const unsubscribe = subscribe(() => setConfig(loadConfig()))

    // تغییر در تب دیگر (مثلاً پنل مدیریت باز است)
    function onStorage(event: StorageEvent) {
      if (!event.key || event.key === storageKeys.CONFIG_KEY) {
        setConfig(loadConfig())
      }
    }
    window.addEventListener("storage", onStorage)

    return () => {
      unsubscribe()
      window.removeEventListener("storage", onStorage)
    }
  }, [])

  return config
}
