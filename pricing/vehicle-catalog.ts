/**
 * pricing/vehicle-catalog.ts — فهرست خودروها و نگاشت آن‌ها به گروه تعرفه
 * ═══════════════════════════════════════════════════════════════════════
 * تنها جایی که نام خودروها در کل برنامه ذخیره می‌شود. هیچ کامپوننت Reactی
 * حق ندارد نام مدل خودرو را هاردکد کند.
 *
 * قواعد حاکم:
 *   ۱) گروه هر مدل فقط و فقط از فهرست خودروهای چاپ‌شده در همان خانه سند می‌آید.
 *      هیچ قاعده حدسی مثل «لوکس پس گروه ۴» یا «شاسی‌بلند پس گروه ۳» وجود ندارد.
 *   ۲) اگر سند مدلی را نام نبرده باشد، تکلیفش «بررسی کارشناس» است، نه نزدیک‌ترین گروه.
 *   ۳) هر ردیف منبع و سطح اطمینان دارد. سطح اطمینان پایین یعنی خواندن سند قطعی نبوده.
 *   ۴) فونت فارسی PDF خراب است و بعضی نام‌ها مخدوش استخراج می‌شوند؛ هر بازسازی
 *      در فیلد notes ثبت شده است.
 */

import type { Confidence } from "./types"
import type { YadakTariffGroupId } from "./yadak-tariff"
import { compactVehicleKey, normalizeVehicleText } from "./vehicle-normalize"

export type YadakVehicle = {
  /** شناسه پایدار — هرگز تغییر ندهید */
  id: string
  /** شناسه برند — مبنای گروه‌بندی در قدم اول فرم */
  brandId: string
  /** نام فارسی برند */
  brand: string
  /** نام فارسی مدل، دقیقاً همان‌طور که به مشتری نشان داده می‌شود */
  model: string
  /** نام‌های دیگر همین خودرو — فارسی، لاتین، محاوره‌ای */
  aliases: string[]
  /** گروه تعرفه — null یعنی سند تکلیف این مدل را قطعی روشن نکرده است */
  tariffGroup: YadakTariffGroupId | null
  /** ردیف فرعی گروه (مانند نیسان وانت بدون یخچال) */
  variantId?: string | null
  confidence: Confidence
  /** منبع دقیق این نگاشت */
  source: string
  /** توضیح، ابهام، بازسازی متن خراب فونت */
  notes: string
  /**
   * اگر true باشد، این مدل هرگز قیمت خودکار نمی‌گیرد و مستقیم به
   * مسیر «بررسی کارشناس» می‌رود — حتی اگر گروه حدسی داشته باشد.
   */
  needsReview: boolean
  enabled: boolean
  /** آخرین تغییر توسط مدیر (ISO) — خالی یعنی دست‌نخورده کارخانه */
  updatedAt?: string
}

const PAGE1 = "نرخ‌نامه جدید امداد خودرو تهران و البرز"

/** منبع ردیف‌هایی که در نرخ‌نامه جدید نیامده‌اند و از نرخ‌نامه ۱۴۰۴ مانده‌اند */
const LEGACY_SOURCE = "نرخ‌نامه ۱۴۰۴ — در نرخ‌نامه جدید نام برده نشده (منتظر تأیید مالک)"

const GROUP_CELL: Record<YadakTariffGroupId, string> = {
  1: `${PAGE1} — خانه خودروهای گروه اول`,
  2: `${PAGE1} — خانه خودروهای گروه دوم`,
  3: `${PAGE1} — خانه خودروهای گروه سوم`,
  4: `${PAGE1} — خانه خودروهای گروه چهارم`,
  5: `${PAGE1} — خانه خودروهای گروه پنجم (توافقی)`,
}

type Row = {
  id: string
  model: string
  aliases: string[]
  group: YadakTariffGroupId | null
  confidence?: Confidence
  notes?: string
  variantId?: string
  review?: boolean
  source?: string
}

function brandRows(brandId: string, brand: string, rows: Row[]): YadakVehicle[] {
  return rows.map((row) => ({
    id: row.id,
    brandId,
    brand,
    model: row.model,
    aliases: row.aliases,
    tariffGroup: row.group,
    variantId: row.variantId ?? null,
    confidence: row.confidence ?? "high",
    source:
      row.source ??
      (row.group ? GROUP_CELL[row.group] : `${PAGE1} — مدل قابل استناد نیست`),
    notes: row.notes ?? "",
    needsReview: row.review ?? false,
    enabled: true,
  }))
}

/* ═══════════════════════════════════════════════════════════════════
   فهرست خودروها — بر اساس خانه‌های ستون «نوع خودرو» صفحه ۱
   ═══════════════════════════════════════════════════════════════════ */

