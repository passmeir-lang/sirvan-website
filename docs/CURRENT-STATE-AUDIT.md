# وضعیت فعلی پروژه — ممیزی کامل مخزن

> این سند از روی **خود مخزن** نوشته شده، نه از روی مستندات قبلی.
> تاریخ ممیزی: ۱۴۰۵/۰۶/۰۷ (2026-08-29). نسخهٔ بررسی‌شده: آرشیو `sirvan.zip` (۵٬۱۰۴٬۶۴۳ بایت).
> هرجا عددی آمده، از شمارش مستقیم فایل‌ها یا `grep` گرفته شده است.

---

## ۱) معماری فعلی

Next.js با **App Router** و خروجی کاملاً استاتیک:

- `next.config.mjs`: `output: "export"`، `trailingSlash: true`، `images.unoptimized: true`
- هاست: **Cloudflare Pages**؛ دستور بیلد `npm run build`، پوشهٔ خروجی `out`، نصب با `npm clean-install`
- بخش پویا فقط از راه **Cloudflare Pages Functions** (`functions/`) و **KV** انجام می‌شود
- لایه‌بندی: `app/` (مسیرها) → `components/` (UI) → `content/` (محتوای تایپ‌دار) → `lib/` (منطق SEO/لینک/مقایسه) → `pricing/` (موتور قیمت) → `functions/` + `server/` (لبه)

نکتهٔ کلیدی معماری: **محتوا کد است**. مقاله‌ها، سرویس‌ها، شهرها و مسیرها همه ماژول TypeScript‌اند. مزیت: تایپ‌سیفتی و ورود خودکار به sitemap. هزینه: هر تغییر محتوایی نیازمند بیلد است و کسی جز توسعه‌دهنده نمی‌تواند محتوا اضافه کند.

## ۲) همهٔ مسیرها (۲۳ مسیر)

| مسیر | نوع |
|---|---|
| `/` | ثابت |
| `/about/` | ثابت |
| `/admin/pricing/` | ثابت، **noindex + پشت Cloudflare Access** |
| `/blog/` | فهرست |
| `/blog/[slug]/` | پویا (۷ پست) |
| `/compare/` | ثابت (موتور مقایسه) |
| `/contact/` | ثابت |
| `/coverage/` | فهرست |
| `/coverage/[slug]/` | پویا (۸ شهر/منطقه) |
| `/estimate/` | ثابت (برآوردگر) |
| `/expert/` | فهرست |
| `/expert/[slug]/` | پویا (۹ لندینگ) |
| `/faq/` | ثابت |
| `/gallery/` | ثابت |
| `/khodrobar/` | هاب سرویس کفی |
| `/khodrobar/[segment]/` | پویا (۹ سگمنت → اکنون ۱۰) |
| `/pricing/` | ثابت |
| `/privacy/` | ثابت |
| `/routes/` | فهرست |
| `/routes/[slug]/` | پویا (۱۱ مسیر) |
| `/services/` | فهرست |
| `/services/[slug]/` | پویا (۵ سرویس) |
| `/services/expert-flatbed/` | ثابت |

## ۳) همهٔ صفحات ایندکس‌پذیر

جمعاً حدود **۶۲ URL** ایندکس‌پذیر: ۱۳ صفحهٔ ثابت + ۹ سگمنت + ۹ لندینگ کارشناسی + ۱۱ مسیر + ۸ شهر + ۷ مقالهٔ بلاگ + ۵ صفحهٔ سرویس.

تنها استثنا: `/admin/pricing/` که در `app/robots.ts` مسدود است.

## ۴) همهٔ سرویس‌ها (`content/services.ts` — ۵ مورد)

`emdad-khodro`، `yadak-kesh`، `khodrobar` (با `href: "/khodrobar/"`)، `haml-beynshahri`، `expert-flatbed`.

در لایهٔ قیمت (`pricing/defaults.ts`) اما **۹ سرویس** تعریف شده: `kafi`، `expert-flatbed`، `intercity`، `yadak`، `emdad`، `battery`، `repair`، `winch`، `motorcycle`.

