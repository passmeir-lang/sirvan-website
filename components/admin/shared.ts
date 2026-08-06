import type { PricingConfig } from "@/pricing/types"

/**
 * قرارداد مشترک همه بخش‌های پنل مدیریت.
 *
 * هر بخش فقط سه چیز می‌گیرد: تنظیمات فعلی، تابع تغییر، و متن جستجو.
 * هیچ بخشی مستقیماً چیزی ذخیره نمی‌کند — ذخیره‌سازی و تاریخچه فقط در PricingAdmin انجام می‌شود.
 */
export type UpdateFn = (
  /** روی نسخه‌ی کپی‌شده تغییر بدهید؛ خودش ذخیره و در تاریخچه ثبت می‌شود */
  mutate: (draft: PricingConfig) => void,
  /** خلاصه فارسی تغییر — در تاریخچه نمایش داده می‌شود */
  summary: string,
  /** نام بخش — برای گروه‌بندی تاریخچه */
  section: string,
) => void

export type SectionProps = {
  config: PricingConfig
  update: UpdateFn
  query: string
}

/** شناسه کوتاه برای ردیف‌های تازه‌ساخته‌شده */
export function rid(prefix = "r"): string {
  return `${prefix}${Math.random().toString(36).slice(2, 8)}`
}
