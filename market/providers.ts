/**
 * market/providers.ts — فهرست شرکت‌های بررسی‌شده
 * ═══════════════════════════════════════════════════════════════
 * هر ردیف یک منبع واقعی با آدرس صفحه تعرفه است.
 */

import type { MarketCategory, MarketProvider } from "./types"

export const marketProviders = [
  /* ───────── دسته ۱: تعرفه رسمی (فقط برای مقایسه) ───────── */
  {
    id: "EMDAD1593",
    name: "امداد خودرو کشوری ۱۵۹۳",
    url: "https://emdadkhodro1593.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-1404/",
    category: "official",
    scope: "سراسری — تحت نظارت انجمن صنفی امداد خودرو کشور",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "جدول کامل نرخ مصوب اتحادیه ۱۴۰۴ به همراه درصد شب و جاده صعب‌العبور",
  },
  {
    id: "MDOTCAR",
    name: "امدادکار (Mdotcar)",
    url: "https://mdotcar.com/pricing/",
    category: "official",
    scope: "سامانه آنلاین امداد و حمل خودرو — اعلام صریح «نرخ مصوب اتحادیه»",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "کامل‌ترین جدول رسمی: چهار گروه خودرو، شرایط ویژه، شیفت شب، رمپ پارکینگ",
  },
  {
    id: "EMDADSALAM",
    name: "امداد سلام",
    url: "https://emdadsalam.com/%D9%85%D8%AD%D8%A7%D8%B3%D8%A8%D9%87-%D9%87%D8%B2%DB%8C%D9%86%D9%87-%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
    category: "official",
    scope: "ماشین‌حساب هزینه حمل بر مبنای نرخ‌نامه اتحادیه",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "صفحه در زمان تحقیق قابل بارگذاری نبود؛ نرخ‌نامه فقط به‌صورت فایل دانلودی ارائه می‌شود",
  },
  {
    id: "IKCO_SAIPA_1405",
    name: "تعرفه امداد ایران‌خودرو و سایپا ۱۴۰۵",
    url: "https://digiato.com/car/iran-khodro-saipa-emdad-prices-1405",
    category: "official",
    scope: "امداد گارانتی خودروسازان — نرخ دستوری",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "مربوط به قرارداد گارانتی است و نرخ بازار آزاد نیست؛ عمداً وارد میانگین نشد",
  },
  {
    id: "HEMAYAT_1405",
    name: "سازمان حمایت مصرف‌کنندگان — جدول نوروز ۱۴۰۵",
    url: "https://www.instagram.com/p/DVGIdbODAka/?hl=en",
    category: "official",
    scope: "جدول تعرفه خدمات امداد خودرو ویژه نوروز ۱۴۰۵",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "فقط تصویر است و متن عددی قابل استخراج ماشینی ندارد",
  },

  /* ───────── دسته ۲: بازار خصوصی واقعی (مبنای پیش‌فرض ما) ───────── */
  {
    id: "SANJAGH",
    name: "سنجاق",
    url: "https://sanjagh.pro/price/%D8%AD%D9%85%D9%84-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D9%88-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4",
    category: "private",
    scope: "پلتفرم تجمیعی — «قیمت میانه بازار» از صدها متخصص تهران، آذر ۱۴۰۴",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "معتبرترین منبع میانه بازار خصوصی؛ بازه کمینه–بیشینه واقعی منتشر می‌کند",
  },
  {
    id: "ACHAREH",
    name: "آچاره",
    url: "https://achareh.co/landing/car-towing",
    category: "private",
    scope: "پلتفرم سراسری خدمات — تعرفه رسمی خودش را منتشر می‌کند",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "تفکیک صریح ایرانی / چینی / ژاپنی-کره‌ای-آلمانی → منبع اصلی ضریب لوکس",
  },
  {
    id: "YADAKKESH",
    name: "یدک‌کش (yadak-kesh.ir)",
    url: "https://yadak-kesh.ir/%D9%82%DB%8C%D9%85%D8%AA-%DB%8C%D8%AF%DA%A9-%DA%A9%D8%B4-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86/",
    category: "private",
    scope: "اپراتور تهران — چهار گروه خودرو، آپدیت ۱۴۰۵",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "خود را «نرخ اتحادیه» می‌نامد ولی اعدادش با جدول رسمی فرق دارد؛ به‌درستی در دسته خصوصی قرار گرفت",
  },
  {
    id: "EMDADHA",
    name: "امدادها",
    url: "https://emdadha.com/tow-truck/",
    category: "private",
    scope: "یدک‌کش سیار و استعلام آنلاین",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
  },
  {
    id: "EMDADCARTEHRAN",
    name: "امداد خودرو تهران",
    url: "https://emdadcartehran.ir/car-towing-price/",
    category: "private",
    scope: "تهران — تصریح می‌کند نرخش «کمتر از اتحادیه» است",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "تنها عدد صریح منتشرشده: هزینه هر رمپ پارکینگ",
  },
  {
    id: "HOMESERVIZE",
    name: "هوم‌سرویز",
    url: "https://m.homeservize.com/car-transportation/isfahan",
    category: "private",
    scope: "پلتفرم چندشهری — بازه واقعی سفارش‌ها در اصفهان و مشهد",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "منبع اصلی بازه حمل بین‌شهری با کفی",
  },
  {
    id: "TEJARATNEWS",
    name: "گزارش بازار تجارت‌نیوز — تعرفه امداد خودرو تهران ۱۴۰۴",
    url: "https://tejaratnews.com/reportage/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88-%D8%AA%D9%87%D8%B1%D8%A7%D9%86-%DB%B1%DB%B4%DB%B0%DB%B4",
    category: "private",
    scope: "گزارش تحلیلی بازار تهران",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "بازه‌های اعلامی‌اش (۱۵۰٬۰۰۰ تا ۴۰۰٬۰۰۰) با هیچ منبع دیگری هم‌خوان نیست و کهنه است؛ عمداً وارد میانگین نشد",
  },
  {
    id: "BARETOO",
    name: "باره‌تو",
    url: "https://baretoo.com/%D9%87%D8%B2%DB%8C%D9%86%D9%87-%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%A8%D8%A7%D8%B1%D8%A8%D8%B1%DB%8C-%D8%A8%DB%8C%D9%86-%D8%B4%D9%87%D8%B1%DB%8C/",
    category: "private",
    scope: "باربری بین‌شهری — فرمول نرخ‌گذاری",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "فقط فرمول (نرخ پایه × مسافت + هزینه ثابت) دارد، نه عدد مطلق",
  },
  {
    id: "EMDADYAR24",
    name: "امدادیار ۲۴",
    url: "https://emdadyar24.com/",
    category: "private",
    scope: "یدک‌کش و مکانیک سیار تهران",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "استعلام قیمت فقط تلفنی — جدول عمومی ندارد",
  },
  {
    id: "EMDADIE",
    name: "امدادیه",
    url: "https://www.emdadie.ir/",
    category: "private",
    scope: "امداد خودرو شبانه‌روزی تهران",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "استعلام قیمت فقط تلفنی — جدول عمومی ندارد",
  },

  /* ───────── دسته ۳: شرکت‌های پریمیوم ───────── */
  {
    id: "IRANIANEMDAD",
    name: "امداد خودرو (دامنه فارسی) — تعرفه ۱۴۰۴",
    url: "https://xn--mgbavcbbo8m5ac.com/%D8%AA%D8%B9%D8%B1%D9%81%D9%87-%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%85%D8%AF%D8%A7%D8%AF-%D8%AE%D9%88%D8%AF%D8%B1%D9%88/",
    category: "premium",
    scope: "تهران — چهار گروه خودرو، تخصصی خودروی لوکس و شاسی‌بلند",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: true,
    note: "غنی‌ترین منبع پروژه: تنها جایی که نرخ توقف ساعتی، رمپ هر طبقه، ورودی طرح ترافیک و ایاب‌وذهاب لوکس را عدد داده است",
  },
  {
    id: "MERCEDESKHODRO",
    name: "مرسدس خودرو — تعرفه جرثقیل امداد خودرو",
    url: "https://mercedeskhodro.ir/tariff-for-car-rescue-crane/",
    category: "premium",
    scope: "خدمات تخصصی خودروی آلمانی",
    researchedOn: "1405/05/12",
    verifiedOn: "1405/05/12",
    hasPublishedTable: false,
    note: "فقط عوامل مؤثر بر قیمت را توضیح می‌دهد (شب، تعطیلات، جاده صعب‌العبور)؛ عددی منتشر نکرده",
  },
] as const satisfies readonly MarketProvider[]

export type MarketProviderId = (typeof marketProviders)[number]["id"]

const providerIndex = new Map<string, MarketProvider>(
  marketProviders.map((p) => [p.id, p as MarketProvider]),
)

export function getProvider(id: MarketProviderId): MarketProvider {
  const found = providerIndex.get(id)
  if (!found) throw new Error(`منبع ناشناخته: ${id}`)
  return found
}
