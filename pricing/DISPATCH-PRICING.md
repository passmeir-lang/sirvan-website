
# DISPATCH-PRICING.md
# مستند سیستم تعرفه‌گذاری دیسپچ — خودروبر سیروان

## خلاصه

| پارامتر | مقدار پیش‌فرض | محل تنظیم |
|---|---|---|
| قیمت پایه مقصد | جدول تعرفه رسمی | `pricing/base-routes.ts` |
| ورودیه تهران | ۴٬۰۰۰٬۰۰۰ تومان | `cityPickupFee` در `sharedRates` |
| نرخ کیلومتر مازاد | ۵۵٬۰۰۰ تومان | `extraKmRate` در `sharedRates` |
| بیمه | automatic (max 0.15% / 300K) | `insurancePct`, `insuranceMin` |
| بارنامه | ۲۰۰٬۰۰۰ ثابت | `waybillFixed` در `sharedRates` |
| شب‌کاری | +۲۰٪ (22:00☓06:00) | `nightMultiplier` در `sharedRates` |
| تعطیلات | +۱۵٪ | `holidayMultiplier` در `sharedRates` |
| خودرو تجاری | ×۱.۶ | `commercialMultiplier` |
| خودرو وارداتی | ×۱.۵ | `importedMultiplier` |
| چرخ قفل | ×۱.۳ | `conditionFactors["locked-wheels"]` |
| بدون چرخ | ×۱.۵ | `conditionFactors["no-wheels"]` |
| پارکینگ شیب‌دار | ۳۵۰٬۰۰۰ + ×۱.۲ | `steepParkingFee` + `conditionFactors` |
| تعدیل شرکت | ۰٪ (غیرفعال) | `companyAdjustmentPct` |

## فرمول محاسبه نهایی

```
FINAL PRICE =
  [ قیمت پایه مقصد (base-routes.ts) | baseFee ]
  + ورودیه تهران (cityPickup)
  + هزینه امداد (arrival)
  + مسافت مازاد (extraKmRate)
  + عوارض (toll)
  + افزودهها (parking, winch, waiting, stops, steepParking)
  -----------------------------------------------
  = SUBTOTAL
  x [ضریب نوع خودرو] x [ضریب وضعیت] x [شب/تعطیل/ترافیک]
  -----------------------------------------------
  = RAW TOTAL
  + بیمه حمل (insurance)
  + بارنامه رسمی (waybill)
  + تعدیل شرکت (companyAdj)
  -----------------------------------------------
  = FINAL BASE
  +/- 12% = priceLow / priceHigh
```

## جدول تعرفه — منبع

| جزئیات | مقدار |
|---|---|
| منبع | جدول تعرفه رسمی خودروبر سیروان |
| تاریخ تنظیم | ۱۴۰۵/۰۴/۲۵ |
| تاریخ بازنگری | ۱۴۰۵/۱۰/۲۵ |
| واحد | تومان |
| تعداد شهرهای بین‌شهری | ۲۱۵ |
| تعداد شهرهای استان تهران | ۴۲ |
| نکته | قیمت‌ها به میلیون تومان |

## توضیحات مبتنی بر فاصله

- `intercityIncludedKm = 0` (پیش‌فرض): قیمت جدول کل مسیر را پوشش می‌دهد
- `intercityIncludedKm = 400`: هر کیلومتر بیش از 400 با `extraKmRate` محاسبه می‌شود

## به‌روزرسانی تعرفه

```bash
# مشاهده وضعیت فعلی
npm run update-prices report

# مقایسه با داده‌های جدید
npm run update-prices diff research/tariff-1405-10.json

# اعمال با تایید
npm run update-prices apply research/tariff-1405-10.json --confirm
```
