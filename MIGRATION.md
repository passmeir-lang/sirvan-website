
# MIGRATION.md
# راهنمای میگریشن — افزودن موتور تعرفه‌گذاری دیسپچ

## مراحل

### مرحله 1: اضافه کردن فایل تعرفه

۱. پوشه `pricing/` را در ریشه پروژه بسازید:

```
pricing/
  base-routes.ts    <-- جدول تعرفه رسمی — همین فایل تحویل داده شد
  DISPATCH-PRICING.md
```

۲. فایل `pricing/base-routes.ts` را کپی کنید.

---

### مرحله 2: تغییرات config/pricing.ts

**هشدار**: هرگز فایل pricing.ts را کاملا بازنویسی نکنید. فقط تغییرات هدفمند زیر را اعمال کنید.

#### [A] اضافه کردن import (ابتدای فایل, بعد از هر import موجود)

```typescript
import { findBaseRoute } from "@/pricing/base-routes"
```

#### [B] اضافه به `RateKey` (Lines ~461)
بعد از `| "tollPerKmIntercity"` اضافه کنید:

```typescript
  | "cityPickupFee"
  | "intercityIncludedKm"
  | "extraKmRate"
  | "insuranceFixed"
  | "insurancePct"
  | "insuranceMin"
  | "waybillFixed"
  | "waybillPct"
  | "waybillPerKm"
  | "commercialMultiplier"
  | "importedMultiplier"
  | "steepParkingFee"
  | "companyAdjustmentPct"
```

#### [C] اضافه به `sharedRates` (Lines ~745 - قبل از بستن `}`)

محتویات `pricing-additions.ts` بخش [C] را اضافه کنید.

#### [D] اضافه کردن `dispatchConfig` (بعد از `sharedRates`)

```typescript
export const dispatchConfig = {
  insuranceMode: "automatic" as "fixed" | "percentage" | "automatic",
  waybillMode: "fixed" as "fixed" | "percentage" | "per_distance",
} as const
```

#### [E] `VehicleTypeId` (Line ~766 - بعد از `| "electric"`)

```typescript
  | "commercial"
  | "imported"
```

#### [F] `ConditionId` (Line ~768 - جایگزینی کامل)

```typescript
export type ConditionId =
  | "running"
  | "not-running"
  | "locked-wheels"
  | "no-wheels"
  | "accident"
  | "low-clearance"
  | "steep-parking"
```

#### [G] تابع `vehicleMultiplier` (Line ~1898 - بعد از `case "electric"`)

```typescript
    case "commercial":
      return rates.commercialMultiplier
    case "imported":
      return rates.importedMultiplier
```

#### [H] `vehicleLabels` (Line ~1913 - بعد از `electric`)

```typescript
  commercial: "تجاری / سنگین",
  imported:   "وارداتی",
```

#### [I] `conditionFactors` (Line ~1921 - بعد از `"low-clearance": 1.15`)

```typescript
  "locked-wheels": 1.3,
  "no-wheels":     1.5,
  "steep-parking": 1.2,
```

#### [J] `conditionLabels` (Line ~1928 - بعد از `"low-clearance"`)

```typescript
  "locked-wheels": "چرخ قفل",
  "no-wheels":     "بدون چرخ",
  "steep-parking": "پارکینگ شیب‌دار",
```

#### [K] `pricingConfig.vehicleFactors` (Line ~2288 - بعد از `electric`)

```typescript
  commercial: servicePricing.kafi.rates.commercialMultiplier,
  imported:   servicePricing.kafi.rates.importedMultiplier,
```

#### [L] `ServiceEstimateInput` (Line ~1861 - بعد از `arrivalDistanceKm`)

```typescript
  destinationCityName?: string
  vehicleValue?: number
  cityPickup?: boolean
  steepParking?: boolean
```

#### [M] `calculateServiceEstimate` — سه نقطه تغییر

جزئیات کامل در `pricing-additions.ts` بخش [M] موجود است.

---

### مرحله 3: اضافه کردن scripts/update-prices.mjs

فایل `scripts/update-prices.mjs` را کپی کنید.

### مرحله 4: به‌روزرسانی package.json

به بخش `scripts` اضافه کنید:

```json
"update-prices": "node scripts/update-prices.mjs"
```

### مرحله 5: بررسی TypeScript

```bash
npx tsc --noEmit
```

### مرحله 6: آزمایش سایت

```bash
npm run build
```

### مرحله 7: اضافه به changelog
ورودیه v4 را به `config/PRICING-CHANGELOG.md` اضافه کنید.

---

## سازگاری با گذشته

- `calculateEstimate` — بدون تغییر کار می‌کند (هیچ پارامتر جدیدی لازم ندارد)
- `calculateServiceEstimate` — در صورت نبود `destinationCityName`، `vehicleValue`، `cityPickup`، `steepParking` دقیقاً مثل قبل رفتار می‌کند
- تمام پارامترهای موجود (`baseFee`، `perKmCity`، درصدها) دست نخورده نشدند
- هچ مقدار پرایسی در کامپوننت‌ها هاردکد نشد
