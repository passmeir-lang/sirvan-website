/**
 * pricing/yadak-tariff.ts — تنها منبع رسمی تعرفه یدک‌کش
 * ═══════════════════════════════════════════════════════════════════════════
 * این فایل «رونوشت وفادار» دو ستون «نیسان جرثقیل» (یدک‌کش) و «کفی خودروبر»
 * برگه تعرفه است.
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
 * ویرایش ۲ (این نسخه): نرخ‌نامه جدید ارسالی مالک («هوالرزاق — لیست قیمت گذاری
 * امداد خودرو … استان تهران و البرز»). تیتر این نسخه سال ندارد.
 * عدد ویرایش (`YADAK_TARIFF_EDITION`) را با هر نرخ‌نامه تازه یک واحد بالا ببرید؛
 * مهاجرت KV با دیدن ویرایش تازه، اعداد قدیمی ذخیره‌شده را با نرخ‌نامه جدید جایگزین می‌کند.
 */

import type { Confidence, Money, Percent } from "./types"

/* ═══════════════════════════════════════════════════════════════════
   ۱) شناسنامه سند
   ═══════════════════════════════════════════════════════════════════ */

/**
 * شماره ویرایش نرخ‌نامه. با هر نرخ‌نامه تازه یک واحد بالا برود.
 * ۱ = نرخ‌نامه ۱۴۰۴ (PDF)، ۲ = نرخ‌نامه جدید (تصویر ارسالی مالک)
 */
export const YADAK_TARIFF_EDITION = 2