> **شکاف مهم:** چهار سرویس قیمت‌دار (`battery`، `repair`، `winch`، `motorcycle`) **هیچ صفحهٔ محتوایی ندارند**. یعنی وینچ/رهاسازی و حمل موتورسیکلت قابل فروش هستند ولی در گوگل هیچ صفحه‌ای برای هدف‌گیری ندارند.

## ۵) همهٔ دسته‌های خودرو

برآوردگر (`VEHICLE_OPTIONS`): sedan، suv، pickup، van («ون / مینی‌بوس»)، lux، sport، classic، electric.
موتور مقایسه (`ComparisonVehicleClass`): car، suv، pickup، van، motorcycle.

> **ناسازگاری:** «ون» در برآوردگر مثل یک سواری قیمت می‌گرفت. این دقیقاً همان چیزی است که در این اسپرینت اصلاح شد.

دستهٔ جدید (این اسپرینت): ون، مینی‌بوس، کامیونت، آمبولانس، بابکت، مینی‌بیل، لیفتراک — همه **قیمت توافقی**.

## ۶) همهٔ مقاله‌ها

`content/blog.ts` = ۷ پست منتشرشده؛ `content/articles/` = ۱۳ ماژول متنی. یعنی **۶ مقالهٔ نوشته‌شده منتشر نشده‌اند** — سرمایهٔ محتوایی خوابیده.

## ۷) صفحات شهری (۸ مورد)

`gharb-tehran`، `shargh-tehran`، `shomal-tehran`، `jonub-tehran`، `karaj`، `eslamshahr-shahriar`، `pardis-boomehen`، `forudgah-imam`.

**کیفیت:** هر ورودی بین ۵۴۷ تا ۲۱۵۹ بایت است (شامل کد ساختاری). محتوای واقعی هر صفحه بسیار کم و ساختار همهٔ آن‌ها یکسان است.

## ۸) صفحات مسیر (۱۱ مورد)

`tehran-mashhad`، `tehran-shomal`، `tehran-isfahan`، `tehran-shiraz`، `tehran-tabriz`، `tehran-ahvaz`، `tehran-rasht`، `tehran-kerman`، `tehran-qom`، `tehran-karaj`، `tehran-kish`. همان مشکل کم‌عمقی صفحات شهری.

## ۹) معماری قیمت‌گذاری

- منبع حقیقت تولید: **Cloudflare KV**، کلیدهای `pricing:current`، `pricing:meta`، `pricing:history`، `pricing:version:*`
- `PricingConfig` شامل: `general`، `services`، `cities`، `distanceBands`، `insurance`، `waybill`، `coefficients`، `fallbackChain`، `regionalEstimates`، `inspection`، `yadakKesh` و (جدید) `specialVehicles`
- سقف اندازه `MAX_CONFIG_BYTES = 2_000_000`، تاریخچه تا `MAX_VERSIONS = 100`، کش عمومی `PUBLIC_CACHE_TTL = 60`
- مهاجرت نسخه‌ها در `pricing/migrate.ts`؛ اعتبارسنجی در `pricing/validator.ts` و `pricing/schema-guard.ts`
- موتور یدک‌کش (`pricing/yadak.ts`) جدا از موتور عمومی است تا تعرفهٔ شهری/بیمه/بارنامه به آن نشت نکند

**نکته:** `general.rangeSpreadPercent = 12` در پیش‌فرض‌ها است ولی یدک‌کش `8` دارد. اگر KV تولید هنوز به‌روزرسانی نشده باشد، سایت زنده همچنان ۱۲٪ سرو می‌کند.

## ۱۰) معماری SEO

`lib/seo.ts` هستهٔ متادیتاست: `TITLE_MAX = 60`، `DESCRIPTION_MAX = 160`، `canonicalPath`، `absoluteUrl`، `pageMetadata`، `commercialTitle`. `app/layout.tsx` عنوان پیش‌فرض و `template: "%s | خودروبر سیروان"` و `metadataBase` را تنظیم می‌کند.