export const YADAK_VEHICLES: YadakVehicle[] = [
  ...brandRows("saipa", "سایپا", [
    {
      id: "pride",
      model: "پراید",
      aliases: ["پراید", "pride", "سایپا پراید", "پراید 131", "پراید 111", "پراید 132"],
      group: 1,
    },
    {
      id: "rio",
      model: "ریو",
      aliases: ["ریو", "rio", "سایپا ریو", "kia rio"],
      group: 1,
      confidence: "medium",
      source: LEGACY_SOURCE,
      notes:
        "در نرخ‌نامه جدید نام برده نشده؛ گروه نرخ‌نامه ۱۴۰۴ حفظ شد تا مالک تأیید یا اصلاح کند.",
    },
    {
      id: "tiba",
      model: "تیبا",
      aliases: ["تیبا", "tiba", "تیبا 2", "tiba 2"],
      group: 1,
    },
    { id: "saina", model: "ساینا", aliases: ["ساینا", "saina"], group: 1 },
    {
      id: "pride-vanet",
      model: "پراید وانت",
      aliases: ["پراید وانت", "وانت پراید", "pride vanet", "سایپا 151", "151"],
      group: 1,
      confidence: "medium",
      source: LEGACY_SOURCE,
      notes:
        "در نرخ‌نامه جدید نام برده نشده؛ گروه نرخ‌نامه ۱۴۰۴ حفظ شد تا مالک تأیید یا اصلاح کند." +
        " «سایپا ۱۵۱» نام تجاری جانشین همین خودروست.",
    },
    {
      id: "quick",
      model: "کوییک",
      aliases: ["کوییک", "کوئیک", "quick", "سایپا کوییک", "کوییک r", "quick r"],
      group: 1,
    },
    {
      id: "shahin",
      model: "شاهین",
      aliases: ["شاهین", "shahin"],
      group: 3,
      notes:
        "در استخراج متن به صورت «شاه زی» دیده می‌شود؛ این خرابی فونت PDF است و در تصویر صفحه «شاهین» خوانده می‌شود.",
    },
  ]),

  ...brandRows("ikco", "ایران خودرو", [
    {
      id: "peugeot-206",
      model: "پژو ۲۰۶",
      aliases: [
        "پژو 206",
        "206",
        "peugeot 206",
        "pejo 206",
        "پژو 206 صندوقدار",
        "206 sd",
      ],
      group: 1,
    },
    {
      id: "peugeot-207",
      model: "پژو ۲۰۷",
      aliases: ["پژو 207", "207", "peugeot 207"],
      group: 1,
    },
    {
      id: "peugeot-405",
      model: "پژو ۴۰۵",
      aliases: ["پژو 405", "405", "peugeot 405"],
      group: 1,
    },
    {
      id: "peugeot-persia",
      model: "پرشیا",
      aliases: ["پرشیا", "persia", "پژو پرشیا", "peugeot persia"],
      group: 1,
      notes:
        "نرخ‌نامه جدید «پرشیا» را در گروه اول و «پارس» را جدا در گروه سوم آورده است؛ " +
        "پس این دو، دو ردیف جدا هستند.",
    },
    {
      id: "peugeot-pars",
      model: "پژو پارس",
      aliases: ["پارس", "پژو پارس", "pars", "peugeot pars", "پارس ela", "پارس lx"],
      group: 3,
      confidence: "medium",
      notes:
        "نرخ‌نامه جدید «پارس» را در گروه سوم چاپ کرده، جدا از «پرشیا» در گروه اول. " +
        "در بازار این دو نام گاهی به یک خودرو گفته می‌شود؛ مالک تأیید کند.",
    },
    {
      id: "samand",
      model: "سمند",
      aliases: ["سمند", "samand", "سمند lx", "samand lx"],
      group: 1,
    },
    {
      id: "runna",
      model: "رانا",
      aliases: ["رانا", "runna", "rana"],
      group: 1,
      confidence: "medium",
      source: LEGACY_SOURCE,
      notes:
        "در نرخ‌نامه جدید نام برده نشده؛ گروه نرخ‌نامه ۱۴۰۴ حفظ شد تا مالک تأیید یا اصلاح کند.",
    },
    {
      id: "renault-pk",
      model: "رنو پی‌کی",
      aliases: ["رنو پی کی", "رنو پیکی", "پی کی", "renault pk", "رنو 5", "renault 5"],
      group: 1,
      notes:
        "در نرخ‌نامه ۱۴۰۴ این ردیف بر اثر خرابی فونت «رن و یب کی» خوانده می‌شد؛ " +
        "نرخ‌نامه جدید آن را خوانا «رنو پی کی» چاپ کرده است.",
    },
    { id: "paykan", model: "پیکان", aliases: ["پیکان", "paykan", "peykan"], group: 1 },
    {
      id: "rd",
      model: "آردی",
      aliases: ["اردی", "آردی", "rd", "پیکان آردی", "paykan rd"],
      group: 1,
    },
    {
      id: "paykan-vanet",
      model: "پیکان وانت",
      aliases: ["پیکان وانت", "وانت پیکان", "paykan vanet"],
      group: 1,
    },
    {
      id: "arisan",
      model: "آریسان",
      aliases: ["آریسان", "اریسان", "arisan", "وانت آریسان"],
      group: 1,
    },
    {
      id: "soren",
      model: "سورن",
      aliases: ["سورن", "soren", "سمند سورن", "samand soren"],
      group: 2,
    },
    {
      id: "dena",
      model: "دنا",
      aliases: ["دنا", "dena", "دنا پلاس", "dena plus"],
      group: 2,
    },
    { id: "tara", model: "تارا", aliases: ["تارا", "tara"], group: 3 },
    {
      id: "haima",
      model: "هایما",
      aliases: ["هایما", "haima", "هایما s5", "haima s5", "هایما s7", "haima s7"],
      group: 4,
      confidence: "medium",
      notes:
        "سند فقط «هایما» را بدون نام مدل چاپ کرده است؛ همه مدل‌های هایما زیر همین یک ردیف قرار گرفته‌اند.",
    },
  ]),

  ...brandRows("mvm", "ام‌وی‌ام / چری", [
    {
      id: "mvm-110",
      model: "ام‌وی‌ام ۱۱۰",
      aliases: ["ام وی ام 110", "mvm 110", "110"],
      group: 1,
    },
    {
      id: "mvm-sedan",
      model: "ام‌وی‌ام سواری (سایر مدل‌های سواری)",
      aliases: [
        "ام وی ام سواری",
        "mvm سواری",
        "mvm sedan",
        "ام وی ام 315",
        "mvm 315",
        "ام وی ام 530",
        "mvm 530",
        "ام وی ام 550",
        "mvm 550",
      ],
      group: 2,
      confidence: "medium",
      notes:
        "سند در گروه دوم عبارت کلی «ام وی ام سواری» را چاپ کرده است؛ مدل خاصی را نام نمی‌برد. " +
        "۱۱۰ (گروه اول)، X22 (گروه سوم) و X33 (گروه چهارم) ردیف مستقل دارند و این ردیف شاملشان نمی‌شود.",
    },
    {
      id: "mvm-x22",
      model: "ام‌وی‌ام X22",
      aliases: ["ام وی ام x22", "mvm x22", "x22", "ام وی ام ایکس 22", "ایکس 22"],
      group: 3,
    },
    {
      id: "mvm-x33",
      model: "ام‌وی‌ام X33",
      aliases: [
        "ام وی ام x33",
        "mvm x33",
        "x33",
        "ایکس 33",
        "ایکس33",
        "ام وی ام ایکس 33",
      ],
      group: 4,
    },
    {
      id: "arrizo-5",
      model: "آریزو ۵",
      aliases: ["آریزو 5", "اریزو 5", "arrizo 5", "arizo 5"],
      group: 3,
    },
    {
      id: "arrizo-6",
      model: "آریزو ۶",
      aliases: ["آریزو 6", "اریزو 6", "arrizo 6", "arizo 6"],
      group: 3,
    },
  ]),

  ...brandRows("mazda", "مزدا", [
    {
      id: "mazda-323",
      model: "مزدا ۳۲۳",
      aliases: ["مزدا 323", "mazda 323", "323"],
      group: 2,
    },
    {
      id: "mazda-pickup",
      model: "مزدا وانت",
      aliases: [
        "مزدا وانت",
        "وانت مزدا",
        "mazda pickup",
        "مزدا کارا",
        "کارا",
        "مزدا 2000",
      ],
      group: 2,
    },
    {
      id: "mazda-2",
      model: "مزدا ۲",
      aliases: ["مزدا 2", "mazda 2", "mazda2"],
      group: 3,
    },
    {
      id: "mazda-3",
      model: "مزدا ۳",
      aliases: ["مزدا 3", "mazda 3"],
      group: 3,
      confidence: "medium",
      source: LEGACY_SOURCE,
      notes:
        "در نرخ‌نامه جدید نام برده نشده؛ گروه نرخ‌نامه ۱۴۰۴ حفظ شد تا مالک تأیید یا اصلاح کند.",
    },
    {
      id: "mazda-3-new",
      model: "مزدا ۳ نیو",
      aliases: ["مزدا 3 نیو", "mazda 3 new", "مزدا 3 جدید"],
      group: 3,
    },
  ]),

  ...brandRows("renault", "رنو", [
    {
      id: "sandero",
      model: "ساندرو",
      aliases: ["ساندرو", "sandero", "renault sandero"],
      group: 2,
    },
    {
      id: "l90",
      model: "ال۹۰ (تندر ۹۰)",
      aliases: ["ال 90", "l90", "تندر 90", "tondar 90", "لوگان", "logan"],
      group: 2,
      notes: "سند «ال۹۰» را چاپ کرده؛ تندر ۹۰ نام ایرانی همین خودروست.",
    },
    {
      id: "megane",
      model: "مگان",
      aliases: ["مگان", "megane", "renault megane"],
      group: 3,
    },
    {
      id: "duster",
      model: "رنو داستر",
      aliases: ["رنو داستر", "داستر", "duster", "renault duster"],
      group: 3,
      notes: "در استخراج متن «رنو داس‌ـب» دیده می‌شود (خرابی فونت).",
    },
    {
      id: "koleos",
      model: "کولیوس",
      aliases: ["کولیوس", "koleos", "renault koleos"],
      group: 4,
    },
  ]),

  ...brandRows("hyundai", "هیوندای", [
    {
      id: "hyundai-i10",
      model: "هیوندای i10",
      aliases: ["هیوندای i10", "hyundai i10", "i10"],
      group: 3,
      confidence: "medium",
      source: LEGACY_SOURCE,
      notes:
        "در نرخ‌نامه جدید نام برده نشده؛ گروه نرخ‌نامه ۱۴۰۴ حفظ شد تا مالک تأیید یا اصلاح کند.",
    },
    {
      id: "hyundai-i20",
      model: "هیوندای i20",
      aliases: ["هیوندای i20", "hyundai i20", "i20"],
      group: 3,
      confidence: "medium",
      source: LEGACY_SOURCE,
      notes:
        "در نرخ‌نامه جدید نام برده نشده؛ گروه نرخ‌نامه ۱۴۰۴ حفظ شد تا مالک تأیید یا اصلاح کند.",
    },
    {
      id: "verna",
      model: "ورنا",
      aliases: ["ورنا", "verna", "هیوندای ورنا", "hyundai verna"],
      group: 2,
    },
    {
      id: "hyundai-i30",
      model: "هیوندای i30",
      aliases: ["هیوندای i30", "hyundai i30", "i30", "آی 30", "آی30"],
      group: 3,
      notes: "نرخ‌نامه جدید «آی ۳۰» را صریحاً در گروه سوم آورده است.",
    },
    {
      id: "accent",
      model: "اکسنت",
      aliases: ["اکسنت", "accent", "hyundai accent"],
      group: 3,
    },
    {
      id: "avante",
      model: "آوانته",
      aliases: ["آوانته", "اوانته", "avante", "الانترا", "elantra"],
      group: 3,
      confidence: "medium",
      notes: "آوانته نام دیگر الانتراست.",
    },
    {
      id: "sonata",
      model: "سوناتا",
      aliases: ["سوناتا", "sonata", "hyundai sonata"],
      group: 4,
    },
    {
      id: "santafe",
      model: "سانتافه",
      aliases: ["سانتافه", "santafe", "santa fe"],
      group: 4,
    },
    {
      id: "azera",
      model: "هیوندا آزرا",
      aliases: ["آزرا", "ازرا", "azera", "hyundai azera", "گرندور", "grandeur"],
      group: 4,
    },
    {
      id: "tucson",
      model: "توسان",
      aliases: ["توسان", "tucson", "توسان ix35", "ix35"],
      group: 4,
    },
    {
      id: "veracruz",
      model: "وراکروز",
      aliases: ["وراکروز", "veracruz", "ix55"],
      group: 4,
    },
    {
      id: "hyundai-i40",
      model: "هیوندا i40",
      aliases: [
        "هیوندا i40",
        "hyundai i40",
        "i40",
        "هیوندای i40",
        "هیوندای آی 40",
        "آی 40",
      ],
      group: 4,
    },
    {
      id: "genesis-coupe",
      model: "جنسیس کوپه",
      aliases: ["جنسیس کوپه", "genesis coupe", "جنسیس"],
      group: 4,
    },
  ]),

  ...brandRows("kia", "کیا", [
    {
      id: "picanto",
      model: "پیکانتو",
      aliases: ["پیکانتو", "picanto", "kia picanto"],
      group: 3,
    },
    {
      id: "cerato",
      model: "سراتو",
      aliases: ["سراتو", "cerato", "kia cerato"],
      group: 3,
      notes: "در استخراج متن «رساتو» دیده می‌شود (جابه‌جایی حروف بر اثر خرابی فونت).",
    },
    {
      id: "sportage",
      model: "اسپورتیج",
      aliases: ["اسپورتیج", "sportage", "kia sportage"],
      group: 4,
    },
    {
      id: "sorento",
      model: "سورنتو",
      aliases: ["سورنتو", "sorento", "kia sorento"],
      group: 4,
    },
    {
      id: "optima",
      model: "اپتیما",
      aliases: ["اپتیما", "اوپتیما", "optima", "kia optima", "k5"],
      group: 4,
    },
    { id: "mohave", model: "موهاوی", aliases: ["موهاوی", "mohave", "borrego"], group: 5 },
    {
      id: "kia-other",
      model: "کیا — سایر مدل‌ها",
      aliases: ["کیا", "kia"],
      group: 4,
      confidence: "medium",
      notes:
        "نرخ‌نامه جدید در گروه چهارم واژه کلی «کیا» را چاپ کرده است. مدل‌هایی که نامشان " +
        "صریح آمده (پیکانتو و سراتو گروه سوم، اسپورتیج و سورنتو و اپتیما گروه چهارم، موهاوی گروه پنجم) " +
        "ردیف خودشان را دارند؛ بقیه کیاها طبق همین واژه کلی گروه چهارم‌اند.",
    },
  ]),

  ...brandRows("toyota", "تویوتا", [
    {
      id: "yaris",
      model: "یاریس",
      aliases: ["یاریس", "yaris", "toyota yaris"],
      group: 3,
      confidence: "medium",
      source: LEGACY_SOURCE,
      notes:
        "در نرخ‌نامه جدید نام برده نشده؛ گروه نرخ‌نامه ۱۴۰۴ حفظ شد تا مالک تأیید یا اصلاح کند.",
    },
    {
      id: "camry",
      model: "کمری",
      aliases: ["کمری", "camry", "toyota camry"],
      group: 4,
      notes: "نرخ‌نامه جدید: گروه چهارم (در نرخ‌نامه ۱۴۰۴ گروه سوم بود).",
    },
    {
      id: "corolla",
      model: "تویوتا کرولا",
      aliases: ["کرولا", "corolla", "toyota corolla"],
      group: 3,
      notes: "نرخ‌نامه جدید: گروه سوم (در نرخ‌نامه ۱۴۰۴ گروه چهارم بود).",
    },
    { id: "rav4", model: "راو۴", aliases: ["راو 4", "rav4", "rav 4"], group: 4 },
    {
      id: "prado-4cyl",
      model: "پرادو ۴ سیلندر",
      aliases: ["پرادو 4 سیلندر", "prado 4", "prado 4 cylinder"],
      group: 4,
    },
    {
      id: "prado-6cyl",
      model: "پرادو ۶ سیلندر",
      aliases: ["پرادو 6 سیلندر", "prado 6", "prado 6 cylinder"],
      group: 5,
    },
    {
      id: "fj-cruiser",
      model: "FJ کروزر",
      aliases: ["fj کروزر", "fj cruiser", "fj", "اف جی", "اف جی کروزر"],
      group: 5,
    },
    {
      id: "land-cruiser",
      model: "لندکروز",
      aliases: ["لندکروز", "لندکروزر", "land cruiser", "landcruiser"],
      group: 5,
    },
    {
      id: "hilux-single",
      model: "تویوتا هایلوکس تک‌کابین",
      aliases: ["هایلوکس تک کابین", "hilux single cab"],
      group: 5,
    },
    {
      id: "hilux-double",
      model: "تویوتا هایلوکس دوکابین",
      aliases: ["هایلوکس دو کابین", "hilux double cab", "هایلوکس", "hilux"],
      group: 5,
    },
  ]),

  ...brandRows("mg", "ام‌جی", [
    {
      id: "mg-sedan",
      model: "ام‌جی سواری",
      aliases: ["ام جی سواری", "mg سواری", "mg sedan", "mg6", "mg 6", "mg360"],
      group: 3,
      confidence: "medium",
      notes: "سند عبارت کلی «ام‌جی سواری» را چاپ کرده است.",
    },
    {
      id: "mg-suv",
      model: "ام‌جی شاسی‌بلند",
      aliases: ["ام جی شاسی", "mg شاسی", "mg suv", "mg gs", "mg zs", "mg rx5"],
      group: 4,
      confidence: "medium",
      notes: "سند عبارت کلی «ام‌جی شاسی» را چاپ کرده است.",
    },
  ]),

  ...brandRows("lifan", "لیفان", [
    {
      id: "lifan-620",
      model: "لیفان ۶۲۰",
      aliases: ["لیفان 620", "lifan 620", "620"],
      group: 3,
    },
    {
      id: "lifan-x50",
      model: "لیفان X50",
      aliases: ["لیفان x50", "lifan x50", "x50", "لیفان ایکس 50", "ایکس 50"],
      group: 3,
    },
    {
      id: "lifan-suv",
      model: "لیفان شاسی‌بلند",
      aliases: ["لیفان شاسی", "lifan suv"],
      group: 4,
      confidence: "medium",
      notes: "سند عبارت کلی «لیفان شاسی» را چاپ کرده است.",
    },
    {
      id: "lifan-x60",
      model: "لیفان X60",
      aliases: ["لیفان x60", "lifan x60", "x60"],
      group: 4,
      confidence: "medium",
      source: LEGACY_SOURCE,
      notes:
        "در نرخ‌نامه جدید نام برده نشده؛ گروه نرخ‌نامه ۱۴۰۴ حفظ شد تا مالک تأیید یا اصلاح کند." +
        " در نرخ‌نامه جدید «لیفان شاسی» در همین گروه چهارم آمده است.",
    },
  ]),

  ...brandRows("jac", "جک", [
    {
      id: "jac-j5",
      model: "جک J5",
      aliases: ["جک j5", "jac j5", "j5"],
      group: 3,
      confidence: "medium",
      source: LEGACY_SOURCE,
      notes:
        "در نرخ‌نامه جدید نام برده نشده؛ گروه نرخ‌نامه ۱۴۰۴ حفظ شد تا مالک تأیید یا اصلاح کند.",
    },
    {
      id: "jac-s5",
      model: "جک S5",
      aliases: ["جک s5", "jac s5", "s5", "جک اس 5", "جک اس5"],
      group: 4,
    },
  ]),

  ...brandRows("ssangyong", "سانگ‌یانگ", [
    { id: "actyon", model: "اکتیون", aliases: ["اکتیون", "actyon"], group: 4 },
    {
      id: "ssangyong-other",
      model: "سانگ‌یانگ — سایر مدل‌ها",
      aliases: ["سانگ یانگ", "ssangyong", "کایرون", "kyron", "رکستون", "rexton"],
      group: 4,
      confidence: "medium",
      notes: "سند عبارت کلی «سانگ یانگ» را چاپ کرده است.",
    },
  ]),

  ...brandRows("nissan", "نیسان", [
    {
      id: "maxima",
      model: "ماکسیما",
      aliases: ["ماکسیما", "maxima", "nissan maxima"],
      group: 4,
    },
    { id: "murano", model: "مورانو", aliases: ["مورانو", "murano"], group: 4 },
    {
      id: "nissan-vanet-fridge",
      model: "نیسان وانت یخچال‌دار",
      aliases: ["نیسان وانت یخچال دار", "نیسان یخچالدار", "nissan vanet fridge"],
      group: 4,
    },
    {
      id: "nissan-vanet-plain",
      model: "نیسان وانت بدون یخچال",
      aliases: ["نیسان وانت", "نیسان زامیاد", "zamyad", "nissan vanet"],
      group: 4,
      variantId: "nissan-vanet-no-fridge",
      notes:
        "ردیف مستقل داخل گروه چهارم با ورودی ۱٬۸۰۰٬۰۰۰ و کیلومتری ۶۰٬۰۰۰ تومان؛ " +
        "نرخ خود گروه چهارم برای این خودرو اعمال نمی‌شود.",
    },
    {
      id: "nissan-pickup-single",
      model: "نیسان پیکاپ تک‌کابین",
      aliases: ["نیسان پیکاپ تک کابین", "nissan pickup single"],
      group: 5,
    },
    {
      id: "nissan-pickup-double",
      model: "نیسان پیکاپ دوکابین",
      aliases: [
        "نیسان پیکاپ دو کابین",
        "nissan pickup double",
        "نیسان پیکاپ",
        "nissan pickup",
      ],
      group: 5,
    },
  ]),

  ...brandRows("benz", "مرسدس بنز", [
    {
      id: "benz-sedan",
      model: "بنز سواری",
      aliases: [
        "بنز سواری",
        "benz sedan",
        "mercedes sedan",
        "مرسدس سواری",
        "بنز e",
        "بنز c",
      ],
      group: 4,
      notes: "در استخراج متن «بز ز ب» دیده می‌شود (خرابی فونت).",
    },
    {
      id: "benz-suv",
      model: "بنز شاسی‌بلند",
      aliases: ["بنز شاسی", "benz suv", "mercedes suv", "بنز gle", "بنز glc", "بنز g"],
      group: 5,
    },
  ]),

  ...brandRows("bmw", "بی‌ام‌و", [
    {
      id: "bmw-sedan",
      model: "بی‌ام‌و سواری",
      aliases: ["بی ام و سواری", "bmw sedan", "bmw سواری", "بامو", "bmw 320", "bmw 528"],
      group: 4,
      notes: "در استخراج متن «رب ام و» دیده می‌شود (خرابی فونت).",
    },
    {
      id: "bmw-suv",
      model: "بی‌ام‌و شاسی‌بلند",
      aliases: ["بی ام و شاسی", "bmw suv", "bmw x5", "bmw x3", "bmw x6"],
      group: 5,
    },
  ]),

  ...brandRows("other-import", "سایر برندهای وارداتی", [
    {
      id: "opel",
      model: "اوپل",
      aliases: ["اوپل", "opel"],
      group: 3,
      confidence: "medium",
      notes: "سند فقط نام برند را چاپ کرده است.",
    },
    {
      id: "xantia",
      model: "زانتیا",
      aliases: ["زانتیا", "xantia", "citroen xantia"],
      group: 3,
    },
    {
      id: "besturn",
      model: "بسترن",
      aliases: ["بسترن", "besturn", "b30", "b50"],
      group: 3,
      confidence: "medium",
      notes: "در استخراج متن «بس‌ـبن» دیده می‌شود؛ در تصویر صفحه «بسترن» خوانده می‌شود.",
    },
    {
      id: "brilliance",
      model: "برلیانس",
      aliases: ["برلیانس", "brilliance", "h220", "h230", "h320", "h330"],
      group: 3,
      confidence: "medium",
      notes: "سند فقط نام برند را چاپ کرده است.",
    },
    {
      id: "changan",
      model: "چانگان",
      aliases: ["چانگان", "changan", "cs35"],
      group: 4,
      confidence: "medium",
      notes: "سند فقط نام برند را چاپ کرده است.",
    },
    {
      id: "fidelity",
      model: "فیدلیتی",
      aliases: ["فیدلیتی", "فیدیلیتی", "fidelity", "بهمن فیدلیتی"],
      group: 4,
      notes: "در استخراج متن «فیدییل رت» دیده می‌شود (خرابی فونت).",
    },
    { id: "capra", model: "کاپرا", aliases: ["کاپرا", "capra", "وانت کاپرا"], group: 4 },
    {
      id: "haval",
      model: "هاوال",
      aliases: ["هاوال", "haval", "h2", "h6"],
      group: 4,
      confidence: "medium",
      notes: "سند فقط نام برند را چاپ کرده است.",
    },
    {
      id: "geely-suv",
      model: "جیلی شاسی‌بلند",
      aliases: ["جیلی شاسی", "geely suv", "جیلی", "geely"],
      group: 4,
      confidence: "medium",
      notes: "سند عبارت کلی «جیلی شاسی» را چاپ کرده است.",
    },
    {
      id: "van-generic",
      model: "ون",
      aliases: ["ون", "van", "ون غزال", "دلیکا", "delica", "هایس", "hiace"],
      group: 4,
      confidence: "medium",
      notes: "سند فقط واژه «ون» را در گروه چهارم چاپ کرده است.",
    },
    { id: "lexus", model: "لکسوس", aliases: ["لکسوس", "لکزوس", "lexus"], group: 5 },
    {
      id: "pajen",
      model: "پاژن",
      aliases: ["پاژن", "پاژرو", "pajen", "pajero"],
      group: 5,
    },
    {
      id: "landrover",
      model: "لندرور",
      aliases: [
        "لندرور",
        "لندروور",
        "land rover",
        "landrover",
        "رنج روور",
        "range rover",
      ],
      group: 5,
      notes: "در سند این ردیف بین صفحه ۱ و ۲ شکسته شده ولی همان گروه پنجم است.",
    },
    {
      id: "jeep",
      model: "جیپ",
      aliases: ["جیپ", "jeep", "رنگلر", "wrangler"],
      group: 5,
    },
    {
      id: "buick",
      model: "بیوک",
      aliases: ["بیوک", "buick"],
      group: 5,
    },
    {
      id: "double-cab",
      model: "خودروی دوکابین (سایر)",
      aliases: ["دوکابین", "دو کابین", "خودرو دو کابین", "double cab", "دابل کابین"],
      group: 5,
      notes:
        "نرخ‌نامه جدید «خودرو دو کابین» را به‌طور کلی در گروه پنجم (توافقی) آورده است.",
    },
  ]),
]

