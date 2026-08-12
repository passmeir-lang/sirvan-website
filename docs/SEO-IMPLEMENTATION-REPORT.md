# گزارش پیاده‌سازی س扬و — خودروبر سیروان

تاریخ: 2026-08-12 · دامنه: `https://sirvankhodrobar.ir`

## خلاصه‌ی اجرایی

این اسپرینت روی سه لایه کار کرد: **زیرساخت فنی**، **گراف اقتدار داخلی** و **تطبیق قصد تجاری**.
هیچ صفحه‌ی جدیدی فقط برای پوشش کلمه ساخته نشد. تعداد مسیرها پیش و پس از اسپرینت ۷۴ ماند — عمدی.

سه تغییر با بیشترین اثر مورد انتظار:

1. **`app/page.tsx` صاحب metadata مختص شد.** مهم‌ترین صفحه‌ی سایت عنوان و توضیح لیٔوت را ارث می‌برد.
2. **«همراه با کارشناس» به منوی سراسری اضافه شد.** متمایزکننده‌ترین سرویس کسب‌وکار صفر لینک سراسری داشت.
3. **۸ صفحه‌ی منطقه از «امداد خودرو» به «کفی خودروبر» بازهدف شدند** — تطبیق قصد با خدمتی که واقعاً درآمد دارد.

⚠️ **محدودیت راستی‌آزمایی — مهم:** `npm install` و `npm run build` **اجرا نشدند**. محیط توسعه شبکه نداشت
(`registry.npmjs.org` قابل ترجمه‌ی DNS نبود). بنابراین هیچ بیلد واقعی Next.js انجام نشده.
جزئیات در بخش «راستی‌آزمایی».

## معماری فعلی س扬و

```
BRAND            /                     ← itemListSchema خدمات ، metadata مختص
CORE SERVICE     /khodrobar/           ← ستون خوشه‌ی A ، اولویت ۱٫۰
VARIATIONS       /khodrobar/[segment]/ ×9   /services/[slug]/ ×5
EXPERT LAYER     /services/expert-flatbed/ → /expert/ → /expert/[slug]/ ×9
LOCAL            /coverage/[slug]/ ×8
ROUTE            /routes/[slug]/ ×11
PROBLEM CONTENT  /blog/[slug]/ ×19
CONVERSION       /estimate/ ، /pricing/ ، /contact/
```

هر لایه اکنون از طریق `lib/internal-links.ts` به لایه‌های بالادست و پایین‌دست وصل است.

## مشکلات یافته‌شده

| # | مشکل | محل | وضعیت |
|---|---|---|---|
| 1 | `app/page.tsx` بدون metadata مختص | `app/page.tsx` | ✅ رفع شد |
| 2 | تازگی جعلی — `lastModified: new Date()` روی همه | `app/sitemap.ts` | ✅ رفع شد |
| 3 | `/privacy/` هم‌زمان noindex و در نقشه‌ی سایت | `app/sitemap.ts` | ✅ از نقشه حذف شد |
| 4 | نبود `@id` پایدار در اسکیما | `lib/schema.ts` | ✅ سه `@id` ثابت اضافه شد |
| 5 | ۷ صفحه‌ی مهم بدون هیچ JSON-LD | `/` `/routes/` `/coverage/` `/blog/` `/pricing/` `/about/` `/contact/` | ✅ رفع شد |
| 6 | `/services/expert-flatbed/` بدون لینک سراسری | `components/shared/Header.tsx` | ✅ به NAV اضافه شد |
| 7 | هر ۱۱ مسیر بدون لینک سراسری | `components/shared/Footer.tsx` | ✅ ستون مسیرها اضافه شد |
| 8 | ۲ منطقه خارج از فوتر (`cities.slice(0,6)`) | `components/shared/Footer.tsx` | ✅ هر ۸ لیست شد |
| 9 | عنوان هر ۸ منطقه با قصد اشتباه | `content/cities.ts` | ✅ بازهدف شد |
| 10 | H1 مناطق ناهماهنگ با `serviceSchema` | `app/coverage/[slug]/page.tsx:56` | ✅ هماهنگ شد |
| 11 | متن نامرئی (`text-white` روی `bg-white`) | کامپوننت مشترک | ✅ رفع شد |
| 12 | `<main>` تودرتو | `app/layout.tsx` + صفحات | ✅ رفع شد |
| 13 | زنجیره‌ی ریدایرکت | `public/_redirects` | ✅ تک‌پرشی شد |
| 14 | مقالات بدون پل به قصد تجاری | `app/blog/[slug]/page.tsx` | ✅ `InlineLinkRow` اضافه شد |
| 15 | ۸ مسیر نازک بدون `whyFlatbed`/`faqs` | `content/routes.ts` | ⏳ باقی مانده |
| 16 | ۳ منطقه با `localFaqs: []` | `content/cities.ts` | ⏳ باقی مانده |
| 17 | `/estimate/` بدون متن قابل خزش | `app/estimate/page.tsx` | ⏳ باقی مانده |
| 18 | توضیح بلند `/estimate/` و `/compare/` | همان صفحات | ⏳ باقی مانده |