**ارزیابی: لولهٔ فنی سالم است.** مشکل رتبه‌نگرفتن از این لایه نمی‌آید.

## ۱۱) لینک‌سازی داخلی

`lib/internal-links.ts` (۳۱۸ خط): شش خوشه (`flatbed`، `intercity`، `zero-km`، `expert`، `roadside`، `pricing`)، انتخاب انکر با هش پایدار **FNV-1a** (بدون `Math.random` و بدون `Date` در رندر → بدون ناسازگاری هیدراسیون). این پیاده‌سازی از میانگین صنعت بهتر است.

**ضعف واقعی:** جریان اقتدار از خانه به سمت صفحات شهری/مسیری تقریباً یکنواخت پخش شده؛ هیچ صفحه‌ای «صفحهٔ پول» تعیین نشده که بیشترین لینک داخلی را بگیرد.

## ۱۲) دادهٔ ساخت‌یافته

`lib/schema.ts` (۲۴۹ خط): `organizationSchema`، `webSiteSchema`، `localBusinessSchema` (`@type: ["AutomotiveBusiness","LocalBusiness"]`)، `serviceSchema`، `faqSchema`، `breadcrumbSchema`، `articleSchema`، `itemListSchema`، `webPageSchema`. شناسه‌های پایدار `#org`، `#business`، `#website`.

**نکتهٔ مثبت مهم:** هیچ `aggregateRating` جعلی وجود ندارد. این یعنی ریسک جریمهٔ اسکیمای گمراه‌کننده صفر است.

**نقص:** `sameAs` خالی است و `streetAddress` در `config/site.ts` رشتهٔ خالی است → موجودیت محلی ضعیف.

## ۱۳) کنونیکال

`canonicalPath` + `trailingSlash: true` سازگار است. `public/_redirects` فقط یک ریدایرکت دارد: `/services/khodrobar/ → /khodrobar/ 301`. زنجیرهٔ ریدایرکت دیده نشد.

## ۱۴) نقشهٔ سایت

`app/sitemap.ts` با ۱۴ ردیف ثابت + تولید خودکار همهٔ مسیرهای پویا. تاریخ‌ها ثابت‌اند (`SEO_SPRINT_DATE`، `PHOTO_SPRINT_DATE`) که برای سایت استاتیک منطقی است.

## ۱۵) robots

`app/robots.ts`: `Disallow` برای `/admin/`، `/api/admin/`، `/pricing-admin/`، `/dashboard/pricing/`. آدرس sitemap اعلام شده. **هیچ `noindex` تصادفی روی صفحات عمومی پیدا نشد.**

## ۱۶) معماری Cloudflare

- `functions/_middleware.ts` + `server/access.ts`: راستی‌آزمایی JWT مربوط به Cloudflare Access با JWKS کش‌شده در KV
- `functions/api/pricing.ts`: خواندن عمومی پیکربندی با کش ۶۰ ثانیه
- `functions/api/admin/pricing/{index,history,restore}.ts` + `whoami.ts`: نوشتن محافظت‌شده
- `public/_headers`: سرصفحه‌های امنیتی و کش

**ارزیابی:** جداسازی خواندن عمومی از نوشتن ادمین درست انجام شده. هیچ نشت کلید یا داده‌ٔ حساس در باندل کلاینت پیدا نشد.

## ۱۷) معماری تصویر

`public/images/` = **۷۹ فایل** در قالب‌های avif/webp/jpg و عرض‌های 400/640/960/1080 + `og-default.jpg`. `content/gallery.ts` (۵۶۷ خط) ۱۲ عکس واقعی از عملیات سیروان را با کپشن نگه می‌دارد. `components/media/SirvanImage.tsx` ابعاد صریح می‌دهد (خوب برای CLS). اسکریپت‌های `check-images.mjs` و `optimize-images.mjs` موجودند.

**ارزیابی: این بهترین دارایی سایت است** و کمتر از توانش استفاده شده — عکس‌های واقعی فقط در گالری متمرکز شده‌اند.

