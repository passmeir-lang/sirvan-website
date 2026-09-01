/**
 * پیکربندی عمومی — چه چیزی به مرورگر هر بازدیدکننده می‌رسد
 * ═══════════════════════════════════════════════════════════
 *
 * `/api/pricing` تنها نقطه‌ی باز سایت است. پیش از این، کل پیکربندی مدیریت —
 * از جمله یادداشت‌های داخلی، متن ابهام‌های سند، تاریخ آخرین ویرایش هر ردیف و
 * جدول‌های بازنشسته — بدون فیلتر برای همه سرو می‌شد.
 *
 * قاعده‌ی این فایل: بازدیدکننده فقط چیزی را می‌گیرد که برآورد قیمتش به آن
 * نیاز دارد، به‌علاوه‌ی یک رشته‌ی منبع کوتاه تا هر عدد قابل ردیابی بماند.
 *
 * چه چیزی عمداً می‌ماند:
 *   • گروه‌های ۱ تا ۵ با ورودی، کیلومتری و ردیف‌های فرعی
 *   • کاتالوگ خودرو با نام‌های جایگزین (موتور جست‌وجوی فرم به آن نیاز دارد)
 *   • شرایط ویژه با درصد و متن چاپ‌شده
 *   • صفحه و ستون سند، تا زیر فاکتور بتوان نوشت «نرخ‌نامه — صفحه ۱»
 *
 * چه چیزی حذف می‌شود:
 *   • یادداشت‌های کارشناسی و بازسازی متن خراب فونت (notes)
 *   • متن ابهام‌ها و توضیح تبدیل واحد (ambiguity / unitConversion)
 *   • ردیف‌های غیرفعال‌شده‌ی کاتالوگ — قابل انتخاب نیستند، پس بی‌مصرف‌اند
 *   • جدول بازنشسته‌ی «اضافه‌بهای نوع خودرو» که موتور قیمت دیگر نمی‌خواندش
 *   • تاریخ ویرایش ردیف‌ها توسط مالک (updatedAt)
 *
 * چه چیزی حذف نمی‌شود و نباید بشود:
 *   conditionSurcharges زنده است — لایه‌ی «وضعیت خودرو» در موتور قیمت آن را
 *   می‌خواند. خالی کردنش قیمت را عوض می‌کند، نه فقط حجم پاسخ را.
 */

import type { PricingConfig } from "./types"
import type { YadakVehicle } from "./vehicle-catalog"
import type { YadakTariffProvenance } from "./yadak-tariff"

/**
 * از رد پای سند، فقط نشانی لازم برای نوشتن خط منبع را نگه می‌دارد.
 *
 * چرا کلیدها حذف نمی‌شوند و خالی می‌شوند: نوع داده در سرور و کلاینت یکی است.
 * اگر کلید را حذف کنیم، همان نوع دیگر برقرار نیست و بدنه‌ی پاسخ با تایپ‌ها
 * نمی‌خواند. خالی کردن، هم حجم را کم می‌کند و هم قرارداد را نمی‌شکند.
 */
function publicProvenance(p: YadakTariffProvenance): YadakTariffProvenance {
  return {
    page: p.page,
    column: p.column,
    printedEntryText: p.printedEntryText,
    printedPerKmText: "",
    unitConversion: "",
    confidence: p.confidence,
    ambiguity: "",
  }
}

/**
 * یک ردیف خودرو برای مصرف عمومی.
 *
 * `source` می‌ماند چون وقتی مدلی «نیازمند بررسی» است، همین رشته به مشتری
 * توضیح می‌دهد که تصمیم بر چه مبنایی گرفته شده. `aliases` هم می‌ماند چون
 * جست‌وجوی فارسی/لاتین فرم روی آن کار می‌کند.
 */
function publicVehicle(v: YadakVehicle): YadakVehicle {
  const row: YadakVehicle = { ...v, notes: "" }
  delete row.updatedAt
  return row
}

/** پیکربندی کامل مدیریت را به نسخه‌ی عمومی و سبک تبدیل می‌کند. */
export function toPublicConfig(config: PricingConfig): PricingConfig {
  const yk = config.yadakKesh
  return {
    ...config,
    yadakKesh: {
      ...yk,
      /* جدول بازنشسته — موتور قیمت یدک‌کش دیگر آن را نمی‌خواند */
      vehicleSurcharges: [],
      groups: (yk.groups ?? []).map((group) => ({
        ...group,
        printedVehicleExamples: "",
        notes: "",
        provenance: publicProvenance(group.provenance),
        variants: (group.variants ?? []).map((variant) => ({
          ...variant,
          notes: "",
          provenance: publicProvenance(variant.provenance),
        })),
      })),
      vehicles: (yk.vehicles ?? []).filter((v) => v.enabled).map(publicVehicle),
      document: { ...yk.document, verificationNote: "" },
    },
  }
}