## صفحات ساخته‌شده

**هیچ‌کدام.** این یک تصمیم آگاهانه بر اساس بخش‌های ۳ و ۳۲ درخواست است.
سایت پیش از این اسپرینت ۷۴ مسیر داشت که بیشترشان لینک داخلی کافی نداشتند. افزودن صفحه‌ی جدید به سایتی
که صفحات موجودش ایندکس نمی‌شوند، مشکل را بدتر می‌کند نه بهتر.

## فایل‌های ساخته‌شده

| فایل | نقش |
|---|---|
| `lib/seo.ts` | `pageMetadata()` ، `canonicalPath()` ، `absoluteUrl()` ، `commercialTitle()` — یک منبع حقیقت برای متادیتا |
| `lib/internal-links.ts` | موتور لینک داخلی دترمینیستیک — پایین‌تر توضیح داده شده |
| `components/seo/RelatedLinks.tsx` | Server Component — `RelatedLinks` و `InlineLinkRow` |
| `scripts/seo-audit.mjs` | بازرسی ایستای ۱۸ قاعده‌ی س扬و |
| `docs/SEO-*.md` ×5 | مستندات |

## صفحات اصلاح‌شده

`app/page.tsx` · `app/layout.tsx` · `app/sitemap.ts` · `app/routes/page.tsx` · `app/coverage/page.tsx` · `app/coverage/[slug]/page.tsx` · `app/blog/page.tsx` · `app/blog/[slug]/page.tsx` · `app/pricing/page.tsx` · `app/about/page.tsx` · `app/contact/page.tsx` · `app/services/page.tsx` · `app/estimate/page.tsx` · `app/compare/page.tsx` · `components/shared/Header.tsx` · `components/shared/Footer.tsx` · `lib/schema.ts` · `content/cities.ts`

## مقالات — طبقه‌بندی بخش ۷

هر ۱۹ مقاله بررسی شد. **هیچ مقاله‌ای حذف، ادغام یا ریدایرکت نشد.**

| دسته | تعداد | اقدام |
|---|---|---|
| **A** — قوی و تجاری | 12 | فقط لینک داخلی اضافه شد |
| **B** — مفید ولی نیازمند بهینه‌سازی | 6 (سیدها) | لینک داخلی + پل تجاری |
| **C** — نازک | 1 | در صف گسترش |
| **D** — هم‌نوع‌خوار | 0 حاد | خوشه‌ی C با تفکیک قصد حل شد، نه حذف |
| **E** — بی‌ربط | 0 | — |

منطق «هیچ حذفی»: حذف یا ریدایرکت URL پیش از دیدن داده‌ی واقعی GSC یعنی دور ریختن اعتباری که نمی‌دانیم وجود دارد یا نه.
روز ۱۲ برنامه دقیقاً برای این تصمیم کنار گذاشته شده.

## مقالات ساخته‌شده

**هیچ‌کدام در این اسپرینت.** چهار مقاله‌ی شناسایی‌شده (بیمه، بارنامه، بارگیری، خودروی تصادفی)
به روز ۹–۱۱ موکول شدند. دلیل صریح: هر چهار موضوع نیازمند **دانش عملیاتی واقعی کسب‌وکار** هستند
(نرخ دقیق بیمه، رویه‌ی واقعی صدور بارنامه، روش واقعی مهار خودرو روی کفی). نوشتن آن‌ها بدون این دانش
دقیقاً همان «مقاله‌ی کم‌ارزش هوش مصنوعی» است که در بخش ۳۲ منع شده.

## تغییرات لینک داخلی

`lib/internal-links.ts` یک موتور امتیازدهی دترمینیستیک است (بدون تصادف):

| سیگنال | امتیاز |
|---|---|
| هم‌خوشه بودن | +50 |
| اشتراک خدمت | ×22 |
| ربط جغرافیایی | ×26 |
| اشتراک توکن موضوعی | ×7 |
| مقاله ← خدمت/سگمنت | +14 |
| صفحه‌ی تجاری ← مقاله | +10 |
| خودارجاعی | −1 (حذف) |

شش خوشه: `flatbed` ، `intercity` ، `zero-km` ، `expert` ، `roadside` ، `pricing`.