/* ═══════════════════════════════════════════════════════════════════
   تشخیص گروه تعرفه از روی مدل انتخابی یا متن تایپ‌شده
   ═══════════════════════════════════════════════════════════════════ */

export type VehicleMatchStatus =
  /** مدل پیدا شد و گروه قطعی دارد */
  | "matched"
  /** مدل پیدا شد ولی سند تکلیفش را روشن نکرده — بررسی کارشناس */
  | "needs-review"
  /** هیچ مدلی انتخاب نشده است */
  | "not-selected"
  /** مدل در فهرست تعرفه نیست */
  | "unknown"

export type VehicleMatch = {
  status: VehicleMatchStatus
  vehicle: YadakVehicle | null
  /** متنی که کاربر وارد یا انتخاب کرده بود */
  query: string
  /** توضیح فارسی اینکه چرا این نتیجه به دست آمد */
  reason: string
}

/** ساخت نمایه جستجو — هم شناسه، هم نام مدل، هم همه نام‌های دیگر */
function buildIndex(vehicles: YadakVehicle[]): Map<string, YadakVehicle> {
  const index = new Map<string, YadakVehicle>()
  const put = (key: string, vehicle: YadakVehicle) => {
    const compact = compactVehicleKey(key)
    if (!compact) return
    // اولین ردیف برنده است — ردیف صریح‌تر اول تعریف می‌شود
    if (!index.has(compact)) index.set(compact, vehicle)
  }
  for (const vehicle of vehicles) {
    if (!vehicle.enabled) continue
    put(vehicle.id, vehicle)
    put(vehicle.model, vehicle)
    for (const alias of vehicle.aliases) put(alias, vehicle)
    // ترکیب برند + مدل، مثلاً «ایران خودرو سمند»
    put(`${vehicle.brand} ${vehicle.model}`, vehicle)
  }
  return index
}

