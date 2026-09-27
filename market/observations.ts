/**
 * market/observations.ts — مشاهدات خام
 * ═══════════════════════════════════════════════════════════════
 * هر سطر = یک عدد که واقعاً روی سایت آن شرکت منتشر شده است. هیچ عدد حدسی اینجا نیست.
 */

import type { MarketMetricKey, MarketServiceKey } from "./types"
import type { MarketProviderId } from "./providers"

export type MarketObservation = {
  provider: MarketProviderId
  service: MarketServiceKey
  metric: MarketMetricKey
  value: number
  /** گروه خودرویی که این عدد به آن مربوط است */
  group?: string
  /** متن دقیق منتشرشده روی سایت */
  quote?: string
}

export const marketObservations: MarketObservation[] = [
  /* ─────────────────────────────────────────────────────────────────────────
     امداد خودرو کشوری ۱۵۹۳ — نرخ مصوب اتحادیه ۱۴۰۴  [official]
     ───────────────────────────────────────────────────────────────────────── */
  {
    provider: "EMDAD1593",
    service: "towTruck",
    metric: "costAt10Km",
    value: 900_000,
    quote: "نیسان یدک کش — ورودی تا ۱۰ کیلومتر حمل",
  },
  {
    provider: "EMDAD1593",
    service: "towTruck",
    metric: "perKm",
    value: 25_000,
    quote: "کیلومتر اضافه",
  },
  {
    provider: "EMDAD1593",
    service: "wheelLift",
    metric: "costAt10Km",
    value: 1_000_000,
    quote: "نیسان چرخ گیر — ورودی تا ۱۰ کیلومتر",
  },
  { provider: "EMDAD1593", service: "wheelLift", metric: "perKm", value: 25_000 },
  {
    provider: "EMDAD1593",
    service: "flatbed",
    metric: "costAt10Km",
    value: 1_800_000,
    quote: "کامیونت خودرو سوار — ورودی تا ۱۰ کیلومتر",
  },
  { provider: "EMDAD1593", service: "flatbed", metric: "perKm", value: 30_000 },
  {
    provider: "EMDAD1593",
    service: "repair",
    metric: "baseFee",
    value: 800_000,
    quote: "تعمیر در محل با ورودی",
  },
  {
    provider: "EMDAD1593",
    service: "roadside",
    metric: "baseFee",
    value: 450_000,
    quote: "خدمات فنی بالینی (تعمیر سیار)",
  },
  {
    provider: "EMDAD1593",
    service: "towTruck",
    metric: "nightPct",
    value: 20,
    quote: "کلیه هزینه ها از ساعت ۲۴ الی ۶ بامداد ۲۰ درصد افزایش خواهند یافت",
  },
  { provider: "EMDAD1593", service: "flatbed", metric: "nightPct", value: 20 },
  {
    provider: "EMDAD1593",
    service: "towTruck",
    metric: "trafficPct",
    value: 40,
    quote: "جاده های صعب العبور و یک طرفه مشابه چالوس و هراز در ایام خاص ۴۰ درصد اضافه",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     امدادکار (mdotcar) — نرخ مصوب اتحادیه  [official]
     ───────────────────────────────────────────────────────────────────────── */
  {
    provider: "MDOTCAR",
    service: "flatbed",
    metric: "baseFee",
    value: 1_500_000,
    group: "گروه اول (پراید، ۲۰۶، ۴۰۵، سمند، ال۹۰)",
    quote: "حمل با کفی خودروبر — ورودی ۱٬۵۰۰٬۰۰۰",
  },
  {
    provider: "MDOTCAR",
    service: "flatbed",
    metric: "baseFee",
    value: 2_000_000,
    group: "گروه چهارم (بنز شاسی، لندکروزر، لکسوس)",
    quote: "حمل با کفی خودروبر — ورودی ۲ میلیون",
  },
  {
    provider: "MDOTCAR",
    service: "repair",
    metric: "arrivalFlat",
    value: 450_000,
    group: "گروه اول",
    quote: "ایاب و ذهاب ۴۵۰ هزار تومان — اجرت تعمیر توافقی",
  },
  {
    provider: "MDOTCAR",
    service: "repair",
    metric: "arrivalFlat",
    value: 500_000,
    group: "گروه سوم",
  },
  {
    provider: "MDOTCAR",
    service: "battery",
    metric: "arrivalFlat",
    value: 400_000,
    group: "گروه اول",
    quote: "باطری به باطری / تعویض فیوز / عیب یابی — ایاب و ذهاب ۴۰۰ هزار تومان",
  },
  {
    provider: "MDOTCAR",
    service: "battery",
    metric: "arrivalFlat",
    value: 450_000,
    group: "گروه دوم",
  },
  {
    provider: "MDOTCAR",
    service: "battery",
    metric: "arrivalFlat",
    value: 500_000,
    group: "گروه سوم",
  },
  {
    provider: "MDOTCAR",
    service: "roadside",
    metric: "arrivalFlat",
    value: 400_000,
    quote: "تعمیرات فوری — ایاب و ذهاب ۴۰۰ هزار تومان",
  },
  {
    provider: "MDOTCAR",
    service: "towTruck",
    metric: "nightPct",
    value: 25,
    quote:
      "ارائه خدمات امدادی در شیفت شب (ساعت ۲۱ الی ۶ صبح) مبلغ ۲۵٪ به جمع کل قیمت اضافه می شود",
  },
  {
    provider: "MDOTCAR",
    service: "flatbed",
    metric: "nightPct",
    value: 20,
    quote: "کفی خودروبر: ۱۲ شب تا ۶ صبح ۲۰ درصد",
  },
  {
    provider: "MDOTCAR",
    service: "towTruck",
    metric: "trafficPct",
    value: 20,
    quote: "حمل با نیسان جرثقیل: ترافیک سنگین ۲۰ درصد",
  },
  {
    provider: "MDOTCAR",
    service: "flatbed",
    metric: "trafficPct",
    value: 20,
    quote: "برف و باران: ۲۰٪",
  },
  {
    provider: "MDOTCAR",
    service: "repair",
    metric: "trafficPct",
    value: 30,
    quote: "جاده‌های کوهستانی: ۳۰ درصد",
  },
  {
    provider: "MDOTCAR",
    service: "towTruck",
    metric: "undergroundParkingFee",
    value: 70_000,
    quote: "خارج نمودن خودرو در طبقه منفی یک، مبلغ ۷۰ هزار تومان",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     سنجاق — قیمت میانه بازار خصوصی، آذر ۱۴۰۴  [private]
     مقادیر = میانه بازه منتشرشده
     ───────────────────────────────────────────────────────────────────────── */
  {
    provider: "SANJAGH",
    service: "towTruck",
    metric: "baseFee",
    value: 656_500,
    quote: "خودروی سبک — ورودی ۵۶۵٬۰۰۰ تا ۷۴۸٬۰۰۰",
  },
  {
    provider: "SANJAGH",
    service: "towTruck",
    metric: "perKm",
    value: 25_200,
    quote: "حمل خودرو سبک — هر کیلومتر ۲۱٬۷۰۰ تا ۲۸٬۷۰۰",
  },
  {
    provider: "SANJAGH",
    service: "wheelLift",
    metric: "baseFee",
    value: 885_500,
    quote: "خودروی نیمه سنگین — ورودی ۷۶۱٬۰۰۰ تا ۱٬۰۱۰٬۰۰۰",
  },
  {
    provider: "SANJAGH",
    service: "wheelLift",
    metric: "perKm",
    value: 35_350,
    quote: "حمل خودروی نیمه سنگین — هر کیلومتر ۳۰٬۴۰۰ تا ۴۰٬۳۰۰",
  },
  {
    provider: "SANJAGH",
    service: "flatbed",
    metric: "baseFee",
    value: 1_510_000,
    quote: "خودرو با کفی — ورودی ۱٬۳۰۰٬۰۰۰ تا ۱٬۷۲۰٬۰۰۰",
  },
  {
    provider: "SANJAGH",
    service: "flatbed",
    metric: "perKm",
    value: 50_500,
    quote: "حمل خودرو با کفی — هر کیلومتر ۴۳٬۵۰۰ تا ۵۷٬۵۰۰",
  },
  {
    provider: "SANJAGH",
    service: "flatbed",
    metric: "nightPct",
    value: 20,
    quote: "۱۲ شب تا ۶ صبح شامل شرایط ویژه می شود — کل کار ۲۰٪",
  },
  {
    provider: "SANJAGH",
    service: "flatbed",
    metric: "trafficPct",
    value: 20,
    quote: "بارندگی، ترافیک سنگین، جاده های کوهستانی، بار و اضافه وزن — کل کار ۲۰٪",
  },
  {
    provider: "SANJAGH",
    service: "suv",
    metric: "suvRatio",
    value: 1.349,
    quote: "محاسبه از داده منتشرشده: ورودی نیمه‌سنگین ۸۸۵٬۵۰۰ ÷ ورودی سبک ۶۵۶٬۵۰۰",
  },
  {
    provider: "SANJAGH",
    service: "suv",
    metric: "suvRatio",
    value: 1.403,
    quote: "محاسبه از داده منتشرشده: کیلومتری نیمه‌سنگین ۳۵٬۳۵۰ ÷ کیلومتری سبک ۲۵٬۲۰۰",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     آچاره  [private]
     ───────────────────────────────────────────────────────────────────────── */
  {
    provider: "ACHAREH",
    service: "towTruck",
    metric: "baseFee",
    value: 850_000,
    group: "خودروی ایرانی",
  },
  {
    provider: "ACHAREH",
    service: "towTruck",
    metric: "perKm",
    value: 25_000,
    group: "خودروی ایرانی",
  },
  {
    provider: "ACHAREH",
    service: "towTruck",
    metric: "baseFee",
    value: 950_000,
    group: "خودروی چینی",
  },
  {
    provider: "ACHAREH",
    service: "towTruck",
    metric: "perKm",
    value: 30_000,
    group: "خودروی چینی",
  },
  {
    provider: "ACHAREH",
    service: "luxury",
    metric: "baseFee",
    value: 1_100_000,
    group: "ژاپنی / کره‌ای / آلمانی",
  },
  {
    provider: "ACHAREH",
    service: "luxury",
    metric: "perKm",
    value: 40_000,
    group: "ژاپنی / کره‌ای / آلمانی",
  },
  {
    provider: "ACHAREH",
    service: "flatbed",
    metric: "baseFee",
    value: 2_500_000,
    group: "همه خودروها",
    quote: "کفی خودروبر — ورودی ۲٬۵۰۰٬۰۰۰",
  },
  { provider: "ACHAREH", service: "flatbed", metric: "perKm", value: 35_000 },
  {
    provider: "ACHAREH",
    service: "suv",
    metric: "baseFee",
    value: 1_100_000,
    group: "وانت / نیسان",
  },
  {
    provider: "ACHAREH",
    service: "suv",
    metric: "perKm",
    value: 30_000,
    group: "وانت / نیسان",
  },
  {
    provider: "ACHAREH",
    service: "luxury",
    metric: "luxuryRatio",
    value: 1.294,
    quote: "محاسبه: ۱٬۱۰۰٬۰۰۰ ÷ ۸۵۰٬۰۰۰",
  },
  {
    provider: "ACHAREH",
    service: "suv",
    metric: "suvRatio",
    value: 1.294,
    quote: "محاسبه: ۱٬۱۰۰٬۰۰۰ ÷ ۸۵۰٬۰۰۰",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     امدادها  [private]
     ───────────────────────────────────────────────────────────────────────── */
  { provider: "EMDADHA", service: "towTruck", metric: "baseFee", value: 850_000 },
  { provider: "EMDADHA", service: "towTruck", metric: "perKm", value: 35_000 },

  /* ─────────────────────────────────────────────────────────────────────────
     یدک‌کش (yadak-kesh.ir)  [private]
     ───────────────────────────────────────────────────────────────────────── */
  {
    provider: "YADAKKESH",
    service: "towTruck",
    metric: "baseFee",
    value: 800_000,
    group: "گروه یک (پراید، پژو، ریو، رانا، ساینا، تیبا)",
  },
  {
    provider: "YADAKKESH",
    service: "towTruck",
    metric: "perKm",
    value: 30_000,
    group: "گروه یک",
  },
  {
    provider: "YADAKKESH",
    service: "towTruck",
    metric: "baseFee",
    value: 900_000,
    group: "گروه دو (دنا، تارا، شاهین، ال۹۰، مزدا۳، چینی‌ها)",
  },
  {
    provider: "YADAKKESH",
    service: "towTruck",
    metric: "perKm",
    value: 35_000,
    group: "گروه دو",
  },
  {
    provider: "YADAKKESH",
    service: "luxury",
    metric: "baseFee",
    value: 1_200_000,
    group: "گروه سه (همه خودروهای خارجی)",
    quote: "کیلومتری ۴۰ هزار تومان و ورودی ۱٬۲۰۰٬۰۰۰ تومان",
  },
  {
    provider: "YADAKKESH",
    service: "luxury",
    metric: "perKm",
    value: 40_000,
    group: "گروه سه",
  },
  {
    provider: "YADAKKESH",
    service: "suv",
    metric: "baseFee",
    value: 1_500_000,
    group: "شاسی‌بلند با چرخ‌گیر",
    quote: "کیلومتری ۵۰ هزار تومان و ورودی ۱٬۵۰۰٬۰۰۰ تومان",
  },
  {
    provider: "YADAKKESH",
    service: "suv",
    metric: "perKm",
    value: 50_000,
    group: "شاسی‌بلند",
  },
  {
    provider: "YADAKKESH",
    service: "towTruck",
    metric: "undergroundParkingFee",
    value: 300_000,
    quote: "هزینه یدک کشیدن خودرو از پارکینگ ها در طبقات منفی تا سطح جاده ۳۰۰ هزار تومان",
  },
  {
    provider: "YADAKKESH",
    service: "luxury",
    metric: "luxuryRatio",
    value: 1.5,
    quote: "محاسبه: ورودی ۱٬۲۰۰٬۰۰۰ ÷ ۸۰۰٬۰۰۰",
  },
  {
    provider: "YADAKKESH",
    service: "luxury",
    metric: "luxuryRatio",
    value: 1.333,
    quote: "محاسبه: کیلومتری ۴۰٬۰۰۰ ÷ ۳۰٬۰۰۰",
  },
  {
    provider: "YADAKKESH",
    service: "suv",
    metric: "suvRatio",
    value: 1.875,
    quote: "محاسبه: ورودی ۱٬۵۰۰٬۰۰۰ ÷ ۸۰۰٬۰۰۰",
  },
  {
    provider: "YADAKKESH",
    service: "suv",
    metric: "suvRatio",
    value: 1.667,
    quote: "محاسبه: کیلومتری ۵۰٬۰۰۰ ÷ ۳۰٬۰۰۰",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     امداد خودرو تهران  [private]
     ───────────────────────────────────────────────────────────────────────── */
  {
    provider: "EMDADCARTEHRAN",
    service: "towTruck",
    metric: "undergroundParkingFee",
    value: 250_000,
    quote: "هر رمپ معمولاً حدود ۲۵۰ هزار تومان هزینه دارد",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     هوم‌سرویز  [private]
     ───────────────────────────────────────────────────────────────────────── */
  {
    provider: "HOMESERVIZE",
    service: "intercity",
    metric: "baseFee",
    value: 3_000_000,
    quote: "حمل خودرو با کفی ۲٬۰۰۰٬۰۰۰ تا ۴٬۰۰۰٬۰۰۰ (میانه بازه)",
  },
  {
    provider: "HOMESERVIZE",
    service: "towTruck",
    metric: "baseFee",
    value: 750_000,
    quote: "حمل با نیسان ۵۰۰٬۰۰۰ تا ۱٬۰۰۰٬۰۰۰ (میانه بازه)",
  },

  /* ─────────────────────────────────────────────────────────────────────────
     امداد خودرو (دامنه فارسی) — تعرفه ۱۴۰۴  [premium]
     غنی‌ترین منبع: تنها جایی که توقف ساعتی و رمپ هر طبقه را عدد داده
     ───────────────────────────────────────────────────────────────────────── */
  {
    provider: "IRANIANEMDAD",
    service: "towTruck",
    metric: "baseFee",
    value: 700_000,
    group: "نیسان جرثقیل",
  },
  {
    provider: "IRANIANEMDAD",
    service: "towTruck",
    metric: "perKm",
    value: 30_000,
    group: "نیسان جرثقیل",
  },
  {
    provider: "IRANIANEMDAD",
    service: "flatbed",
    metric: "baseFee",
    value: 1_800_000,
    group: "گروه یک",
  },
  {
    provider: "IRANIANEMDAD",
    service: "flatbed",
    metric: "baseFee",
    value: 2_000_000,
    group: "گروه دو",
  },
  {
    provider: "IRANIANEMDAD",
    service: "flatbed",
    metric: "perKm",
    value: 35_000,
    group: "گروه دو",
  },
  {
    provider: "IRANIANEMDAD",
    service: "luxury",
    metric: "baseFee",
    value: 3_000_000,
    group: "گروه سه (بنز، بی‌ام‌و، سوناتا، اسپورتیج، لکسوس سواری)",
    quote: "ورودی ۳٬۰۰۰٬۰۰۰ تومان، کیلومتری ۵۵٬۰۰۰ تومان",
  },
  {
    provider: "IRANIANEMDAD",
    service: "luxury",
    metric: "perKm",
    value: 55_000,
    group: "گروه سه",
  },
  {
    provider: "IRANIANEMDAD",
    service: "luxury",
    metric: "arrivalFlat",
    value: 600_000,
    group: "گروه سه",
    quote: "ایاب و ذهاب ۶۰۰٬۰۰۰ تومان",
  },
  {
    provider: "IRANIANEMDAD",
    service: "suv",
    metric: "baseFee",
    value: 3_000_000,
    group: "گروه چهار (بنز شاسی، لندکروز، موهاوی، پاژن، هایلوکس)",
  },
  {
    provider: "IRANIANEMDAD",
    service: "suv",
    metric: "perKm",
    value: 55_000,
    group: "گروه چهار",
  },
  {
    provider: "IRANIANEMDAD",
    service: "suv",
    metric: "arrivalFlat",
    value: 700_000,
    group: "گروه چهار",
    quote: "ایاب و ذهاب ۷۰۰٬۰۰۰ تومان",
  },
  {
    provider: "IRANIANEMDAD",
    service: "flatbed",
    metric: "undergroundParkingFee",
    value: 300_000,
    quote: "رمپ پارکینگ هر طبقه جهت حمل ۳۰۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "wheelLift",
    metric: "waitingPerHour",
    value: 300_000,
    quote: "هرساعت توقف نیسان چرخگیر ۳۰۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "flatbed",
    metric: "waitingPerHour",
    value: 500_000,
    quote: "هرساعت توقف خودروبر ۵۰۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "battery",
    metric: "baseFee",
    value: 600_000,
    group: "خودروی خارجی",
    quote: "باطری به باطری خارجی ۶۰۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "battery",
    metric: "baseFee",
    value: 650_000,
    group: "شاسی بلند",
    quote: "باطری به باطری شاسی بلند ۶۵۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "repair",
    metric: "baseFee",
    value: 550_000,
    group: "ایرانی",
    quote: "تعویض زاپاس ایرانی ۵۵۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "repair",
    metric: "baseFee",
    value: 600_000,
    group: "خارجی",
    quote: "تعویض زاپاس خارجی ۶۰۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "repair",
    metric: "baseFee",
    value: 700_000,
    group: "شاسی بلند",
    quote: "پنچری شاسی بلند ۷۰۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "roadside",
    metric: "baseFee",
    value: 500_000,
    quote: "۱۰ لیتر بنزین + ایاب و ذهاب ۵۰۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "luxury",
    metric: "luxuryRatio",
    value: 1.5,
    quote: "محاسبه: ورودی گروه سه ۳٬۰۰۰٬۰۰۰ ÷ گروه دو ۲٬۰۰۰٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "luxury",
    metric: "luxuryRatio",
    value: 1.571,
    quote: "محاسبه: کیلومتری ۵۵٬۰۰۰ ÷ ۳۵٬۰۰۰",
  },
  {
    provider: "IRANIANEMDAD",
    service: "suv",
    metric: "suvRatio",
    value: 1.5,
    quote: "محاسبه: ورودی گروه چهار ۳٬۰۰۰٬۰۰۰ ÷ گروه دو ۲٬۰۰۰٬۰۰۰",
  },
]
