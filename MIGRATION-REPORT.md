# گزارش مهاجرت — از ذخیره‌سازی محلی به Cloudflare KV

تاریخ: ۲۰۲۶-۰۸-۰۶ · دامنه: فقط لایه‌ی ماندگاری قیمت

## ۱) وضعیت قبلی و چرا قابل قبول نبود

قیمت‌ها در `localStorage` مرورگر مدیر ذخیره می‌شدند:

| کلید قدیمی                 | محتوا                |
| -------------------------- | -------------------- |
| `sirvan.pricing.config`    | کل پیکربندی          |
| `sirvan.pricing.versions`  | ۲۵ نسخه‌ی آخر        |
| `sirvan.pricing.changelog` | ۳۰۰ ردیف گزارش تغییر |

مشکلات ساختاری:

1. **تغییرات فقط روی همان مرورگر دیده می‌شد** — هیچ مشتری قیمت جدید را نمی‌دید
2. پاک کردن تاریخچه‌ی مرورگر = از دست رفتن کامل قیمت‌ها
3. برای اعمال واقعی باید JSON خروجی می‌گرفتید، در کد می‌ریختید و دوباره منتشر می‌کردید
4. هیچ احراز هویتی وجود نداشت — پنل برای هرکس باز بود
5. اعتبارسنجی فقط سمت مرورگر بود و قابل دور زدن

## ۲) وضعیت جدید

```
پنل → Cloudflare Access → Pages Functions (Worker) → KV → موتور تخمین
```

قیمت در KV ذخیره می‌شود، سرور اعتبارسنجی می‌کند، و سایت بدون انتشار مجدد به‌روز می‌شود.

## ۳) جدول تطابق «قبل → بعد»

| قابلیت          | قبلاً                          | حالا                                        |
| --------------- | ------------------------------ | ------------------------------------------- |
| خواندن پیکربندی | `loadConfig()` از localStorage | `GET /api/pricing` → KV                     |
| ذخیره           | `saveConfig()` در localStorage | `PUT /api/admin/pricing`                    |
| تاریخچه         | `loadVersions()` (۲۵ تا)       | `GET /api/admin/pricing/history` (۱۰۰ تا)   |
| بازگرداندن      | `restoreVersion()` محلی        | `POST /api/admin/pricing/restore`           |
| برگشت تغییر     | `undoLastChange()` روی دیسک    | پشته‌ی حافظه در `useAdminPricing` (۵۰ گام)  |
| بازنشانی        | `resetToDefaults()`            | وارد کردن JSON پیش‌فرض یا حذف کلید KV       |
| گزارش تغییر     | `ChangeLogEntry[]`             | `VersionMeta[]` + `DiffEntry[]` در خود نسخه |
| اعتبارسنجی      | فقط مرورگر                     | مرورگر + سرور + دوباره در زمان خواندن از KV |
| احراز هویت      | نداشت                          | Cloudflare Access + اعتبارسنجی JWT          |
| انتشار تغییر    | بیلد دستی                      | خودکار، حداکثر ~۶۰ ثانیه                    |

## ۴) فایل‌های جدید (۱۶ فایل کد + ۹ مستند)

| فایل                                     | نقش                                          |
| ---------------------------------------- | -------------------------------------------- |
| `pricing/kv-schema.ts`                   | قرارداد مشترک کلیدها، پاکت‌ها و پاسخ‌های API |
| `pricing/remote.ts`                      | کلاینت HTTP که هرگز throw نمی‌کند            |
| `server/env.d.ts`                        | تایپ‌های KV و Pages (دستی، بدون وابستگی)     |
| `server/http.ts`                         | پاسخ JSON، خطای فارسی، سرآیندهای خصوصی       |
| `server/access.ts`                       | اعتبارسنجی کامل JWT با WebCrypto             |
| `server/guard-request.ts`                | دروازه‌بان یکخطی برای مسیرهای مدیریتی        |
| `server/repository.ts`                   | تنها جایی که در KV می‌نویسد                  |
| `functions/_middleware.ts`               | لایه‌ی ۳ و سرآیند noindex                    |
| `functions/api/pricing.ts`               | نقطه‌ی عمومی فقط‌خواندنی با ETag             |
| `functions/api/admin/whoami.ts`          | نمایش کاربر واردشده                          |
| `functions/api/admin/pricing/index.ts`   | خواندن و ذخیره‌ی مدیریتی                     |
| `functions/api/admin/pricing/history.ts` | فهرست نسخه‌ها و جزئیات یک نسخه               |
| `functions/api/admin/pricing/restore.ts` | بازگرداندن                                   |
| `wrangler.toml`                          | تعریف binding و متغیرها                      |
| `.dev.vars.example`                      | الگوی توسعه‌ی محلی                           |
| `docs/00..08`                            | مستندات کامل                                 |