let cachedSource: YadakVehicle[] | null = null
let cachedIndex: Map<string, YadakVehicle> | null = null

function indexFor(vehicles: YadakVehicle[]): Map<string, YadakVehicle> {
  if (cachedSource === vehicles && cachedIndex) return cachedIndex
  cachedSource = vehicles
  cachedIndex = buildIndex(vehicles)
  return cachedIndex
}

/**
 * پیدا کردن خودرو از روی شناسه یا متن.
 * فقط تطابق دقیق (پس از یکسان‌سازی) — هیچ تطابق تقریبی.
 */
export function matchVehicle(
  vehicles: YadakVehicle[],
  query: string | null | undefined,
): VehicleMatch {
  const raw = (query ?? "").trim()
  if (!raw) {
    return {
      status: "not-selected",
      vehicle: null,
      query: "",
      reason: "مدل خودرو هنوز انتخاب نشده است.",
    }
  }

  const hit = indexFor(vehicles).get(compactVehicleKey(raw))

  if (!hit) {
    return {
      status: "unknown",
      vehicle: null,
      query: raw,
      reason: `«${raw}» در فهرست خودروهای نرخ‌نامه پیدا نشد. طبق قاعده کاری، به نزدیک‌ترین گروه نسبت داده نمی‌شود.`,
    }
  }

  if (hit.needsReview || hit.tariffGroup == null) {
    return {
      status: "needs-review",
      vehicle: hit,
      query: raw,
      reason:
        hit.notes || `نرخ‌نامه گروه تعرفه «${hit.model}» را به صورت قطعی مشخص نکرده است.`,
    }
  }

  return {
    status: "matched",
    vehicle: hit,
    query: raw,
    reason: `«${hit.model}» در ${hit.source} ثبت شده است.`,
  }
}