export type YadakTariffDocument = {
  /** شماره ویرایش نرخ‌نامه — مبنای جایگزینی خودکار اعداد قدیمی KV */
  edition?: number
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
  edition: YADAK_TARIFF_EDITION,
  printedTitle:
    "هوالرزاق — لیست قیمت گذاری امداد خودرو (جرثقیل داران و امدادگران) استان تهران و البرز",
  documentYear: "درج نشده",
  filenameYear: "۱۴۰۵",
  sourceFilename:
    "تصویر نرخ‌نامه جدید ارسالی مالک (جایگزین «نرخنامه انجمن امداد 1405.pdf»)",
  printedEffectiveDate:
    "در تیتر سند تاریخی چاپ نشده است — از تاریخ دریافت (۱۴۰۵) اعمال شد",
  verificationStatus: "unverified",
  verificationNote:
    "تیتر نرخ‌نامه جدید سال یا تاریخ اعتبار ندارد. سامانه آن را نرخ‌نامه ۱۴۰۵ فرض کرده است، " +
    "چون جایگزین نرخ‌نامه ۱۴۰۴ ارسال شد. لطفاً تاریخ اعتبار را از انجمن بپرسید و اینجا ثبت کنید.",
  researchDate: "۱۴۰۵",
  column: "حمل ← نیسان جرثقیل (یدک‌کش) و حمل ← کفی خودروبر (کفی)",
  /*
   * هیچ ستونی بلااستفاده نیست:
   *   • «نیسان جرثقیل» ← سرویس یدک‌کش
   *   • «کفی خودروبر» ← سرویس کفی و «همراه با کارشناس» (فقط سفرهای تهران و البرز)
   *   • «تعمیر» ← ایاب و ذهاب ۶۰۰٬۰۰۰ تومان + اجرت توافقی (`pricing/roadside-tariff.ts`)
   */
  unusedColumns: [],
  unitNote:
    "همه اعداد در این فایل به تومان کامل ذخیره شده‌اند (مثلاً ورودی گروه اول یدک‌کش ۱٬۶۰۰٬۰۰۰ تومان).",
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

/** نرخ ستون «کفی خودروبر» برای یک گروه */
export type FlatbedRate = {
  entryFee: Money
  perKm: Money
  /** متن چاپ‌شده در خانه کفی */
  printedText: string
}

/** ستون نرخ‌نامه: یدک‌کش (نیسان جرثقیل) یا کفی خودروبر */
export type YadakTariffColumn = "nissan" | "flatbed"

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
  /** نرخ کفی این ردیف — null یعنی خانه کفی خالی است و نرخ کفی خود گروه اعمال می‌شود */
  flatbed?: FlatbedRate | null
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
  /** ستون «کفی خودروبر» همین گروه (سرویس کفی) */
  flatbed?: FlatbedRate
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
const UNIT = "اعداد به تومان کامل بازنویسی شده‌اند"

function flatbedRate(entryFee: Money, perKm: Money): FlatbedRate {
  return {
    entryFee,
    perKm,
    printedText: `ورودی ${entryFee.toLocaleString("fa-IR")} تومان / کیلومتری ${perKm.toLocaleString("fa-IR")} تومان`,
  }
}

export const YADAK_TARIFF_GROUPS: YadakTariffGroup[] = [
  {
    id: 1,
    label: "گروه اول",
    pricingMode: "formula",
    entryFee: 1_600_000,
    perKm: 60_000,
    flatbed: flatbedRate(2_000_000, 75_000),
    variants: [],
    printedVehicleExamples:
      "پژو ۲۰۶ / پژو ۴۰۵ / پرشیا / رنو پی‌کی / سمند / تیبا / ساینا / آریسان / پیکان وانت / " +
      "پژو ۲۰۷ / پیکان / آردی / ام‌وی‌ام ۱۱۰ / کوییک / پراید",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی ۱٬۶۰۰٬۰۰۰ تومان",
      printedPerKmText: "کیلومتری ۶۰٬۰۰۰ تومان",
      unitConversion: UNIT,
      confidence: "high",
      ambiguity:
        "ریو، رانا و پراید وانت در نرخ‌نامه جدید نام برده نشده‌اند؛ از نرخ‌نامه قبلی در همین گروه مانده‌اند (منتظر تأیید مالک).",
    },
    notes: "ارزان‌ترین گروه سند؛ خودروهای اقتصادی داخلی و وانت‌های سبک.",
    enabled: true,
  },
  {
    id: 2,
    label: "گروه دوم",
    pricingMode: "formula",
    entryFee: 2_000_000,
    perKm: 75_000,
    flatbed: flatbedRate(2_800_000, 100_000),
    variants: [],
    printedVehicleExamples:
      "مزدا ۳۲۳ / سورن / ساندرو / ال۹۰ / ام‌وی‌ام سواری / ورنا / دنا / مزدا وانت",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی ۲٬۰۰۰٬۰۰۰ تومان",
      printedPerKmText: "کیلومتری ۷۵٬۰۰۰ تومان",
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
    entryFee: 2_600_000,
    perKm: 85_000,
    flatbed: flatbedRate(4_000_000, 120_000),
    variants: [],
    printedVehicleExamples:
      "مزدا ۲ / مزدا ۳ نیو / آی۳۰ / مگان / اکسنت / پارس / تارا / شاهین / پیکانتو / آوانته / " +
      "ام‌جی سواری / کرولا / اوپل / زانتیا / بسترن / لیفان ۶۲۰ / رنو داستر / برلیانس / سراتو / " +
      "ام‌وی‌ام ایکس۲۲ / لیفان ایکس۵۰ / آریزو ۵ / آریزو ۶",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی ۲٬۶۰۰٬۰۰۰ تومان",
      printedPerKmText: "کیلومتری ۸۵٬۰۰۰ تومان",
      unitConversion: UNIT,
      confidence: "high",
      ambiguity:
        "نرخ‌نامه جدید «پرشیا» را در گروه اول و «پارس» را در گروه سوم آورده است. " +
        "کرولا از گروه چهارم به سوم و کمری از گروه سوم به چهارم منتقل شده‌اند.",
    },
    notes: "سواری‌های وارداتی و مونتاژی رده بالاتر و کراس‌اوورهای سبک.",
    enabled: true,
  },
  {
    id: 4,
    label: "گروه چهارم",
    pricingMode: "formula",
    entryFee: 3_000_000,
    perKm: 100_000,
    flatbed: flatbedRate(5_000_000, 145_000),
    variants: [
      {
        id: "nissan-vanet-no-fridge",
        label: "نیسان وانت بدون یخچال",
        entryFee: 2_500_000,
        perKm: 75_000,
        /*
         * خانه کفی این ردیف در نرخ‌نامه خالی است. خالی یعنی «ردیف جدا ندارد»،
         * پس کفی این خودرو با نرخ خود گروه چهارم حساب می‌شود (null = نرخ گروه).
         */
        flatbed: null,
        provenance: {
          page: 1,
          column: NISSAN_COLUMN,
          printedEntryText: "ورودی ۲٬۵۰۰٬۰۰۰ تومان",
          printedPerKmText: "کیلومتری ۷۵٬۰۰۰ تومان",
          unitConversion: UNIT,
          confidence: "high",
          ambiguity:
            "خانه «کفی خودروبر» این ردیف خالی است؛ کفی این خودرو با نرخ گروه چهارم حساب می‌شود (منتظر تأیید مالک).",
        },
        notes:
          "ردیف مستقل داخل خانه گروه چهارم. نرخ یدک‌کش آن از خود گروه چهارم کمتر است، " +
          "پس اگر این ردیف پیاده نشود، مشتری اضافه‌پرداخت می‌کند.",
      },
    ],
    printedVehicleExamples:
      "بنز سواری / بی‌ام‌و سواری / سوناتا / کمری / سانتافه / کیا / آزرا / اسپورتیج / سورنتو / توسان / " +
      "ام‌جی شاسی / اکتیون / هایما / وراکروز / چانگان / فیدلیتی / جک اس۵ / سانگ‌یانگ / هاوال / " +
      "جنسیس کوپه / ماکسیما / اپتیما / مورانو / کولیوس / جیلی شاسی / پرادو ۴ سیلندر / راو۴ / " +
      "کاپرا / ون / هیوندای آی۴۰ / لیفان شاسی / ایکس۳۳ / نیسان وانت یخچال‌دار",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی ۳٬۰۰۰٬۰۰۰ تومان",
      printedPerKmText: "کیلومتری ۱۰۰٬۰۰۰ تومان",
      unitConversion: UNIT,
      confidence: "high",
      ambiguity:
        "«کیا» بدون نام مدل چاپ شده، در حالی که پیکانتو و سراتوی کیا در گروه سوم هستند.",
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
    flatbed: { entryFee: 0, perKm: 0, printedText: "ورودی توافقی / کیلومتری توافقی" },
    variants: [],
    printedVehicleExamples:
      "بنز شاسی / بی‌ام‌و شاسی / پرادو ۶ سیلندر / لکسوس / اف‌جی / لندکروزر / هایلوکس / " +
      "موهاوی / پاژن / نیسان پیکاپ / لندرور / جیپ / بیوک / خودرو دوکابین",
    provenance: {
      page: 1,
      column: NISSAN_COLUMN,
      printedEntryText: "ورودی توافقی",
      printedPerKmText: "کیلومتری توافقی",
      unitConversion: "بدون عدد — سند برای این گروه هیچ نرخی تعیین نکرده است",
      confidence: "high",
      ambiguity: "",
    },
    notes:
      "سند برای این گروه — هم یدک‌کش و هم کفی — هیچ عددی نمی‌دهد. تولید هر عددی برای این گروه، " +
      "حتی تخمینی، خلاف صریح سند است. مسیر درست: اعلام «قیمت توافقی» و ارجاع به کارشناس.",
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
    page: 1,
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
    page: 1,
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
    page: 1,
    confidence: "high",
    help: "بازه شبانه سند دقیقاً ۰۰:۰۰ تا ۰۶:۰۰ است — با بازه شبانه عمومی سایت (از ۲۲) یکی نیست.",
    enabled: true,
  },
  {
    id: "mountain",
    label: "جاده کوهستانی",
    printedText: "جاده های کوهستانی ۳۰ درصد (فقط نرخ‌نامه ۱۴۰۴)",
    percent: 30,
    mode: "percent",
    page: 1,
    confidence: "high",
    help:
      "این ردیف در نرخ‌نامه جدید وجود ندارد، پس خاموش است و در فرم نمایش داده نمی‌شود. " +
      "اگر انجمن آن را تأیید کرد، مالک می‌تواند از پنل روشنش کند.",
    enabled: false,
  },
  {
    id: "cargo",
    label: "بار یا اضافه‌وزن",
    printedText: "بار و اضافه وزن توافقی",
    percent: 0,
    mode: "quote",
    page: 1,
    confidence: "high",
    help:
      "سند برای بار و اضافه‌وزن هیچ درصدی تعیین نکرده و آن را «توافقی» گذاشته است. " +
      "پس انتخاب این گزینه، برآورد را به حالت استعلام می‌برد و هیچ عددی تولید نمی‌شود.",
    enabled: true,
  },
]