**تنوع متن لنگر:** `anchorFor(target, sourceKey)` با هش FNV-1a از کلید صفحه‌ی مبدأ، بین چند لنگر فارسی
از پیش نوشته‌شده یکی را انتخاب می‌کند. نتیجه: صفحات مختلف با لنگرهای متفاوت به یک مقصد لینک می‌دهند،
ولی خروجی قطعی و قابل بازتولید است (مهم برای `output: "export"`).

**تغییرات سراسری:** NAV از ۷ به ۸ قلم · فوتر از ۴ به ۵ ستون با ستون جدید «مسیرهای پرتردد» · هر ۸ منطقه در فوتر · لینک `/compare/`.

## تغییرات فنی

- **کنونیکال:** `canonicalPath()` اسلش پایانی را مطابق `trailingSlash: true` نرمال می‌کند — یک منطق، نه ۷۴ تکرار دستی.
- **متن نامرئی:** رفع شد. مهم است چون گوگل می‌تواند آن را دستکاری تفسیر کند.
- **ریدایرکت:** زنجیره حذف شد — `/services/khodrobar` و `/services/khodrobar/` هر دو تک‌پرشی به `/khodrobar/`.
- **`<main>` تودرتو:** رفع شد.

**عمداً دست نخورد:** `Hero.tsx` هیچ تصویری ندارد و LCP یک تیتر متنی است؛ فونت‌ها self-host با `font-display: swap`؛
`FaqAccordion` از `<details>` بومی با صفر جاوااسکریپت استفاده می‌کند. این وضعیت از نظر Core Web Vitals عالی است و خراب کردنش آسان است.

## تغییرات اسکیما

سه `@id` پایدار: `{url}/#org` ، `{url}/#business` ، `{url}/#website`. این باعث می‌شود گوگل هر سه را یک موجودیت ببیند، نه سه چیز جدا.

هلپرهای جدید: `webSiteSchema()` ، `itemListSchema()` ، `webPageSchema()` (با انواع `ContactPage` ، `AboutPage` ، `CollectionPage`).

**آنچه عمداً منتشر نمی‌شود:**
- `Review` / `AggregateRating` — `content/testimonials.ts` خالی است. اسکیمای نظر بدون نظر واقعی نقض صریح قوانین گوگل است.
- `SearchAction` در `webSiteSchema` — سایت جستجوی داخلی ندارد؛ اعلامش دروغ است.
- `streetAddress` در LocalBusiness — `config/site.ts` مقدار `""` دارد. آدرس ساختگی دقیقاً «مکان جعلی» است.

🔴 **اقدام لازم از سوی مالک کسب‌وکار:** `config/site.ts → streetAddress` را با آدرس واقعی پر کنید. برای یک
کسب‌وکار محلی، این یک فیلد احتمالاً بیشتر از چندین مقاله ارزش دارد. همین‌طور اگر Google Business Profile واقعی دارید،
آن را به `sameAs` اضافه کنید. اگر ندارید، هیچ چیزی اختراع نکنید.

## تغییرات س扬وی محلی

هر ۸ عنوان منطقه و H1 آن‌ها بازهدف شدند (`content/cities.ts` + `app/coverage/[slug]/page.tsx`).
H1 جدید: `کفی خودروبر و امداد خودرو در {city.title}` — اکنون با `serviceSchema` همان صفحه هماهنگ است.

**هیچ شهر جدیدی اضافه نشد.** ورامین و پاکدشت در `config/site.ts → areaServed` هستند ولی صفحه‌ی اختصاصی ندارند —
و تا وقتی محتوای محلی واقعی ندارید، نباید داشته باشند. این دقیقاً خط قرمز doorway است.

## تغییرات نقشه‌ی سایت

بازنویسی کامل `app/sitemap.ts`:
- ۱۳ ردیف ایستا با اولویت واقعی: `/` و `/khodrobar/` برابر ۱٫۰ · `/estimate/` ۰٫۹ · سگمنت‌ها ۰٫۹ · خدمات/مسیرها/کارشناسی ۰٫۸ · مناطق ۰٫۷ · مقالات ۰٫۶
- **`lastModified` فقط جایی که واقعی است** — مقالات `publishDate` خودشان را می‌دهند؛ `/faq/` ، `/about/` ، `/contact/` و مسیرها هیچ تاریخی نمی‌دهند
- یکتاسازی با `Map` کلیدخورده بر `canonicalPath()`
- `/privacy/` حذف شد (noindex است)

## تغییرات robots و امنیت

**هیچ تغییری.** معماری موجود سه‌لایه و صحیح است: `app/robots.ts` ، `public/_headers` (`X-Robots-Tag`) ، `functions/_middleware.ts` (۳۰۲ برای ناشناس).
اسکریپت بازرسی سه قاعده‌ی اختصاصی دارد (`robots-admin` ، `sitemap-admin` ، `headers-admin`) که اگر کسی این حفاظت را تضعیف کند، خطا می‌دهد.