/** فهرست برندها به ترتیب تعریف، فقط برندهایی که حداقل یک مدل قابل انتخاب دارند */
export function vehicleBrands(
  vehicles: YadakVehicle[],
): Array<{ id: string; label: string; count: number }> {
  const order: string[] = []
  const byId = new Map<string, { id: string; label: string; count: number }>()
  for (const vehicle of vehicles) {
    if (!vehicle.enabled) continue
    // ردیف ناخوانای سند قابل انتخاب نیست — فقط در مستندات و پنل دیده می‌شود
    if (vehicle.aliases.length === 0 && vehicle.tariffGroup == null) continue
    const existing = byId.get(vehicle.brandId)
    if (existing) {
      existing.count += 1
    } else {
      byId.set(vehicle.brandId, { id: vehicle.brandId, label: vehicle.brand, count: 1 })
      order.push(vehicle.brandId)
    }
  }
  return order.map((id) => byId.get(id)!).filter(Boolean)
}

/** مدل‌های یک برند — به ترتیب گروه تعرفه و سپس الفبا */
export function vehiclesOfBrand(
  vehicles: YadakVehicle[],
  brandId: string,
): YadakVehicle[] {
  return vehicles
    .filter(
      (v) =>
        v.enabled &&
        v.brandId === brandId &&
        !(v.aliases.length === 0 && v.tariffGroup == null),
    )
    .sort(
      (a, b) =>
        (a.tariffGroup ?? 99) - (b.tariffGroup ?? 99) ||
        a.model.localeCompare(b.model, "fa"),
    )
}