/* ═══════════════════════════════════════════════════════════════════
   ۴) ستون «کفی خودروبر» — نمای خلاصه (مشتق از گروه‌ها، بدون تکرار عدد)
   ───────────────────────────────────────────────────────────────────
   از ویرایش ۲، سرویس کفی برای سفرهای داخل تهران و البرز مستقیماً از این
   ستون قیمت می‌گیرد. دقت کنید: ورودی کفی هیچ ربطی به مبلغ «کارشناسی خودرو»
   (۳٬۵۰۰٬۰۰۰) ندارد؛ این دو را با هم اشتباه نکنید.
   ═══════════════════════════════════════════════════════════════════ */

export const YADAK_FLATBED_REFERENCE: Array<{
  group: YadakTariffGroupId
  entryFee: Money | null
  perKm: Money | null
  printed: string
}> = YADAK_TARIFF_GROUPS.map((group) => ({
  group: group.id,
  entryFee: group.pricingMode === "formula" ? (group.flatbed?.entryFee ?? null) : null,
  perKm: group.pricingMode === "formula" ? (group.flatbed?.perKm ?? null) : null,
  printed: group.flatbed?.printedText ?? "—",
}))

/** ردیف «اجرت خدمات» و «تعمیر» سند — ایاب و ذهاب ثابت، اجرت توافقی */
export const YADAK_SERVICE_CALLOUT_REFERENCE = {
  roundTripFee: 600_000,
  printed: "ایاب و ذهاب ۶۰۰٬۰۰۰ تومان — اجرت توافقی (گروه پنجم: ایاب و ذهاب هم توافقی)",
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

/**
 * نرخ مؤثر یک گروه (و ردیف فرعی) در ستون خواسته‌شده.
 * کفی: اگر ردیف فرعی نرخ کفی جدا نداشته باشد، نرخ کفی خود گروه.
 * اگر گروه اصلاً ستون کفی نداشته باشد (پیکربندی قدیمی) null برمی‌گردد.
 */
export function tariffRate(
  group: YadakTariffGroup,
  variant: YadakTariffVariant | null | undefined,
  column: YadakTariffColumn,
): { entryFee: Money; perKm: Money } | null {
  if (column === "nissan") {
    return variant
      ? { entryFee: variant.entryFee, perKm: variant.perKm }
      : { entryFee: group.entryFee, perKm: group.perKm }
  }
  const rate = variant?.flatbed ?? group.flatbed
  return rate ? { entryFee: rate.entryFee, perKm: rate.perKm } : null
}

/** ارزان‌ترین ورودی بین گروه‌های عددی — مبنای «از … تومان» در صفحات سئو */
export function cheapestGroupEntryFee(
  groups: YadakTariffGroup[],
  column: YadakTariffColumn = "nissan",
): Money {
  const fees = groups
    .filter((g) => g.enabled && g.pricingMode === "formula")
    .map((g) => tariffRate(g, null, column)?.entryFee ?? 0)
    .filter((fee) => fee > 0)
  if (fees.length === 0) return 0
  return Math.min(...fees)
}

/** کپی عمیق تعرفه کارخانه — پیکربندی مدیر نباید به داده ثابت وصل بماند */
export function cloneTariffGroups(): YadakTariffGroup[] {
  return YADAK_TARIFF_GROUPS.map((group) => ({
    ...group,
    provenance: { ...group.provenance },
    flatbed: group.flatbed ? { ...group.flatbed } : undefined,
    variants: group.variants.map((variant) => ({
      ...variant,
      flatbed: variant.flatbed ? { ...variant.flatbed } : (variant.flatbed ?? null),
      provenance: { ...variant.provenance },
    })),
  }))
}

export function cloneSpecialConditions(): YadakSpecialCondition[] {
  return YADAK_SPECIAL_CONDITIONS.map((condition) => ({ ...condition }))
}
