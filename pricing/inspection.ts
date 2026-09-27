/**
 * pricing/inspection.ts — موتور قیمت کارشناسی خودرو (سرویس «همراه با کارشناس»)
 * ═══════════════════════════════════════════════════════════════════════════
 * تنها مسئولیت: اعلام کارمزد کارشناسی خودرو، مستقل از هزینه حمل.
 *
 * ⚠️ قانون قیمت‌گذاری (دستور صریح کارفرما):
 *
 *   کارشناسی خودرو یک نرخ ثابت دارد: ۳٬۵۰۰٬۰۰۰ تومان.
 *   این عدد «در هر مسافت و هر شرایطی» یکسان است و هرگز بیشتر محاسبه نمی‌شود:
 *
 *     • مسافت و اعزام کارشناس  → بی‌اثر (رایگان، بدون نرخ کیلومتری)
 *     • نوع کارشناسی (صفر / کارکرده / وارداتی / لوکس) → بی‌اثر
 *     • ارزش خودرو و پله‌های ارزش → بی‌اثر (نه مبلغ ثابت، نه درصد)
 *     • کلاس خودرو (سواری، شاسی‌بلند، لوکس، برقی …) → بی‌اثر
 *     • نمایندگی / نمایشگاه / مزایده → بی‌اثر
 *     • گزارش کتبی و گزارش تصویری → داخل همین مبلغ، بدون هزینه اضافه
 *     • رزرو فوری، آخر هفته، تعطیل رسمی، شب → بی‌اثر
 *
 * چرا مستقل از حمل؟ چون مشتری ممکن است فقط کارشناسی بخواهد (خودرو را خودش می‌برد)،
 * فقط حمل بخواهد (خودرو را قبلاً دیده)، یا هر دو را با هم سفارش دهد. در هر سه
 * حالت، سهم کارشناسی در فاکتور دقیقاً همین نرخ ثابت است — نه بیشتر، نه کمتر.
 *
 * پیاده‌سازی این قانون سه لایه محافظ دارد تا با تغییر تنظیمات هم نشکند:
 *   ۱) `INSPECTION_FLAT_FEE` تنها منبع عدد است.
 *   ۲) `calculateInspection` هیچ اضافه‌بها و ضریبی را نمی‌خواند و همیشه همین عدد را برمی‌گرداند.
 *   ۳) `normalizeInspectionRules` هر پیکربندی ذخیره‌شده در KV یا ویرایش پنل را
 *      به همین مدل ثابت برمی‌گرداند، پس یک عدد قدیمی نمی‌تواند فاکتور را بالا ببرد.
 */

import { formatMoney } from "./format"
import type {
  EstimateRequest,
  InspectionRules,
  InspectionTypeId,
  InspectionTypeRule,
  InspectionValueBracket,
  Money,
  PriceLayer,
} from "./types"

/* ═══════════════════════════════════════════════════════════════════
   نرخ ثابت کارشناسی — تنها منبع حقیقت
   ═══════════════════════════════════════════════════════════════════ */

/**
 * کارمزد کارشناسی خودرو: ۳ میلیون و ۵۰۰ هزار تومان.
 *
 * این عدد تنها جایی است که مبلغ کارشناسی نوشته می‌شود. اگر روزی تغییر کرد،
 * فقط همین یک خط عوض می‌شود و کل سایت، پنل مدیریت، فرم برآورد و اسناد
 * خودکار با آن هم‌گام می‌شوند.
 *
 * توجه: عدد ۳٬۵۰۰٬۰۰۰ در نرخ‌نامه یدک‌کش هم دیده می‌شود (ورودی کفی گروه چهارم).
 * آن یک تصادف است و هیچ ربطی به این کارمزد ندارد؛ این دو را با هم اشتباه نکنید.
 */
export const INSPECTION_FLAT_FEE: Money = 3_500_000

/** برچسبی که در فاکتور و ریز صورت‌حساب به مشتری نشان داده می‌شود */
export const INSPECTION_FLAT_LABEL = "کارشناسی خودرو (نرخ ثابت)"

/** توضیح یک‌خطی نرخ ثابت — در فاکتور، فرم برآورد و صفحات سایت استفاده می‌شود */
export const INSPECTION_FLAT_NOTE =
  "کارمزد کارشناسی خودرو نرخ ثابت است و در هر مسافت و هر شرایطی تغییر نمی‌کند: " +
  "حضور کارشناس در محل، بازدید کامل، دیاگ، گزارش تصویری و گزارش کتبی همه داخل همین مبلغ است. " +
  "اعزام کارشناس، فوریت، آخر هفته، تعطیل رسمی و ساعات شبانه هیچ مبلغی به آن اضافه نمی‌کنند."