/** جستجوی آزاد — فقط برای پنل مدیریت و جعبه جستجوی فرم */
export function searchVehicles(
  vehicles: YadakVehicle[],
  query: string,
  limit = 30,
): YadakVehicle[] {
  const needle = normalizeVehicleText(query)
  if (!needle) return []
  const compact = needle.replace(/\s+/g, "")
  const results: YadakVehicle[] = []
  for (const vehicle of vehicles) {
    if (!vehicle.enabled) continue
    const haystack = [vehicle.model, vehicle.brand, ...vehicle.aliases]
      .map(normalizeVehicleText)
      .join(" | ")
    if (haystack.includes(needle) || haystack.replace(/\s+/g, "").includes(compact)) {
      results.push(vehicle)
      if (results.length >= limit) break
    }
  }
  return results
}

/** کپی عمیق فهرست کارخانه — پیکربندی مدیر نباید به داده ثابت وصل بماند */
export function cloneVehicleCatalog(): YadakVehicle[] {
  return YADAK_VEHICLES.map((vehicle) => ({ ...vehicle, aliases: [...vehicle.aliases] }))
}

/** شمارش خودروهای هر گروه — برای پنل مدیریت و مستندات */
export function countByGroup(vehicles: YadakVehicle[]): Record<string, number> {
  const counts: Record<string, number> = {
    "1": 0,
    "2": 0,
    "3": 0,
    "4": 0,
    "5": 0,
    review: 0,
  }
  for (const vehicle of vehicles) {
    if (!vehicle.enabled) continue
    if (vehicle.needsReview || vehicle.tariffGroup == null) counts.review += 1
    else counts[String(vehicle.tariffGroup)] += 1
  }
  return counts
}
