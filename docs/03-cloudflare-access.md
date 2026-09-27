# ۰۳ — پیکربندی Cloudflare Access

این مرحله پنل مدیریت را قفل می‌کند. **تا قبل از انجام این مرحله، سایت را منتشر نکنید.**

## ۱) ساخت اپلیکیشن Access

1. به `one.dash.cloudflare.com` بروید (Zero Trust)
2. **Access ← Applications ← Add an application ← Self-hosted**

| فیلد               | مقدار                  |
| ------------------ | ---------------------- |
| Application name   | `Sirvan Pricing Admin` |
| Session duration   | `24 hours`             |
| Subdomain / Domain | دامنه‌ی سایت شما       |
| Path               | `admin`                |

## ۲) مسیرهایی که باید محافظت شوند

برای هر مسیر یک application بسازید (یا یک application با چند دامنه):

```
/admin/*
/api/admin/*
/pricing-admin/*
/dashboard/pricing/*
```

دو مسیر آخر الان وجود ندارند؛ عمداً محافظت می‌شوند تا اگر روزی ساخته شدند،
از روز اول قفل باشند.

## ۳) قانون دسترسی

**Policies ← Add a policy**

| فیلد             | مقدار        |
| ---------------- | ------------ |
| Policy name      | `Owner only` |
| Action           | `Allow`      |
| Include ← Emails | ایمیل خودتان |

برای چند نفر از **Emails** یا **Email domain** استفاده کنید.

پیشنهاد: یک قانون دوم با Action = `Block` و Include = `Everyone` در انتهای فهرست.

## ۴) گرفتن دو مقداری که کد لازم دارد

### ACCESS_TEAM_DOMAIN

در Zero Trust ← **Settings ← Custom Pages** (یا بالای صفحه) دامنه‌ی تیم را می‌بینید:

```
sirvan.cloudflareaccess.com
```

بدون `https://` وارد کنید.

### ACCESS_AUD

در صفحه‌ی خود اپلیکیشن ← **Overview ← Application Audience (AUD) Tag**
یک رشته‌ی بلند هگزادسیمال است. کپی کنید.

## ۵) ثبت مقادیر در پروژه

**Workers & Pages ← پروژه ← Settings ← Variables and Secrets**

| نام                  | مقدار                         |
| -------------------- | ----------------------------- |
| `ACCESS_TEAM_DOMAIN` | `sirvan.cloudflareaccess.com` |
| `ACCESS_AUD`         | برچسب AUD                     |
| `ENVIRONMENT`        | `production`                  |

سپس یک بار دیگر منتشر کنید تا متغیرها اعمال شوند.

## چرا دو بار احراز هویت؟

Cloudflare Access جلوی در را می‌گیرد. اما `server/access.ts` باز هم خودش امضای
توکن را می‌سنجد. دلیل:

- اگر روزی کسی قانون Access را اشتباه تغییر دهد
- اگر کسی مستقیم به آدرس API درخواست بزند

در هر دو حالت بدون امضای معتبر RS256 درخواست رد می‌شود.

## توسعه‌ی محلی بدون Access

```bash
cp .dev.vars.example .dev.vars
npm run pages:dev
```

در `.dev.vars` دو مقدار `ENVIRONMENT=development` و `ALLOW_INSECURE_LOCAL_ADMIN=true`
باید **همزمان** باشند تا دور زدن فعال شود. روی سرور واقعی هرگز این دو را با هم نگذارید.
