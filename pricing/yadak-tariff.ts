/**
 * pricing/yadak-tariff.ts — تنها منبع رسمی تعرفه یدک‌کش
 * ═══════════════════════════════════════════════════════════════════════════
 * این فایل «رونوشت وفادار» ستون «نیسان جرثقیل» برگه تعرفه است.
 * موتور قیمت، پنل مدیریت، اسکریپت‌های آزمون و مستندات همگی از همین یک فایل
 * تغذیه می‌شوند. هیچ‌جای دیگری در برنامه اجازه ندارد عدد تعرفه را تکرار کند.
 *
 * قواعد حاکم بر این فایل:
 *   ۱) هر عدد دقیقاً همان چیزی است که در سند چاپ شده؛ هیچ درون‌یابی و
 *      هیچ «ساده‌سازی» انجام نشده است.
 *   ۲) پنج گروه سند، پنج ردیف مستقل‌اند. هرگز به یک ضریب خودرو تبدیل نمی‌شوند.
 *   ۳) گروه پنجم «توافقی» است و هیچ عددی ندارد — نه صفر، نه تخمین، نه بازه.
 *   ۴) هر ردیف «شناسنامه منبع» دارد: صفحه، ستون، متن چاپ‌شده، سطح اطمینان.
 *
 * ⚠️ سال سند: تیتر چاپ‌شده داخل PDF «سال ۱۴۰۴» است، در حالی که نام فایل
 *    ارسالی «۱۴۰۵» دارد. این تناقض عمداً حل نشده و در هر دو فیلد ثبت شده است.
 */

import type { Confidence, Money, Percent } from "./types"

/* ═══════════════════════════════════════════════════════════════════
   ۱) شناسنامه سند
   ═══════════════════════════════════════════════════════════════════ */

export type YadakTariffDocument = {
  /** عنوان چاپ‌شده در بالای صفحه ۱ */
  printedTitle: string
  /** سالی که داخل خود سند چاپ شده است */
  documentYear: string
  /** سالی که در نام فایل ارسالی آمده است */
  filenameYear: string
  /** نام فایل منبع، دقیقاً همان‌طور که تحویل داده شد */
  sourceFilename: string
  /** تاریخ اعتبار، همان‌طور که از روی سند خوانده می‌شود */
  printedEffectiveDate: string
  /** وضعیت راستی‌آزمایی سال سند */
  verificationStatus: "confirmed" | "year-conflict" | "unverified"
  /** توضیح فارسی وضعیت راستی‌آزمایی — مستقیم در پنل مدیریت نمایش داده می‌شود */
  verificationNote: string
  /** تاریخ انجام استخراج */
  researchDate: string
  /** ستونی از جدول که موتور یدک‌کش از آن تغذیه می‌شود */
  column: string
  /** ستون‌های دیگر جدول که عمداً استفاده نشده‌اند */
  unusedColumns: string[]
  /** واحد اعداد چاپ‌شده و دلیل ضرب در هزار */
  unitNote: string
}

export const YADAK_TARIFF_DOCUMENT: YadakTariffDocument = {
  printedTitle:
    "لیست قیمت گذاری امداد خودرو (جرثقیل داران و امدادگران) استان تهران و البرز سال ۱۴۰۴",
  documentYear: "۱۴۰۴",
  filenameYear: "۱۴۰۵",
  sourceFilename: "نرخنامه انجمن امداد 1405.pdf",
  printedEffectiveDate: "سال ۱۴۰۴ — طبق تیتر چاپ‌شده در بالای صفحه ۱",
  verificationStatus: "year-conflict",
  verificationNote:
    "تیتر چاپ‌شده داخل سند «سال ۱۴۰۴» است ولی نام فایل ارسالی «۱۴۰۵» دارد. " +
    "تا وقتی نسخه رسمی ۱۴۰۵ دریافت نشده، سامانه سال سند را ۱۴۰۴ اعلام می‌کند " +
    "چون فقط همین عدد داخل خود سند چاپ شده است. لطفاً از انجمن نسخه قطعی را بگیرید.",
  researchDate: "۱۴۰۵/۰۶/۰۸",
  column: "حمل ← نیسان جرثقیل",
  /*
   * دو ستون «خدمات در محل» دیگر بلااستفاده نیستند:
   *   • «اجرت خدمات ← تعمیرات فوری» — سرویس‌های عیب‌یابی و باتری
   *   • «تعمیر ← تعویض قطعات و پنچرگیری» — سرویس تعمیر در محل
   * هر دو ایاب و ذهاب ۵۰۰٬۰۰۰ تومان و اجرت توافقی دارند و در
   * `pricing/roadside-tariff.ts` پیاده شده‌اند (داکیومنت: docs/ROADSIDE-TARIFF-MATCH.md).
   */
  unusedColumns: ["حمل ← کفی خودرو بر (مربوط به سرویس کفی است، نه یدک‌کش)"],
  unitNote:
    "اعداد ستون ورودی و کیلومتری در سند به «هزار تومان» چاپ شده‌اند " +
    "(مثلاً «۱۲۰۰ تومان» یعنی ۱٬۲۰۰٬۰۰۰ تومان و «۲م تومان» یعنی ۲٬۰۰۰٬۰۰۰ تومان). " +
    "در این فایل همه اعداد به تومان کامل ذخیره شده‌اند.",
}