## ۱۸) معماری کارایی

خروجی استاتیک + کامپوننت‌های سروری به‌صورت پیش‌فرض. `"use client"` فقط جایی که تعامل هست (برآوردگر، مقایسه، نقشه، پنل ادمین). ابعاد صریح تصاویر → CLS پایین. نقشه (MapLibre) سنگین‌ترین بخش کلاینت است و فقط در صفحات لازم بارگذاری می‌شود.

## ۱۹) بدهی فنی موجود

1. **`tsconfig.tsbuildinfo` (۶۱۳٬۴۵۲ بایت) کامیت شده** با وجود اینکه در `.gitignore` هست → باید از ایندکس گیت حذف شود
2. `keywords` در متادیتا بی‌اثر است (گوگل سال‌هاست نادیده می‌گیرد) — بی‌ضرر ولی نویز
3. ۶ مقالهٔ نوشته‌شده اما منتشرنشده
4. ۴ سرویس قیمت‌دار بدون صفحه
5. دو مدل دستهٔ خودرو (برآوردگر ۸تایی، مقایسه ۵تایی) که با هم همگام نیستند
6. `content/testimonials.ts` عمداً خالی است — درست از نظر صداقت، ولی جای سیگنال اعتماد خالی مانده
7. **خطر بیلد:** هر تغییر در `package.json` بدون به‌روزرسانی `package-lock.json` باعث شکست `npm ci` در Cloudflare می‌شود (این اتفاق قبلاً افتاد)

## ۲۰) ریسک‌های SEO

| # | ریسک | شدت |
|---|---|---|
| ۱ | **۱۹ صفحهٔ کم‌عمق و تقریباً هم‌شکل** (۸ شهری + ۱۱ مسیری) از حدود ۶۲ صفحه = ۳۱٪ کل سایت | بالا |
| ۲ | **نبود موجودیت برند**: جست‌وجوی «خودروبر سیروان» هیچ نتیجه‌ای از دامنه برنمی‌گرداند | بالا |
| ۳ | **صفحهٔ `/pricing/` بدون عدد** درحالی‌که رقبا صفحات نرخ عددی دارند و همان‌ها رتبه می‌گیرند | بالا |
| ۴ | **ادعای «کمتر از ۳۰ دقیقه»** که با دادهٔ خود سایت (۲۰ تا ۴۵ دقیقه) در تضاد بود | بالا (رفع شد) |
| ۵ | نبود `sameAs` و `streetAddress` → سیگنال محلی ضعیف | متوسط |
| ۶ | هم‌نوع‌خواری احتمالی بین `/khodrobar/`، `/services/khodrobar` (ریدایرکت‌شده) و سگمنت‌ها | متوسط |
| ۷ | بک‌لینک بیرونی تقریباً صفر؛ رقبا دامنه‌های ۵ تا ۱۰ ساله دارند | متوسط (زمان‌بر) |
| ۸ | سن دامنه یک ماه — بخشی از مسئله صرفاً «هنوز زود است» | ذاتی |

## ۲۱) شکاف‌های کسب‌وکاری و محتوایی

1. **حمل ویژه** (ون، مینی‌بوس، کامیونت، آمبولانس، بابکت، مینی‌بیل، لیفتراک) در سایت وجود نداشت درحالی‌که تقاضای واقعی دارد → در این اسپرینت اضافه شد
2. **وینچ/رهاسازی** و **حمل موتورسیکلت** قیمت دارند ولی صفحه ندارند
3. **صفحهٔ نرخ‌نامه** بدون عدد است؛ رقیب `mdotcar.com/pricing` و `yadak-kesh.ir` دقیقاً با همین نوع صفحه رتبه می‌گیرند
4. **نشانی فیزیکی** ثبت نشده → نمی‌توان LocalBusiness کامل و پروفایل کسب‌وکار گوگل ساخت
5. **نظرات مشتری واقعی** جمع‌آوری نشده
6. عکس‌های واقعی به صفحات سرویس و مقالات گره نخورده‌اند