/* ═══════════════════════════════════════════════════════════════════
   خروجی محاسبه کارشناسی
   ═══════════════════════════════════════════════════════════════════ */

export type InspectionResult = {
  /** آیا اصلاً کارشناسی محاسبه شد؟ */
  applies: boolean
  /** مبلغ نهایی کارشناسی — همیشه برابر نرخ ثابت */
  total: Money
  /** لایه‌های مستقل کارشناسی — برای نمایش ریز صورت‌حساب */
  layers: PriceLayer[]
  /** توضیح فارسی خط‌به‌خط برای مشتری و مدیر */
  summary: string[]
  /** نوع کارشناسی انتخاب‌شده — فقط برای توضیح دامنه کار، بی‌اثر بر قیمت */
  type?: InspectionTypeRule
  /** پله ارزش خودروی تطبیق‌یافته — فقط نمایشی، بی‌اثر بر قیمت */
  valueBracket?: InspectionValueBracket
  /** مدت تقریبی کارشناسی در محل (دقیقه) */
  durationMinutes: number
  /** تعداد بندهای چک‌لیست این نوع کارشناسی */
  checkpoints: number
  minApplied: boolean
  maxApplied: boolean
}

const NOT_APPLIED: InspectionResult = {
  applies: false,
  total: 0,
  layers: [],
  summary: [],
  durationMinutes: 0,
  checkpoints: 0,
  minApplied: false,
  maxApplied: false,
}

/* ═══════════════════════════════════════════════════════════════════
   کمک‌کننده‌ها
   ═══════════════════════════════════════════════════════════════════ */

/** پیدا کردن یک نوع کارشناسی فعال */
export function findInspectionType(
  rules: InspectionRules,
  id: InspectionTypeId | null | undefined,
): InspectionTypeRule | undefined {
  if (!id) return undefined
  return rules.types.find((t) => t.id === id && t.enabled)
}

/** انواع کارشناسی فعال — برای نمایش در فرم برآورد و صفحات سایت */
export function activeInspectionTypes(rules: InspectionRules): InspectionTypeRule[] {
  return rules.types.filter((t) => t.enabled)
}

/**
 * پله ارزش خودرو مربوط به یک مبلغ.
 * فقط برای نمایش «این خودرو در چه بازه ارزشی است» می‌ماند؛ روی قیمت اثری ندارد.
 */
export function findInspectionValueBracket(
  rules: InspectionRules,
  vehicleValue: number | null | undefined,
): InspectionValueBracket | undefined {
  if (vehicleValue == null || !Number.isFinite(vehicleValue) || vehicleValue <= 0)
    return undefined
  return rules.valueBrackets
    .filter((b) => b.enabled)
    .sort((a, b) => a.fromValue - b.fromValue)
    .find(
      (b) =>
        vehicleValue >= b.fromValue && (b.toValue == null || vehicleValue < b.toValue),
    )
}

/**
 * هزینه اعزام کارشناس — همیشه صفر.
 *
 * نرخ کارشناسی ثابت است، پس مسافت هیچ مبلغی اضافه نمی‌کند. این تابع فقط برای
 * سازگاری با کدهای قبلی نگه داشته شده و عمداً بدون خواندن مسافت صفر برمی‌گرداند.
 */
export function expertTravelFee(_rules: InspectionRules, _distanceKm: number): Money {
  return 0
}

/**
 * کارمزد کارشناسی برای نمایش در صفحات سئو و فرم برآورد.
 *
 * چون نرخ ثابت است، «از … تومان» و «تا … تومان» معنایی ندارند:
 * همیشه دقیقاً همین یک عدد اعلام می‌شود.
 */
export function inspectionStartingPrice(
  rules: InspectionRules,
  _typeId: InspectionTypeId | null = null,
): Money {
  if (!rules.enabled) return 0
  return INSPECTION_FLAT_FEE
}

/** همان نرخ ثابت — نامی صریح‌تر برای استفاده در رابط کاربری */
export function inspectionFlatFee(rules: InspectionRules): Money {
  return rules.enabled ? INSPECTION_FLAT_FEE : 0
}

/**
 * هم‌گام‌سازی هر پیکربندی کارشناسی با نرخ ثابت.
 *
 * این تابع نگهبان قانون است: پیکربندی‌های ذخیره‌شده در KV (که ممکن است از
 * نسخه‌های قبلی مانده باشند) و ویرایش‌های پنل مدیریت، هر دو از اینجا رد می‌شوند.
 * نتیجه: هیچ عدد قدیمی یا ویرایش اشتباهی نمی‌تواند کارشناسی را گران‌تر کند.
 */
