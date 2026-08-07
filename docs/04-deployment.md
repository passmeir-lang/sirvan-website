# ۰۴ — مراحل استقرار

## ترتیب صحیح (مهم)

اول قفل، بعد انتشار. اگر برعکس انجام دهید، پنل برای مدت کوتاهی باز می‌ماند.

1. فضای نام KV را بسازید → [۰۲](02-cloudflare-kv-setup.md)
2. Binding با نام `PRICING_KV` را وصل کنید
3. Cloudflare Access را پیکربندی کنید → [۰۳](03-cloudflare-access.md)
4. متغیرهای محیطی را ثبت کنید
5. حالا منتشر کنید
6. وارد پنل شوید و یک بار ذخیره کنید (نسخه‌ی ۱ در KV ساخته می‌شود)

## تنظیمات بیلد در Cloudflare Pages

| فیلد | مقدار |
|---|---|
| Framework preset | `Next.js (Static HTML Export)` |
| Build command | `npm run build` |
| Build output directory | `out` |
| Node version | `20` یا بالاتر |

پوشه‌ی `functions/` به صورت خودکار توسط Pages کشف و مستقر می‌شود.
هیچ تنظیم اضافه‌ای لازم نیست.

## متغیرهای محیطی

| نام | لازم؟ | مقدار نمونه | توضیح |
|---|---|---|---|
| `ACCESS_TEAM_DOMAIN` | بله | `sirvan.cloudflareaccess.com` | بدون `https://` |
| `ACCESS_AUD` | بله | `8f2a...` | برچسب AUD اپلیکیشن |
| `ENVIRONMENT` | بله | `production` | روی سرور واقعی حتماً `production` |
| `ALLOW_INSECURE_LOCAL_ADMIN` | خیر | — | فقط محلی. روی سرور حذف کنید |

هیچ‌کدام رمز نیستند. توکن API یا کلید KV در پروژه وجود ندارد — دسترسی به KV
از طریق binding انجام می‌شود، نه توکن.

## انتشار از خط فرمان

```bash
npm run pages:deploy
```

(معادل `npm run build && npx wrangler pages deploy out`)

## چک‌لیست پس از انتشار

- [ ] `/api/pricing` جواب JSON می‌دهد
- [ ] `/admin/pricing` در حالت ناشناس به صفحه‌ی ورود Access یا به صفحه‌ی اصلی می‌رود
- [ ] `/api/admin/pricing` در حالت ناشناس کد ۴۰۱ می‌دهد
- [ ] `/robots.txt` شامل `Disallow: /admin/` است
- [ ] `/sitemap.xml` هیچ آدرس مدیریتی ندارد
- [ ] یک تغییر قیمت در پنل در صفحه‌ی تخمین دیده می‌شود
- [ ] در پنل، وضعیت سرور «زنده (KV)» است و نه «پیش‌فرض»

## بازگشت سریع

برای قیمت غلط **انتشار مجدد لازم نیست**: پنل ← تاریخچه ← بازگرداندن.
انتشار مجدد فقط وقتی لازم است که خود کد عوض شده باشد.