/* ═══════════════════════════════════════════════════════════════════
   ۲) گروه‌های تعرفه
   ═══════════════════════════════════════════════════════════════════ */

export type YadakTariffGroupId = 1 | 2 | 3 | 4 | 5

/** حالت قیمت‌گذاری گروه: فرمولی (ورودی + کیلومتری) یا توافقی */
export type YadakPricingMode = "formula" | "quote"

/** شناسنامه منبع یک عدد تعرفه */
export type YadakTariffProvenance = {
  /** شماره صفحه در PDF */
  page: number
  /** ستون جدول */
  column: string
  /** متن چاپ‌شده ورودی، بدون هیچ اصلاحی */
  printedEntryText: string
  /** متن چاپ‌شده کیلومتری، بدون هیچ اصلاحی */
  printedPerKmText: string
  /** توضیح تبدیل واحد */
  unitConversion: string
  confidence: Confidence
  /** ابهام‌های همین ردیف */
  ambiguity: string
}

/**
 * ردیف فرعی یک گروه.
 * سند برای «نیسان وانت بدون یخچال» داخل گروه چهارم یک ردیف مستقل با
 * ورودی و کیلومتری متفاوت دارد. اگر این ردیف را نادیده بگیریم، آن خودرو
 * با نرخ گروه چهارم قیمت می‌خورد که خلاف صریح سند است.
 */
export type YadakTariffVariant = {
  id: string
  label: string
  entryFee: Money
  perKm: Money
  provenance: YadakTariffProvenance
  notes: string
}

export type YadakTariffGroup = {
  id: YadakTariffGroupId
  /** نام گروه دقیقاً همان‌طور که در سند چاپ شده */
  label: string
  pricingMode: YadakPricingMode
  /** ورودی اعزام (تومان) — برای گروه توافقی صفر و بی‌معنی است */
  entryFee: Money
  /** نرخ هر کیلومتر (تومان) — برای گروه توافقی صفر و بی‌معنی است */
  perKm: Money
  /** ردیف‌های فرعی همین گروه */
  variants: YadakTariffVariant[]
  /** نمونه خودروهای چاپ‌شده در همان خانه سند — فقط برای نمایش و مستندسازی */
  printedVehicleExamples: string
  provenance: YadakTariffProvenance
  notes: string
  /** آیا مدیر این گروه را غیرفعال کرده است؟ */
  enabled: boolean
}

const NISSAN_COLUMN = "حمل ← نیسان جرثقیل"
const UNIT = "عدد چاپ‌شده × ۱۰۰۰ = تومان"