export function normalizeInspectionRules(rules: InspectionRules): InspectionRules {
  return {
    ...rules,

    /* پایه = کف = سقف. سقف برابر نرخ ثابت یعنی «بیشتر از این محاسبه نشو». */
    baseFee: INSPECTION_FLAT_FEE,
    minFee: INSPECTION_FLAT_FEE,
    maxFee: INSPECTION_FLAT_FEE,

    /* انواع کارشناسی می‌مانند (برای توضیح دامنه کار)، ولی بی‌اثر بر قیمت. */
    types: (rules.types ?? []).map((t) => ({ ...t, surcharge: 0, coefficient: 1 })),

    /* پله‌های ارزش خودرو فقط نمایشی‌اند: نه مبلغ ثابت، نه درصد از ارزش. */
    valueBrackets: (rules.valueBrackets ?? []).map((b) => ({
      ...b,
      extraFee: 0,
      percentOfValue: 0,
    })),

    /* ضریب کلاس خودرو در کارشناسی بی‌اثر است. */
    vehicleClassCoefficients: (rules.vehicleClassCoefficients ?? []).map((c) => ({
      ...c,
      value: 1,
    })),

    /* گزارش‌ها داخل نرخ ثابت‌اند. */
    writtenReportFee: 0,
    photoReportFee: 0,
    photoReportIncluded: true,

    /* محل تحویل خودرو مبلغی اضافه نمی‌کند. */
    dealerPickupFee: 0,
    auctionPickupFee: 0,

    /* فوریت و تقویم بی‌اثرند. */
    priorityCoefficient: 1,
    priorityFee: 0,
    weekendCoefficient: 1,
    holidayCoefficient: 1,
    nightCoefficient: 1,

    /* اعزام کارشناس در هر مسافتی رایگان است. */
    freeTravelKm: 0,
    travelPerKm: 0,
    travelMaxFee: 0,

    /*
     * تخفیف بسته هم صفر می‌شود: قرار است مشتری در هر شرایطی دقیقاً
     * همین عدد را ببیند، پس نه اضافه‌بها می‌گیرد و نه تخفیف.
     */
    bundleDiscountPercent: 0,
    bundleDiscountMax: 0,
  }
}

/* ═══════════════════════════════════════════════════════════════════
   محاسبه اصلی — یک لایه، یک عدد
   ═══════════════════════════════════════════════════════════════════ */

/**
 * اعلام کارمزد کارشناسی خودرو.
 *
 * برخلاف موتور حمل، اینجا هیچ جمع و ضربی وجود ندارد: خروجی همیشه یک لایه با
 * مبلغ `INSPECTION_FLAT_FEE` است. ورودی‌های سفارش (مسافت، نوع کارشناسی، ارزش
 * خودرو، فوریت، شب و تعطیل) فقط برای «توضیح دادن» خوانده می‌شوند تا در صورت‌حساب
 * صریح بنویسیم که این شرایط چیزی به مبلغ اضافه نکرده‌اند.
 *
 * @param rules      قواعد کارشناسی از پیکربندی (پنل مدیریت ← کارشناسی)
 * @param request    مشخصات سفارش
 * @param currency   واحد پول نمایشی
 * @param serviceSupportsInspection آیا سرویس انتخاب‌شده اصلاً کارشناسی دارد؟
 */