## ۵) فایل‌های بازنویسی‌شده

| فایل                                  | تغییر                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------ |
| `pricing/store.ts`                    | ۲۳۹ خط منطق localStorage حذف شد؛ فقط ورودی/خروجی JSON و کانال اعلان ماند |
| `lib/use-pricing-config.ts`           | از ۴۳ خط محلی به کلاینت زنده‌ی KV با پشتیبانی چندتبی                     |
| `components/admin/PricingAdmin.tsx`   | به `useAdminPricing()` متصل شد؛ وضعیت سرور و چهار نوار وضعیت             |
| `components/admin/sections-tools.tsx` | تاریخچه از سرور با تفاوت‌های بازشونده                                    |
| `app/robots.ts`                       | چهار مسیر مدیریتی ممنوع شد                                               |
| `public/_headers`                     | سرآیند noindex و no-store برای مسیرهای مدیریتی                           |
| `pricing/types.ts`                    | دو تایپ مرده (`ChangeLogEntry`، `ConfigVersion`) حذف شد                  |
| `package.json`                        | فقط شش اسکریپت KV اضافه شد — وابستگی‌ها دست‌نخورده                       |

## ۶) خروجی‌های حذف‌شده (هیچ مصرف‌کننده‌ای باقی نمانده)

`loadConfig` · `saveConfig` · `loadVersions` · `loadChangeLog` · `undoLastChange` · `restoreVersion`
· `resetToDefaults` · `storageKeys` · `SaveOptions` · `ChangeLogEntry` · `ConfigVersion`

جستجوی کامل در `app/ components/ lib/ pricing/ content/ market/` برای این یازده نام: **صفر نتیجه**.

## ۷) localStorage کجا باقی مانده (عمدی)

| محل                                       | چرا مشکلی نیست                         |
| ----------------------------------------- | -------------------------------------- |
| `PricingAdmin.tsx` → `sirvan.admin.theme` | فقط تم تاریک/روشن                      |
| `lib/locations.ts`                        | مکان‌های اخیر کاربر، بی‌ارتباط با قیمت |

**هیچ قیمتی در localStorage کش نمی‌شود** — عمدی، تا قیمت کهنه نمایش داده نشود.

## ۸) مصرف‌کنندگان قیمت پس از مهاجرت

همه از یک دروازه (`lib/use-pricing-config.ts`) می‌خوانند:

- `components/estimator/Estimator.tsx`
- `components/estimator/Advisor.tsx`
- `components/compare/ComparisonEngine.tsx`
- `lib/use-admin-pricing.ts` (مسیر مدیریتی)

## ۹) ریسک‌های شناخته‌شده

| ریسک                                  | کاهش                                      |
| ------------------------------------- | ----------------------------------------- |
| تأخیر تا ~۶۰ ثانیه در انتشار جهانی KV | در مستندات توضیح داده شد؛ در پنل فوری است |
| دو مدیر همزمان                        | `baseRevision` → خطای `conflict`          |
| دستکاری دستی KV                       | داده در زمان خواندن هم اعتبارسنجی می‌شود  |
| فراموشی تنظیم Access                  | قفل در حالت خطا — پنل بسته می‌ماند        |