export const YADAK_TARIFF_GROUPS: YadakTariffGroup[] = [
  {
    id: 1,
    label: "گروه اول",
    pricingMode: "formula",
    entryFee: 1_200_000,
    perKm: 50_000,
    variants: [],
    printedVehicleExamples:
      "پراید / پژو ۲۰۶ / پژو ۴۰۵ / پرشیا / ریو / سمند / رانا / تیبا / ساینا / " +
      "[توکن ناخوانا] / پژو ۲۰۷ / پیکان / آردی / ام‌وی‌ام ۱۱۰ / پراید وانت / پیکان وانت / آریسان",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی ۱۲۰۰ تومان",
      printedPerKmText: "کیلومتری ۵۰ تومان",
      unitConversion: UNIT,
      confidence: "high",
      ambiguity:
        "در فهرست خودروهای این گروه یک توکن ناخوانا («رن و یب کی») وجود دارد که به هیچ مدل قطعی نگاشت نشد.",
    },
    notes: "ارزان‌ترین گروه سند؛ خودروهای اقتصادی داخلی و وانت‌های سبک.",
    enabled: true,
  },
  {
    id: 2,
    label: "گروه دوم",
    pricingMode: "formula",
    entryFee: 1_500_000,
    perKm: 60_000,
    variants: [],
    printedVehicleExamples: "مزدا ۳۲۳ / سورن / ساندرو / ال۹۰ / ام‌وی‌ام سواری / دنا",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی ۱۵۰۰ تومان",
      printedPerKmText: "کیلومتری ۶۰ تومان",
      unitConversion: UNIT,
      confidence: "high",
      ambiguity: "«ام‌وی‌ام سواری» یک عنوان کلی است و مدل مشخصی را نام نمی‌برد.",
    },
    notes: "سواری‌های میان‌رده داخلی و مونتاژی.",
    enabled: true,
  },
  {
    id: 3,
    label: "گروه سوم",
    pricingMode: "formula",
    entryFee: 2_000_000,
    perKm: 70_000,
    variants: [],
    printedVehicleExamples:
      "مزدا ۳ / مزدا ۳ نیو / هیوندای i10/i20/i30 / مگان / اکسنت / یاریس / تارا / شاهین / " +
      "پیکانتو / آوانته / ام‌جی سواری / کمری / اوپل / زانتیا / ام‌وی‌ام x22 / بسترن / لیفان ۶۲۰ / " +
      "رنو داستر / برلیانس / سراتو / آریزو ۵ و ۶ / جک J5 / لیفان x50",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی ۲م تومان",
      printedPerKmText: "کیلومتری ۷۰ تومان",
      unitConversion: "«۲م» یعنی دو میلیون تومان",
      confidence: "high",
      ambiguity:
        "مدل هیوندای در سند «10i/02/30» چاپ شده که وارونه‌شدن ارقام در متن راست‌به‌چپ است و i10/i20/i30 خوانده می‌شود.",
    },
    notes: "سواری‌های وارداتی و مونتاژی رده بالاتر و کراس‌اوورهای سبک.",
    enabled: true,
  },
  {
    id: 4,
    label: "گروه چهارم",
    pricingMode: "formula",
    entryFee: 2_400_000,
    perKm: 80_000,
    variants: [
      {
        id: "nissan-vanet-no-fridge",
        label: "نیسان وانت بدون یخچال",
        entryFee: 1_800_000,
        perKm: 60_000,
        provenance: {
          page: 1,
          column: NISSAN_COLUMN,
          printedEntryText: "ورودی ۱۸۰۰. تومان",
          printedPerKmText: "کیلومتری ۶۰ تومان",
          unitConversion: UNIT,
          confidence: "high",
          ambiguity:
            "در سند پس از عدد ۱۸۰۰ یک نقطه چاپ شده («۱۸۰۰.») که جداکننده نیست و معنی عدد را تغییر نمی‌دهد.",
        },
        notes:
          "ردیف مستقل داخل خانه گروه چهارم. نرخ آن از خود گروه چهارم کمتر است، " +
          "پس اگر این ردیف پیاده نشود، مشتری اضافه‌پرداخت می‌کند.",
      },
    ],
    printedVehicleExamples:
      "بنز سواری / بی‌ام‌و سواری / سوناتا / سانتافه / کیا / هیوندا آزرا / اسپورتیج / سورنتو / توسان / " +
      "X33 / ام‌جی شاسی / اکتیون / هایما / وراکروز / چانگان / فیدلیتی / جک S5 / هیوندا i40 / سانگ‌یانگ / " +
      "هاوال / جنسیس کوپه / ماکسیما / اپتیما / مورانو / کولیوس / جیلی شاسی / پرادو ۴ سیلندر / راو۴ / " +
      "کاپرا / ون / لیفان شاسی / تویوتا کرولا / X60 / نیسان وانت یخچال‌دار",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی ۲۴۰۰ م تومان",
      printedPerKmText: "کیلومتری ۸۰ تومان",
      unitConversion:
        "«۲۴۰۰ م» با همان قاعده بقیه ردیف‌ها ۲٬۴۰۰٬۰۰۰ تومان خوانده می‌شود؛ حرف «م» در سند بی‌قاعده به‌کار رفته است.",
      confidence: "high",
      ambiguity:
        "حرف «م» گاهی به معنی میلیون («۲م») و گاهی زائد («۲۴۰۰ م») به کار رفته است. " +
        "همچنین «کیا» بدون نام مدل چاپ شده، در حالی که پیکانتو و سراتوی کیا در گروه سوم هستند.",
    },
    notes: "شاسی‌بلندها، سواری‌های لوکس غیرتوافقی و وانت‌های سنگین‌تر.",
    enabled: true,
  },
  {
    id: 5,
    label: "گروه پنجم",
    pricingMode: "quote",
    entryFee: 0,
    perKm: 0,
    variants: [],
    printedVehicleExamples:
      "بنز شاسی / بی‌ام‌و شاسی / پرادو ۶ سیلندر / لکسوس / FJ کروزر / لندکروز / " +
      "تویوتا هایلوکس تک‌کابین و دوکابین / موهاوی / پاژن / نیسان پیکاپ تک‌کابین / " +
      "نیسان پیکاپ دوکابین / لندرور / جیپ / بیوک",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی توافقی",
      printedPerKmText: "کیلومتری توافقی",
      unitConversion: "بدون عدد — سند برای این گروه هیچ نرخی تعیین نکرده است",
      confidence: "high",
      ambiguity:
        "«لندرور» در سند در ادامه ردیف گروه پنجم و در صفحه ۲ چاپ شده است؛ همان گروه پنجم است.",
    },
    notes:
      "سند برای این گروه هیچ عددی نمی‌دهد. تولید هر عددی برای این گروه — حتی تخمینی — " +
      "خلاف صریح سند است. مسیر درست: اعلام «قیمت توافقی» و ارجاع به کارشناس.",
    enabled: true,
  },
]

