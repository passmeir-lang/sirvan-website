/**
 * market/index.ts — درب ورودی دیتاست تحقیق بازار (فاز ۹)
 * ═════════════════════════════════════════════════════
 * تحقیق بازار و قیمت‌گذاری دو دنیای جدا هستند:
 *
 *   market/   ← اینجا فقط می‌نویسیم رقبا چقدر می‌گیرند
 *   pricing/  ← اینجا تصمیم می‌گیریم خودمان چقدر بگیریم
 *
 * pricing هرگز از market چیزی import نمی‌کند. پل بین این دو، فقط
 * updater.ts است که پیشنهاد می‌دهد و منتظر تأیید مدیر می‌ماند.
 */

export * from "./types"
export * from "./providers"
export * from "./observations"
export * from "./stats"
export * from "./updater"
