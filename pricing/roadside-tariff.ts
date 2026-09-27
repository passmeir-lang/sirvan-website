/**
 * pricing/roadside-tariff.ts — تنها منبع رسمی تعرفه «تعمیر در محل»
 * ═══════════════════════════════════════════════════════════════════════════
 * رونوشت وفادار دو ستون برگه تعرفه انجمن امداد خودرو تهران و البرز که تا
 * امروز در برنامه استفاده نشده بودند:
 *
 *   ستون ۳) «اجرت خدمات ← تعمیرات فوری» — باطری به باطری، تعویض فیوز، عیب‌یابی
 *   ستون ۴) «تعمیر» — تعویض قطعات (پمپ بنزین، تسمه دینام، هرزگرد، واترپمپ،
 *            سیم کلاچ، استارت، دینام، ترموستات، رادیاتور، تسمه تایم …)
 *            به‌همراه پنچرگیری و تعویض زاپاس
 *
 * سند برای هر دو ستون و برای گروه‌های اول تا چهارم دقیقاً یک عدد چاپ کرده است:
 *
 *     ایاب و ذهاب  =  «۵۰۰ تومان»  →  ۵۰۰٬۰۰۰ تومان
 *     اجرت تعمیر   =  «توافقی»     →  هیچ عددی چاپ نشده است
 *
 * گروه پنجم (لکسوس، لندکروز، بنز شاسی، موهاوی، پاژن، نیسان پیکاپ …) در هر دو
 * ستون «توافقی» است؛ حتی ایاب و ذهاب هم عدد ندارد.
 *
 * قواعد این فایل — همان قواعد yadak-tariff.ts:
 *   ۱) هیچ عددی درون‌یابی یا «ساده‌سازی» نمی‌شود.
 *   ۲) «توافقی» هرگز به صفر یا به تخمین تبدیل نمی‌شود.
 *   ۳) اجرت تعمیر خودکار به فاکتور اضافه نمی‌شود؛ امدادگر پس از عیب‌یابی
 *      آن را با مشتری توافق می‌کند.
 *   ۴) ایاب و ذهاب سقف هم دارد: مبلغ اعلامی این سرویس‌ها هرگز از ۵۰۰٬۰۰۰
 *      تومان بیشتر نمی‌شود، چون در سند عدد دیگری برای آن وجود ندارد.
 */

import type { Confidence, EstimateWarning, Money, ServiceDefinition } from "./types"

/* ═══════════════════════════════════════════════════════════════════
   ۱) شناسنامه سند
   ═══════════════════════════════════════════════════════════════════ */

export const ROADSIDE_TARIFF_SOURCE =
  "برگه تعرفه انجمن امداد خودرو (جرثقیل‌داران و امدادگران) استان تهران و البرز — " +
  "ستون‌های «اجرت خدمات ← تعمیرات فوری» و «تعمیر»"

export const ROADSIDE_TARIFF_EFFECTIVE_DATE =
  "سال ۱۴۰۴ — طبق تیتر چاپ‌شده در بالای صفحه ۱"

/** «ایاب و ذهاب ۵۰۰ تومان» در سند = ۵۰۰٬۰۰۰ تومان (اعداد سند به هزار تومان چاپ شده‌اند) */
export const ROADSIDE_DISPATCH_FEE: Money = 500_000

export const ROADSIDE_DISPATCH_PRINTED_TEXT = "ایاب و ذهاب ۵۰۰ تومان"
export const ROADSIDE_LABOR_PRINTED_TEXT = "اجرت تعمیر توافقی"

/** متنی که در برآورد به مشتری و اپراتور نشان داده می‌شود */
export const ROADSIDE_LABOR_NOTE =
  "طبق نرخ‌نامه، تنها عدد قابل اعلام این سرویس «ایاب و ذهاب» است: ۵۰۰٬۰۰۰ تومان. " +
  "اجرت تعمیر در سند «توافقی» است و امدادگر آن را پس از عیب‌یابی در محل با مشتری توافق می‌کند؛ " +
  "پس این مبلغ خودکار به فاکتور اضافه نمی‌شود."