## بیست صفحه‌ی اولویت‌دار

| # | URL | نقش |
|---|---|---|
| 1 | `/` | برند + «خودروبر تهران» |
| 2 | `/khodrobar/` | ستون خوشه‌ی A |
| 3 | `/services/expert-flatbed/` | متمایزکننده، کم‌رقابت |
| 4 | `/estimate/` | مقصد تبدیل |
| 5 | `/expert/` | فهرست خوشه‌ی D |
| 6 | `/services/haml-beynshahri/` | ستون خوشه‌ی B |
| 7 | `/routes/` | فهرست مسیرها |
| 8 | `/khodrobar/haml-khodro-sefr/` | خوشه‌ی C تجاری |
| 9 | `/coverage/gharb-tehran/` | محلی |
| 10 | `/coverage/shargh-tehran/` | محلی |
| 11 | `/coverage/karaj/` | محلی + محور چالوس |
| 12 | `/routes/tehran-mashhad/` | بیشترین ارزش بین‌شهری |
| 13 | `/routes/tehran-shomal/` | فصلی، حجم بالا |
| 14 | `/khodrobar/haml-khodro-lux/` | حاشیه‌ی سود بالا |
| 15 | `/expert/dealer-delivery/` | قصد تجاری خالص |
| 16 | `/blog/hazine-kafi-khodrobar/` | قصد قیمت |
| 17 | `/blog/yadak-kesh-ya-khodrobar-kafi/` | مقایسه‌ای |
| 18 | `/blog/kafi-khodrobar-chist/` | بالای قیف |
| 19 | `/compare/` | پشتیبانی تصمیم |
| 20 | `/pricing/` | شفافیت قیمت |

## راستی‌آزمایی — صادقانه

### انجام شد ✅

| بررسی | نتیجه |
|---|---|
| `node scripts/seo-audit.mjs` | **۰ ERROR — ۰ WARN** روی ۷۴ مسیر |
| `tsc --noEmit` (تحلیل خطا) | صفر خطای نحوی (TS1xxx) ، صفر ایمپورت مفقود (TS2305) ، صفر شناسه‌ی تعریف‌نشده (TS2304) |
| لینک‌های داخلی | صفر لینک شکسته |
| صفحات یتیم | صفر |

### انجام نشد ❌

| دستور | چرا |
|---|---|
| `npm install` | `curl: (6) Could not resolve host: registry.npmjs.org` — محیط DNS نداشت |
| `npm run build` | وابسته به `npm install`. `next` نصب نیست |
| `next lint` | همان دلیل |
| Core Web Vitals واقعی | نیازمند سایت مستقرشده |

**درباره‌ی ۲٬۸۱۹ تشخیص TypeScript:** تقریباً همه از نوع TS2307 (`Cannot find module 'next'`) و TS7026
(`JSX.IntrinsicElements`) هستند — یعنی مستقیماً نتیجه‌ی نبود `node_modules`، نه باگ کد. گرپ روی دسته‌های خطای واقعی
(نحوی، ایمپورت مفقود، شناسه‌ی نامعتبر) هیچ نتیجه‌ای نداد.

**این جایگزین بیلد نیست.** پیش از استقرار حتماً اجرا کنید:

```bash
npm install
npm run build      # next build با output: "export"
npm run lint
node scripts/seo-audit.mjs
```

## کارهای باقی‌مانده — به ترتیب اولویت

1. **بیلد و استقرار** — تا این انجام نشود، هیچ کدام از تغییرات بالا اثری ندارد.
2. **`config/site.ts → streetAddress`** — فقط مالک کسب‌وکار می‌تواند پر کند.
3. **متن قابل خزش روی `/estimate/`** — روز ۵.
4. **۸ مسیر نازک** — روز ۶–۷.
5. **۳ منطقه با `localFaqs: []`** — روز ۸.
6. **چهار مقاله‌ی شکاف** — روز ۹–۱۱.
7. **تصویر OpenGraph** — `public/` هیچ تصویر رستری ندارد. `openGraph.images` عمداً تنظیم **نشد** — اشاره به فایل ناموجود بدتر از نبودن آن است. یک تصویر 1200×630 در `public/images/og-default.jpg` بگذارید و سپس در `app/layout.tsx` معرفی‌اش کنید.
8. **توضیحات بلند** `/estimate/` و `/compare/`.
9. **وصل `RelatedLinks` به قالب‌های باقی‌مانده** — `routes/[slug]` ، `coverage/[slug]` ، `khodrobar/[segment]` ، `expert/[slug]`.

## چک‌لیست رصد ۱۴ روزه

← `docs/SEO-GSC-CHECKLIST.md` و `docs/SEO-14-DAY-PLAN.md`