export function calculateInspection(
  rules: InspectionRules,
  request: EstimateRequest,
  currency = "تومان",
  serviceSupportsInspection = true,
): InspectionResult {
  if (!rules.enabled) return NOT_APPLIED
  if (!serviceSupportsInspection) return NOT_APPLIED
  if (!request.needsInspection) return NOT_APPLIED

  const money = (n: number) => formatMoney(n, currency)
  const total = INSPECTION_FLAT_FEE

  const type = findInspectionType(rules, request.inspectionType)
  const bracket = findInspectionValueBracket(rules, request.vehicleValue)
  const distanceKm = Math.max(0, request.distanceKm || 0)

  /* ─── تنها لایه کارشناسی ─────────────────────────────── */

  const layers: PriceLayer[] = [
    {
      id: "inspection-flat",
      label: INSPECTION_FLAT_LABEL,
      kind: "inspection",
      amount: total,
      factor: 1,
      runningTotal: total,
      explain: INSPECTION_FLAT_NOTE,
      sourceValue: money(total),
      editableField: "کارشناسی ← نرخ ثابت کارشناسی",
    },
  ]

  /* ─── توضیح خط‌به‌خط ─────────────────────────────────── */

  const summary: string[] = [`کارمزد کارشناسی خودرو: ${money(total)} — نرخ ثابت و مقطوع.`]

  if (type) {
    summary.push(
      `${type.label}: ${type.checkpoints} بند بررسی، حدود ${type.durationMinutes} دقیقه در محل — ` +
        `${type.description}`,
    )
    summary.push("نوع کارشناسی دامنه بررسی را تعیین می‌کند، ولی مبلغ را تغییر نمی‌دهد.")
  }

  summary.push(
    distanceKm > 0
      ? `اعزام کارشناس تا ${Math.round(distanceKm)} کیلومتر: بدون هزینه اضافه — مسافت روی کارمزد کارشناسی اثر ندارد.`
      : "اعزام کارشناس به محل: بدون هزینه اضافه در هر مسافتی.",
  )

  summary.push("گزارش تصویری و گزارش کتبی مهر و امضاشده: داخل همین مبلغ، رایگان.")

  if (bracket) {
    summary.push(
      `ارزش اعلامی خودرو در بازه «${bracket.label}» است — بی‌اثر بر کارمزد کارشناسی.`,
    )
  }

  if (request.sellerType === "dealer") {
    summary.push("هماهنگی تحویل از نمایندگی یا نمایشگاه: بدون هزینه اضافه.")
  } else if (request.sellerType === "auction") {
    summary.push("هماهنگی بازدید در مزایده: بدون هزینه اضافه.")
  }

  const timing: string[] = []
  if (request.priorityInspection) timing.push("رزرو فوری (کمتر از ۲۴ ساعت)")
  if (request.weekend) timing.push("آخر هفته")
  if (request.holiday) timing.push("تعطیل رسمی")
  if (request.night) timing.push("ساعات شبانه")
  if (timing.length > 0) {
    summary.push(
      `${timing.join("، ")}: بدون افزایش قیمت — کارمزد کارشناسی همان ${money(total)} است.`,
    )
  }

  summary.push(`جمع کارشناسی: ${money(total)}`)

  return {
    applies: true,
    total,
    layers,
    summary,
    type,
    valueBracket: bracket,
    durationMinutes: type?.durationMinutes ?? 60,
    checkpoints: type?.checkpoints ?? 0,
    minApplied: false,
    maxApplied: false,
  }
}

/* ═══════════════════════════════════════════════════════════════════
   تخفیف بسته — غیرفعال
   ═══════════════════════════════════════════════════════════════════ */

export type BundleDiscountResult = {
  /** مبلغ تخفیف به‌صورت عدد مثبت */
  amount: Money
  explain: string
  /** مبنایی که درصد روی آن اعمال شد */
  base: Money
  capped: boolean
}

const NO_BUNDLE_DISCOUNT: BundleDiscountResult = {
  amount: 0,
  explain: "",
  base: 0,
  capped: false,
}

/**
 * تخفیف بسته «حمل + کارشناسی» — همیشه صفر.
 *
 * قرار است مشتری در هر شرایطی دقیقاً ۳٬۵۰۰٬۰۰۰ تومان کارشناسی ببیند؛ اگر تخفیف
 * بسته اعمال شود، همان عدد در حالت «حمل + کارشناسی» کمتر می‌شود و اعلام قیمت
 * ثابت بی‌معنا می‌گردد. تابع برای سازگاری با موتور اصلی نگه داشته شده است.
 */
export function calculateBundleDiscount(
  _rules: InspectionRules,
  _transportTotal: Money,
  _inspectionTotal: Money,
  _currency = "تومان",
): BundleDiscountResult {
  return NO_BUNDLE_DISCOUNT
}

/* ═══════════════════════════════════════════════════════════════════
   بررسی سلامت تنظیمات کارشناسی — برای اعتبارسنج پنل
   ═══════════════════════════════════════════════════════════════════ */