/**
 * ردیف «شرایط ویژه» صفحه ۲ سند (برف و باران ۲۰٪، ترافیک سنگین ۲۰٪،
 * ۱۲ شب تا ۶ صبح ۲۰٪، جاده کوهستانی ۳۰٪، بار و اضافه‌وزن توافقی) درصد افزایش
 * حمل است. روی «ایاب و ذهاب» تعمیر در محل اعمال نمی‌شود، چون سند برای این
 * ستون‌ها فقط همان یک عدد ۵۰۰٬۰۰۰ را چاپ کرده است.
 */
export const ROADSIDE_SPECIAL_CONDITIONS_NOTE =
  "درصدهای شرایط ویژه سند (برف و باران، ترافیک، شب، جاده کوهستانی) مربوط به ستون‌های حمل است " +
  "و روی ایاب و ذهاب ۵۰۰٬۰۰۰ تومانی تعمیر در محل اعمال نمی‌شود."

/* ═══════════════════════════════════════════════════════════════════
   ۲) نگاشت سرویس‌های برنامه به خانه‌های سند
   ═══════════════════════════════════════════════════════════════════ */

export type RoadsideTariffCell = {
  /** شناسه سرویس در پیکربندی برنامه */
  serviceId: string
  /** ستون سند */
  column: string
  /** متن چاپ‌شده همان خانه، بدون اصلاح */
  printedServiceText: string
  page: number
  confidence: Confidence
  /** ابهام همین ردیف */
  ambiguity: string
}

export const ROADSIDE_TARIFF_CELLS: RoadsideTariffCell[] = [
  {
    serviceId: "emdad",
    column: "اجرت خدمات ← تعمیرات فوری",
    printedServiceText: "عیب‌یابی",
    page: 1,
    confidence: "high",
    ambiguity:
      "سند «عیب‌یابی» را کنار باطری‌به‌باطری و تعویض فیوز در یک خانه گذاشته است؛ " +
      "هر سه یک ایاب و ذهاب دارند و اجرتشان توافقی است.",
  },
  {
    serviceId: "battery",
    column: "اجرت خدمات ← تعمیرات فوری",
    printedServiceText: "باطری به باطری / تعویض فیوز",
    page: 1,
    confidence: "high",
    ambiguity: "همان خانه سند؛ تفکیک باطری و فیوز در سند وجود ندارد.",
  },
  {
    serviceId: "repair",
    column: "تعمیر",
    printedServiceText:
      "تعویض (پمپ بنزین، تسمه دینام، هرزگرد، واترپمپ، روغن، سیم کلاچ، خارکلاچ، استارت، دینام، " +
      "ترموستات، صافی بنزین، فیلتر، شلنگ آب و بنزین، رادیاتور، تسمه تایم، فویل سرسیلندر) — " +
      "پنچرگیری و تعویض زاپاس",
    page: 1,
    confidence: "high",
    ambiguity:
      "متن این ستون در PDF شکسته و نیمه‌خواناست، ولی هر چهار گروه یک عدد دارند: " +
      "ایاب و ذهاب ۵۰۰ و اجرت توافقی.",
  },
]

export const ROADSIDE_TARIFF_SERVICE_IDS: string[] = ROADSIDE_TARIFF_CELLS.map(
  (c) => c.serviceId,
)

/**
 * سرویس‌هایی که در این نرخ‌نامه هیچ ستونی ندارند و قیمتشان «سیاست شرکت» است.
 * وینچ و رهاسازی در سند نیامده؛ پس نه با نرخ‌نامه تطبیق داده می‌شود و نه
 * باید به ۵۰۰٬۰۰۰ کاهش پیدا کند.
 */
export const ROADSIDE_OUT_OF_SHEET_SERVICE_IDS: string[] = ["winch"]

