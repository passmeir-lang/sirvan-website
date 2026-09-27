/**
 * pricing/index.ts — درب ورودی موتور قیمت
 * ══════════════════════════════════════════
 * بقیه برنامه فقط از اینجا import می‌کند:
 *
 *   import { estimate, loadConfig } from "@/pricing"
 *
 * هر ماژول یک مسئولیت دارد:
 *   types.ts         — قرارداد داده‌ها
 *   defaults.ts      — مقادیر کارخانه‌ای
 *   format.ts        — نمایش اعداد فارسی
 *   cities.ts        — جستجو، ویرایش گروهی و CSV شهرها
 *   tariff-table.ts  — تطبیق مقصد با جدول تعرفه
 *   distance.ts      — محاسبه پله‌ای کیلومتر
 *   insurance.ts     — حق بیمه
 *   waybill.ts       — بارنامه
 *   inspection.ts    — کارمزد کارشناسی خودرو و تخفیف بسته
 *   yadak-tariff.ts  — نرخ‌نامه پنج‌گروهی؛ تنها منبع حقیقت قیمت یدک‌کش
 *   vehicle-catalog.ts   — کاتالوگ خودرو ← گروه تعرفه، با منبع هر نگاشت
 *   vehicle-normalize.ts — یکسان‌سازی فارسی/عربی/لاتین نام خودروها
 *   yadak.ts         — موتور گروه‌محور یدک‌کش
 *   coefficients.ts  — ضرایب خودرو / وضعیت / زمان‌بندی
 *   services.ts      — مدیریت سرویس‌ها
 *   calculator.ts    — چیدن لایه‌ها روی هم و ساختن فرمول
 *   engine.ts        — انتخاب منبع قیمت و زنجیره جایگزین
 *   validator.ts     — پیدا کردن خطاهای پیکربندی
 *   admin-schema.ts  — برچسب و راهنمای فارسی هر فیلد
 *   store.ts         — ذخیره، تاریخچه، واگرد، ورودی/خروجی
 */

export * from "./types"
export * from "./format"
export * from "./defaults"
export * from "./cities"
export * from "./tariff-table"
export * from "./distance"
export * from "./insurance"
export * from "./waybill"
export * from "./inspection"
export * from "./yadak-tariff"
export * from "./vehicle-normalize"
export * from "./vehicle-catalog"
export * from "./yadak"
export * from "./special-vehicles"
export * from "./coefficients"
export * from "./services"
export * from "./calculator"
export * from "./engine"
export * from "./validator"
export * from "./admin-schema"
export * from "./store"
export * from "./public-config"
export {
  defaultCityTariffs,
  TARIFF_SHEET_DATE,
  TARIFF_REVIEW_DATE,
  TEHRAN_ENTRY_FEE_DEFAULT,
} from "./data/city-tariffs"