/* ═══════════════════════════════════════════════════════════════════
   ۳) شرایط ویژه (صفحه ۲ سند)
   ═══════════════════════════════════════════════════════════════════ */

export type YadakConditionId = "weather" | "traffic" | "night" | "mountain" | "cargo"

export type YadakSpecialCondition = {
  id: YadakConditionId
  /** برچسبی که به مشتری نشان داده می‌شود */
  label: string
  /** متن چاپ‌شده در سند */
  printedText: string
  /** درصد افزایش — برای ردیف توافقی صفر است */
  percent: Percent
  /** آیا این ردیف عدد دارد یا توافقی است؟ */
  mode: "percent" | "quote"
  page: number
  confidence: Confidence
  /** توضیح فارسی برای مشتری و مدیر */
  help: string
  enabled: boolean
}

export const YADAK_SPECIAL_CONDITIONS: YadakSpecialCondition[] = [
  {
    id: "weather",
    label: "برف یا باران",
    printedText: "برف و باران ۲۰ درصد",
    percent: 20,
    mode: "percent",
    page: 2,
    confidence: "high",
    help: "ردیف صریح سند. روی «ورودی + هزینه مسیر» اعمال می‌شود، نه روی افزودنی‌ها.",
    enabled: true,
  },
  {
    id: "traffic",
    label: "ترافیک سنگین",
    printedText: "ترافیک سنگین ۲۰ درصد",
    percent: 20,
    mode: "percent",
    page: 2,
    confidence: "high",
    help: "ردیف صریح سند. روی «ورودی + هزینه مسیر» اعمال می‌شود.",
    enabled: true,
  },
  {
    id: "night",
    label: "حرکت در ساعات ۰۰ تا ۰۶",
    printedText: "۱۲ شب تا ۶ صبح ۲۰ درصد",
    percent: 20,
    mode: "percent",
    page: 2,
    confidence: "high",
    help: "بازه شبانه سند دقیقاً ۰۰:۰۰ تا ۰۶:۰۰ است — با بازه شبانه عمومی سایت (از ۲۲) یکی نیست.",
    enabled: true,
  },
  {
    id: "mountain",
    label: "جاده کوهستانی",
    printedText: "جاده های کوهستانی ۳۰ درصد",
    percent: 30,
    mode: "percent",
    page: 2,
    confidence: "high",
    help: "بالاترین درصد سند. روی «ورودی + هزینه مسیر» اعمال می‌شود.",
    enabled: true,
  },
  {
    id: "cargo",
    label: "بار یا اضافه‌وزن",
    printedText: "بار و اضافه وزن توافقی",
    percent: 0,
    mode: "quote",
    page: 2,
    confidence: "high",
    help:
      "سند برای بار و اضافه‌وزن هیچ درصدی تعیین نکرده و آن را «توافقی» گذاشته است. " +
      "پس انتخاب این گزینه، برآورد را به حالت استعلام می‌برد و هیچ عددی تولید نمی‌شود.",
    enabled: true,
  },
]