export function isRoadsideTariffService(serviceId: string | null | undefined): boolean {
  if (!serviceId) return false
  return ROADSIDE_TARIFF_SERVICE_IDS.includes(serviceId)
}

export function findRoadsideCell(serviceId: string): RoadsideTariffCell | undefined {
  return ROADSIDE_TARIFF_CELLS.find((c) => c.serviceId === serviceId)
}

/** یادداشت «اجرت توافقی» برای اضافه شدن به هشدارهای برآورد */
export function roadsideLaborWarning(): EstimateWarning {
  return { level: "info", message: ROADSIDE_LABOR_NOTE }
}

/* ═══════════════════════════════════════════════════════════════════
   ۳) قفل نرخ‌نامه روی سرویس‌ها
   ═══════════════════════════════════════════════════════════════════ */

/**
 * سرویس‌های تعمیر در محل را با سند هم‌تراز می‌کند:
 *   • قیمت پایه و حداقل و سقف = ۵۰۰٬۰۰۰ تومان (ایاب و ذهاب سند)
 *   • نرخ کیلومتری = ندارد (سند برای این ستون‌ها کیلومتری چاپ نکرده است)
 *   • ضریب سرویس = ۱ (هیچ ضریبی در سند نیست)
 *   • جدول تعرفه شهرها = خاموش (آن جدول مخصوص حمل است)
 *
 * چرا سقف هم گذاشته می‌شود؟ چون تنها عدد چاپ‌شده همین است؛ اگر حداقل عمومی
 * فاکتور یا یک ضریب عمومی مبلغ را بالا ببرد، مشتری عددی می‌بیند که در
 * نرخ‌نامه وجود ندارد.
 */
export function normalizeRoadsideServices(
  services: ServiceDefinition[],
): ServiceDefinition[] {
  return services.map((service) => {
    if (!isRoadsideTariffService(service.id)) return service
    return {
      ...service,
      basePrice: ROADSIDE_DISPATCH_FEE,
      perKm: null,
      minPrice: ROADSIDE_DISPATCH_FEE,
      maxPrice: ROADSIDE_DISPATCH_FEE,
      coefficient: 1,
      useCityTariff: false,
    }
  })
}

/** آشکارساز انحراف — اگر عددی از سند فاصله بگیرد، پنل مدیریت خطا نشان می‌دهد */
export function checkRoadsideTariff(services: ServiceDefinition[]): string[] {
  const issues: string[] = []
  for (const cell of ROADSIDE_TARIFF_CELLS) {
    const service = services.find((s) => s.id === cell.serviceId)
    if (!service) {
      issues.push(
        `سرویس «${cell.serviceId}» که در نرخ‌نامه ستون «${cell.column}» را دارد، در فهرست سرویس‌ها نیست.`,
      )
      continue
    }
    const label = service.title || service.id
    if (service.basePrice !== ROADSIDE_DISPATCH_FEE) {
      issues.push(
        `قیمت پایه «${label}» باید دقیقاً ۵۰۰٬۰۰۰ تومان (ایاب و ذهاب نرخ‌نامه) باشد، ولی ${service.basePrice} است.`,
      )
    }
    if (
      service.minPrice !== ROADSIDE_DISPATCH_FEE ||
      service.maxPrice !== ROADSIDE_DISPATCH_FEE
    ) {
      issues.push(
        `حداقل و سقف «${label}» باید هر دو ۵۰۰٬۰۰۰ تومان باشد تا مبلغ اعلامی از نرخ‌نامه بیشتر نشود.`,
      )
    }
    if (service.perKm != null && service.perKm > 0) {
      issues.push(
        `«${label}» نرخ کیلومتری دارد، ولی نرخ‌نامه برای ستون «${cell.column}» هیچ کیلومتری چاپ نکرده است.`,
      )
    }
    if (service.coefficient !== 1) {
      issues.push(
        `ضریب «${label}» باید ۱ باشد؛ نرخ‌نامه برای تعمیر در محل هیچ ضریبی ندارد.`,
      )
    }
  }
  return issues
}
