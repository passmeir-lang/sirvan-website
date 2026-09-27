# ۰۷ — راهنمای توسعه‌دهنده

## اجرای محلی

```bash
npm install
cp .dev.vars.example .dev.vars
npm run build
npm run pages:dev        # سایت + Functions + KV محلی
```

`npm run dev` فقط خود Next را بالا می‌آورد و **پوشه‌ی `functions/` را اجرا نمی‌کند**.
برای کار روی API حتماً `pages:dev`.

## قانون طلایی

> هیچ قیمتی را در کد ننویسید.

منبع حقیقت، KV است. `pricing/defaults.ts` فقط طناب نجات است.

## خواندن قیمت در یک کامپوننت

```tsx
import { usePricingConfig } from "@/lib/use-pricing-config"

const config = usePricingConfig()
```

همین. مقدار اولیه پیش‌فرض است، و بعد از رسیدن داده‌ی KV خودکار تازه می‌شود.

اگر می‌خواهید وضعیت را هم نشان دهید:

```tsx
import { usePricingConfigState } from "@/lib/use-pricing-config"

const { config, status, source, message } = usePricingConfigState()
// status: "loading" | "live" | "fallback" | "error"
```

## افزودن یک فیلد جدید به پیکربندی

ترتیب را رعایت کنید:

1. `pricing/types.ts` — فیلد را به نوع اضافه کنید
2. `pricing/defaults.ts` — مقدار پیش‌فرض بدهید
3. `pricing/schema-guard.ts` — قاعده‌ی اعتبارسنجی بدهید
4. `pricing/migrate.ts` — اگر فیلد اجباری است، برای داده‌ی قدیمی پرش کنید
5. `pricing/calculator.ts` — اگر در محاسبه اثر دارد
6. `components/admin/sections-*.tsx` — یک ورودی با راهنمای فارسی

مرحله‌ی ۴ را فراموش نکنید. داده‌ی داخل KV قدیمی است و باید مهاجرت کند.

## قراردادهای کد

| قانون                                     | دلیل                                     |
| ----------------------------------------- | ---------------------------------------- |
| `server/` و `functions/` فقط import نسبی  | پایپ‌لاین Pages از `@/` پشتیبانی نمی‌کند |
| هر فایل مسیر، فقط `onRequest` صادر می‌کند | کنترل دستی روش درخواست                   |
| کمکی‌ها خارج از `functions/`              | تا تصادفاً آدرس اینترنتی نشوند           |
| قیمت در localStorage کش نمی‌شود           | خطر نمایش قیمت کهنه                      |
| تایپ‌های Cloudflare در `server/env.d.ts`  | بدون وابستگی اضافی                       |

## افزودن یک نقطه‌ی API جدید

```ts
import { requireAdmin } from "../../../server/guard-request"
import { guarded, jsonResponse, methodNotAllowed } from "../../../server/http"

export const onRequest = guarded(async (context) => {
  if (context.request.method !== "GET") return methodNotAllowed(["GET"])
  const auth = await requireAdmin(context.request, context.env)
  if (!auth.ok) return auth.response
  return jsonResponse({ ok: true })
})
```

`guarded` هر خطای پیش‌بینی‌نشده را به خطای فارسی تمیز تبدیل می‌کند.

## بررسی تایپ‌ها

```bash
npx tsc --noEmit
```

## دو نکته‌ی مهم درباره‌ی وابستگی‌ها

1. `wrangler` عمداً به `devDependencies` اضافه **نشده**؛ اسکریپت‌ها با `npx` کار می‌کنند
   تا `package-lock.json` دست‌نخورده بماند و بیلد خراب نشود.
2. تایپ‌های Cloudflare دستی در `server/env.d.ts` نوشته شده‌اند، پس نیازی به
   `@cloudflare/workers-types` نیست.
