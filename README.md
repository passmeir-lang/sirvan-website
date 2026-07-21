# خودروبر سیروان — Sirvan Khodrobar Website

وب‌سایت تمام‌استاتیک و فارسی (RTL) برای خدمات امداد خودرو و حمل خودرو — ساخته‌شده با Next.js (Static Export)، TypeScript و TailwindCSS، آماده استقرار روی پلن رایگان Cloudflare Pages.

## راه‌اندازی محلی

```bash
npm install
npm run dev      # توسعه — http://localhost:3000
npm run build    # خروجی استاتیک در پوشه out/
```

> **مهم — فونت‌ها:** فایل‌های فونت در مخزن قرار ندارند. طبق راهنمای `public/fonts/README.md` دو فایل زیر را دانلود و در `public/fonts/` کپی کنید:
>
> - `Vazirmatn[wght].woff2` از [github.com/rastikerdar/vazirmatn](https://github.com/rastikerdar/vazirmatn) (مسیر `fonts/variable/`)
> - `Estedad[wght].woff2` از [github.com/aminabedi68/Estedad](https://github.com/aminabedi68/Estedad) (مسیر `fonts/variable/`)
>
> بدون این فایل‌ها سایت کار می‌کند ولی با فونت جایگزین (Tahoma/Noto) نمایش داده می‌شود.

## استقرار روی Cloudflare Pages (پلن رایگان)

1. این پروژه را در GitHub/GitLab push کنید.
2. در داشبورد Cloudflare ← **Workers & Pages** ← **Create** ← **Pages** ← اتصال مخزن.
3. تنظیمات Build:
   - **Build command:** `npm run build`
   - **Build output directory:** `out`
4. Deploy را بزنید؛ فایل‌های `public/_headers` و `public/_redirects` به‌صورت خودکار اعمال می‌شوند.
5. دامنه را در تب **Custom domains** متصل کنید و مقدار `url` را در `config/site.ts` به‌روز کنید.

## ساختار پروژه

```
app/                صفحات (App Router — خروجی کاملا استاتیک)
├─ page.tsx          صفحه اصلی
├─ services/         خدمات + صفحه هر خدمت
├─ coverage/         مناطق پوشش + صفحه هر منطقه (Local SEO)
├─ routes/           مسیرهای حمل بین‌شهری
├─ pricing/ about/ faq/ contact/ privacy/ blog/
├─ sitemap.ts robots.ts icon.svg not-found.tsx
components/         کامپوننت‌ها (shared / sections / seo)
content/            تمام محتوای سایت به‌صورت داده تایپ‌شده (services, cities, routes, faq, blog, testimonials)
config/site.ts      تلفن‌ها، واتس‌اپ، دامنه، ساعات کار — نقطه واحد تغییر
lib/                schema.ts (JSON-LD) و utils.ts
public/             _headers، _redirects، فونت‌ها، لوگو
scripts/            optimize-images.mjs (بهینه‌سازی تصاویر با sharp)
```

## نکات محتوا

- شماره تلفن‌ها، شماره واتس‌اپ و دامنه فقط در `config/site.ts` تعریف شده‌اند.
- لیست نظرات مشتریان (`content/testimonials.ts`) عمدا خالی است — فقط نظرات واقعی اضافه کنید.
- مقالات جدید بلاگ را به `content/blog.ts` اضافه کنید؛ صفحه، سایت‌مپ و اسکیمای Article خودکار ساخته می‌شوند.
- قبل از انتشار: مقدار `url` و شماره واتس‌اپ را در `config/site.ts` نهایی کنید و آدرس دقیق را (در صورت تمایل) به صفحه تماس و اسکیمای LocalBusiness اضافه کنید.