/* ═══════════════════════════════════════════════════════════════════
   ۴) ستون «کفی خودرو بر» — فقط برای مستندسازی و مقایسه
   ───────────────────────────────────────────────────────────────────
   موتور یدک‌کش هرگز از این اعداد استفاده نمی‌کند. اینجا ثبت شده‌اند تا
   ۱) شناسنامه سند کامل بماند و
   ۲) کسی به اشتباه ورودی کفی گروه چهارم (۳٬۵۰۰٬۰۰۰) را با مبلغ
      «کارشناسی خودرو» (۳٬۵۰۰٬۰۰۰) یکی نگیرد. این دو کاملاً بی‌ربط‌اند.
   ═══════════════════════════════════════════════════════════════════ */

export const YADAK_FLATBED_REFERENCE: Array<{
  group: YadakTariffGroupId
  entryFee: Money | null
  perKm: Money | null
  printed: string
}> = [
  {
    group: 1,
    entryFee: 2_000_000,
    perKm: 60_000,
    printed: "ورودی ۲م تومان / کیلومتری ۶۰ تومان",
  },
  {
    group: 2,
    entryFee: 2_200_000,
    perKm: 80_000,
    printed: "ورودی ۲۲۰۰ تومان / کیلومتری ۸۰ تومان",
  },
  {
    group: 3,
    entryFee: 3_000_000,
    perKm: 100_000,
    printed: "ورودی ۳م تومان / کیلومتری ۱۰۰ تومان",
  },
  {
    group: 4,
    entryFee: 3_500_000,
    perKm: 120_000,
    printed: "ورودی ۳۵۰۰ تومان / کیلومتری ۱۲۰ تومان",
  },
  { group: 5, entryFee: null, perKm: null, printed: "ورودی توافقی / کیلومتری توافقی" },
]

/** ردیف «اجرت خدمات» و «تعمیر» سند — ایاب و ذهاب ثابت، اجرت توافقی */
export const YADAK_SERVICE_CALLOUT_REFERENCE = {
  roundTripFee: 500_000,
  printed: "ایاب و ذهاب ۵۰۰ تومان — اجرت تعمیر توافقی",
  note:
    "این ردیف مربوط به «تعمیرات فوری در محل» و «تعمیر» است، نه حمل با یدک‌کش. " +
    "موتور یدک‌کش از آن استفاده نمی‌کند.",
}

/* ═══════════════════════════════════════════════════════════════════
   ۵) کمک‌کننده‌ها
   ═══════════════════════════════════════════════════════════════════ */

export function findTariffGroup(
  groups: YadakTariffGroup[],
  id: YadakTariffGroupId | null | undefined,
): YadakTariffGroup | undefined {
  if (id == null) return undefined
  return groups.find((group) => group.id === id)
}

export function findTariffVariant(
  group: YadakTariffGroup | undefined,
  variantId: string | null | undefined,
): YadakTariffVariant | undefined {
  if (!group || !variantId) return undefined
  return group.variants.find((variant) => variant.id === variantId)
}

/** ارزان‌ترین ورودی بین گروه‌های عددی — مبنای «از … تومان» در صفحات سئو */
export function cheapestGroupEntryFee(groups: YadakTariffGroup[]): Money {
  const numeric = groups.filter(
    (g) => g.enabled && g.pricingMode === "formula" && g.entryFee > 0,
  )
  if (numeric.length === 0) return 0
  return numeric.reduce((min, g) => Math.min(min, g.entryFee), numeric[0].entryFee)
}

/** کپی عمیق تعرفه کارخانه — پیکربندی مدیر نباید به داده ثابت وصل بماند */
export function cloneTariffGroups(): YadakTariffGroup[] {
  return YADAK_TARIFF_GROUPS.map((group) => ({
    ...group,
    provenance: { ...group.provenance },
    variants: group.variants.map((variant) => ({
      ...variant,
      provenance: { ...variant.provenance },
    })),
  }))
}

export function cloneSpecialConditions(): YadakSpecialCondition[] {
  return YADAK_SPECIAL_CONDITIONS.map((condition) => ({ ...condition }))
}