export function checkInspection(rules: InspectionRules): string[] {
  const issues: string[] = []

  if (!rules.enabled) {
    issues.push(
      "سرویس کارشناسی خاموش است؛ سرویس «همراه با کارشناس» فقط هزینه حمل را نشان می‌دهد.",
    )
    return issues
  }

  /* ── نگهبان نرخ ثابت ──
   *
   * موتور در هر حالتی نرخ ثابت را برمی‌گرداند، پس این پیام‌ها فقط هشدار
   * ناهماهنگی پنل‌اند: عددی که مدیر می‌بیند باید همان عددی باشد که محاسبه می‌شود.
   */
  for (const [label, value] of [
    ["کارمزد پایه", rules.baseFee],
    ["حداقل کارمزد", rules.minFee],
    ["سقف کارمزد", rules.maxFee],
  ] as const) {
    if (value !== INSPECTION_FLAT_FEE) {
      issues.push(
        `${label} کارشناسی در تنظیمات ${value.toLocaleString("fa-IR")} تومان است، ولی نرخ کارشناسی ثابت و ` +
          `برابر ${INSPECTION_FLAT_FEE.toLocaleString("fa-IR")} تومان محاسبه می‌شود. عدد پنل را هم‌گام کنید.`,
      )
    }
  }

  const extras: Array<readonly [string, number]> = [
    ["هزینه گزارش کتبی", rules.writtenReportFee],
    ["هزینه گزارش تصویری", rules.photoReportFee],
    ["هزینه هماهنگی نمایندگی", rules.dealerPickupFee],
    ["هزینه هماهنگی مزایده", rules.auctionPickupFee],
    ["مبلغ ثابت رزرو فوری", rules.priorityFee],
    ["نرخ هر کیلومتر اعزام کارشناس", rules.travelPerKm],
    ["درصد تخفیف بسته", rules.bundleDiscountPercent],
  ]
  for (const [label, value] of extras) {
    if (value > 0) {
      issues.push(`${label} صفر نیست، ولی در نرخ ثابت کارشناسی نادیده گرفته می‌شود.`)
    }
  }

  for (const [label, value] of [
    ["ضریب رزرو فوری", rules.priorityCoefficient],
    ["ضریب آخر هفته", rules.weekendCoefficient],
    ["ضریب تعطیل رسمی", rules.holidayCoefficient],
    ["ضریب شب", rules.nightCoefficient],
  ] as const) {
    if (value !== 1) {
      issues.push(
        `${label} در کارشناسی برابر ${value} است، ولی روی نرخ ثابت اعمال نمی‌شود (۱ یعنی بی‌اثر).`,
      )
    }
  }

  /* ── سلامت انواع کارشناسی (متن و دامنه کار، نه قیمت) ── */

  const active = rules.types.filter((t) => t.enabled)
  if (active.length === 0) {
    issues.push("هیچ نوع کارشناسی فعالی وجود ندارد. حداقل یکی را روشن کنید.")
  }

  const seen = new Set<string>()
  for (const t of rules.types) {
    if (seen.has(t.id)) issues.push(`نوع کارشناسی «${t.id}» تکراری است.`)
    seen.add(t.id)
    if (!t.label.trim()) issues.push(`نوع کارشناسی «${t.id}» نام فارسی ندارد.`)
    if (!t.description.trim()) issues.push(`نوع کارشناسی «${t.label}» توضیح ندارد.`)
    if (t.durationMinutes <= 0) issues.push(`مدت کارشناسی «${t.label}» صفر است.`)
    if (t.surcharge !== 0) {
      issues.push(
        `مبلغ اضافه نوع کارشناسی «${t.label}» صفر نیست، ولی در نرخ ثابت اعمال نمی‌شود.`,
      )
    }
    if (t.coefficient !== 1) {
      issues.push(
        `ضریب نوع کارشناسی «${t.label}» یک نیست، ولی در نرخ ثابت اعمال نمی‌شود.`,
      )
    }
  }

  /* ── پله‌های ارزش: فقط نمایشی، ولی نباید مبلغ داشته باشند ── */

  const brackets = rules.valueBrackets
    .filter((b) => b.enabled)
    .sort((a, b) => a.fromValue - b.fromValue)
  for (let i = 0; i < brackets.length - 1; i++) {
    const cur = brackets[i]
    const next = brackets[i + 1]
    if (cur.toValue == null) {
      issues.push(`پله ارزش «${cur.label}» باز است ولی آخرین پله نیست.`)
    } else if (cur.toValue > next.fromValue) {
      issues.push(`پله‌های ارزش «${cur.label}» و «${next.label}» روی هم افتاده‌اند.`)
    } else if (cur.toValue < next.fromValue) {
      issues.push(
        `بین پله‌های ارزش «${cur.label}» و «${next.label}» فاصله خالی وجود دارد.`,
      )
    }
  }

  for (const b of rules.valueBrackets) {
    if (b.extraFee !== 0 || b.percentOfValue !== 0) {
      issues.push(
        `پله ارزش «${b.label}» مبلغ یا درصد دارد، ولی ارزش خودرو روی کارمزد ثابت کارشناسی اثری ندارد.`,
      )
    }
  }

  return issues
}
