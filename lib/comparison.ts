import { defaultServices } from "@/pricing/defaults"
import { estimate as calculateEstimate } from "@/pricing/engine"
import { findService } from "@/pricing/services"
import { usesYadakEngine } from "@/pricing/yadak"
import type { ConditionId, PricingConfig, VehicleTypeId } from "@/pricing/types"

/**
 * سرویس‌هایی که صفحه‌ی مقایسه درباره‌شان محتوای آموزشی دارد.
 * قیمت‌ها از پنل مدیریت خوانده می‌شود، ولی متن مقایسه دستی نوشته شده است.
 */
export type EstimatorServiceId =
  | "kafi"
  | "expert-flatbed"
  | "yadak"
  | "emdad"
  | "battery"
  | "repair"
  | "winch"
  | "motorcycle"
  | "intercity"

/**
 * موتور مقایسه هوشمند خدمات — کاربر ابتدا به چند سوال پاسخ می‌دهد، سپس همه
 * سرویس‌ها بر اساس ایمنی، ریسک آسیب، تناسب فنی و هزینه امتیازدهی و مقایسه
 * می‌شوند. هدف، آموزش و هدایت به امن‌ترین سرویس است، نه گران‌ترین.
 * کاملاً سمت کلاینت و بدون وابستگی به سرور.
 */

/* ────────── پروفایل پاسخ‌ها ────────── */

export type ComparisonVehicleClass = "car" | "suv" | "pickup" | "van" | "motorcycle"
export type ComparisonTrip = "none" | "city" | "near" | "far"

export type ComparisonProfile = {
  vehicleClass: ComparisonVehicleClass
  running: boolean
  transmission: "automatic" | "manual"
  luxury: boolean
  electric: boolean
  lowClearance: boolean
  accident: boolean
  lockedWheels: boolean
  offroad: boolean
  trip: ComparisonTrip
  /** خودرو تازه خریداری شده و هنوز تحویل نگرفته‌اید */
  newPurchase?: boolean
}

export type Verdict = "recommended" | "possible" | "not-recommended"
export type LevelId = "high" | "medium" | "low"

export type ServiceComparison = {
  serviceId: EstimatorServiceId
  title: string
  href: string
  /** امتیاز تناسب ۰ تا ۱۰۰ */
  score: number
  verdict: Verdict
  /** سطح ایمنی برای این خودروی مشخص */
  safety: LevelId
  /** ریسک آسیب برای این خودروی مشخص */
  damageRisk: LevelId
  pros: string[]
  cons: string[]
  suitableFor: string
  arrival: string
  priceLow: number | null
  priceHigh: number | null
  /**
   * قیمت یدک‌کش به گروه تعرفه خودرو وابسته است و صفحه مقایسه مدل
   * دقیق را نمی‌پرسد. پس عدد این ستون «شروع از ارزان‌ترین گروه»
   * است، نه قیمت قطعی خودروی مشتری — و رابط کاربری باید همین را بگوید.
   */
  priceIsStartingPoint?: boolean
  /** دلایل فنی امتیاز — مختص شرایط کاربر */
  reasons: string[]
}

export type ComparisonResult = {
  services: ServiceComparison[]
  best: ServiceComparison
  explanation: string
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  recommended: "پیشنهاد می‌شود",
  possible: "قابل استفاده",
  "not-recommended": "توصیه نمی‌شود",
}

export const LEVEL_LABEL: Record<LevelId, string> = {
  high: "بالا",
  medium: "متوسط",
  low: "کم",
}

/* ────────── مشخصات پایه هر سرویس ────────── */

type ServiceBaseInfo = {
  base: number
  pros: string[]
  cons: string[]
  suitableFor: string
  arrival: string
}

const SERVICE_INFO: Record<EstimatorServiceId, ServiceBaseInfo> = {
  kafi: {
    base: 82,
    pros: [
      "حمل کامل روی سطح کفی — هیچ چرخی با زمین تماس ندارد",
      "سازگار با همه گیربکس‌ها، خودروهای برقی و چهارچرخ محرک",
      "کمترین ریسک برای جلوبندی، شاسی و بدنه",
    ],
    cons: [
      "هزینه کمی بالاتر از یدک‌کش معمولی",
      "برای بارگیری به فضای توقف مناسب نیاز دارد",
    ],
    suitableFor: "همه خودروها؛ به‌ویژه اتومات، برقی، لوکس و کف‌پایین",
    arrival: "حدود ۳۰ تا ۶۰ دقیقه در تهران",
  },
  "expert-flatbed": {
    base: 34,
    pros: [
      "کارشناس خودرو پیش از بارگیری خودرو را در محل بررسی می‌کند",
      "گزارش عکس‌دار و مکتوب پیش از امضای فرم تحویل به دست شما می‌رسد",
      "حمل کامل روی کفی — خودروی نو بدون کارکرد به مقصد می‌رسد",
    ],
    cons: [
      "علاوه بر هزینه‌ی حمل، کارمزد کارشناسی هم دارد",
      "برای خودرویی که قبلاً دیده و تأیید کرده‌اید، بیش از نیاز است",
      "به هماهنگی زمان حضور فروشنده نیاز دارد",
    ],
    suitableFor: "تحویل خودروی خریداری‌شده از نمایندگی، نمایشگاه، مزایده یا شهر دیگر",
    arrival: "هماهنگی زمان حضور کارشناس و کفی — معمولاً همان روز یا روز بعد",
  },
  yadak: {
    base: 62,
    pros: [
      "ارزان‌ترین روش جابه‌جایی در مسافت کوتاه",
      "اعزام سریع در معابر کم‌عرض و کوچه‌ها",
    ],
    cons: [
      "دو چرخ خودرو روی زمین می‌ماند و درگیر مسیر می‌شود",
      "برای گیربکس اتومات، خودروهای برقی و کف‌پایین مناسب نیست",
      "در مسیر طولانی به جلوبندی فشار می‌آورد",
    ],
    suitableFor: "خودروی دنده‌ای سالم در جابه‌جایی کوتاه درون‌شهری",
    arrival: "حدود ۳۰ تا ۶۰ دقیقه در تهران",
  },
  emdad: {
    base: 45,
    pros: [
      "اعزام امدادگر به محل — بدون نیاز به جابه‌جایی خودرو",
      "تشخیص فنی حضوری پیش از تصمیم به حمل",
    ],
    cons: [
      "همه عیب‌ها در محل قابل رفع نیست",
      "برای خودروی تصادفی یا نیازمند حمل، راه‌حل نهایی نیست",
    ],
    suitableFor: "خرابی‌های احتمالاً قابل رفع در محل (استارت، فیوز، پنچری و...)",
    arrival: "حدود ۳۰ تا ۴۵ دقیقه در تهران",
  },
  battery: {
    base: 35,
    pros: [
      "سریع‌ترین راه‌حل برای باتری خالی — در محل حل می‌شود",
      "بدون هزینه حمل و جابه‌جایی",
    ],
    cons: [
      "فقط مشکل باتری و استارت را پوشش می‌دهد",
      "اگر عیب از جای دیگری باشد، باید سراغ سرویس دیگری رفت",
    ],
    suitableFor: "خودرویی که فقط روشن نمی‌شود و مشکوک به باتری است",
    arrival: "حدود ۲۰ تا ۴۰ دقیقه در تهران",
  },
  repair: {
    base: 35,
    pros: [
      "تعمیر سبک در محل — گاهی بدون نیاز به تعمیرگاه راه می‌افتید",
      "هزینه کمتر نسبت به حمل + تعمیرگاه برای عیب‌های ساده",
    ],
    cons: [
      "عیب‌های موتوری جدی و گیربکسی در محل قابل تعمیر نیست",
      "به قطعه یدکی موجود در محل وابسته است",
    ],
    suitableFor: "عیب‌های سبک و مشخص؛ تسمه، شیلنگ، فیوز، پنچری",
    arrival: "حدود ۳۰ تا ۴۵ دقیقه در تهران",
  },
  winch: {
    base: 18,
    pros: [
      "تنها راه اصولی رهاسازی از گودال، برف، گل و شیب تند",
      "بارگیری خودروی چرخ‌قفل روی کفی را ممکن می‌کند",
    ],
    cons: [
      "به‌تنهایی خودرو را جابه‌جا نمی‌کند و معمولاً مکمل کفی است",
      "در صورت اجرای غیراصولی، ریسک آسیب به شاسی دارد",
    ],
    suitableFor: "خودروی خارج‌شده از جاده یا با چرخ قفل‌شده",
    arrival: "حدود ۴۰ تا ۷۰ دقیقه بسته به محل",
  },
  motorcycle: {
    base: 12,
    pros: [
      "مهار چندنقطه‌ای تخصصی برای حفظ تعادل موتور",
      "مناسب موتورهای سنگین و دارای بدنه حساس",
    ],
    cons: ["فقط برای موتورسیکلت طراحی شده است"],
    suitableFor: "انواع موتورسیکلت و وسایل دوچرخ موتوری",
    arrival: "حدود ۳۰ تا ۶۰ دقیقه در تهران",
  },
  intercity: {
    base: 30,
    pros: [
      "حمل یکسره روی کفی در مسیرهای طولانی — بدون فرسایش و کارکرد",
      "بیمه حمل و هماهنگی مبدأ تا مقصد در سراسر کشور",
    ],
    cons: [
      "برای جابه‌جایی درون‌شهری کوتاه، بیش از نیاز است",
      "زمان هماهنگی بیشتری نسبت به سرویس‌های شهری دارد",
    ],
    suitableFor: "جابه‌جایی بین‌شهری و مسیرهای طولانی",
    arrival: "هماهنگی و اعزام معمولاً در همان روز",
  },
}

const COMPARED_SERVICES: EstimatorServiceId[] = [
  "kafi",
  "expert-flatbed",
  "yadak",
  "winch",
  "emdad",
  "battery",
  "repair",
  "motorcycle",
  "intercity",
]

/* ────────── نگاشت پروفایل به ورودی تعرفه ────────── */

function vehicleTypeFor(p: ComparisonProfile): VehicleTypeId {
  if (p.electric) return "electric"
  if (p.luxury) return "lux"
  if (p.lowClearance) return "sport"
  if (p.vehicleClass === "suv") return "suv"
  if (p.vehicleClass === "pickup") return "pickup"
  if (p.vehicleClass === "van") return "van"
  return "sedan"
}

function conditionFor(p: ComparisonProfile): ConditionId {
  if (p.accident) return "accident"
  if (!p.running) return "not-running"
  if (p.lowClearance) return "low-clearance"
  return "running"
}

function tripDistanceFor(trip: ComparisonTrip): {
  distanceKm: number
  intercity: boolean
} {
  switch (trip) {
    case "far":
      return { distanceKm: 600, intercity: true }
    case "near":
      return { distanceKm: 150, intercity: true }
    case "city":
      return { distanceKm: 15, intercity: false }
    default:
      return { distanceKm: 10, intercity: false }
  }
}

/* ────────── قواعد امتیازدهی فنی ────────── */

function scoreService(
  id: EstimatorServiceId,
  p: ComparisonProfile,
): { score: number; reasons: string[] } {
  const reasons: string[] = []
  let s = SERVICE_INFO[id].base
  const moto = p.vehicleClass === "motorcycle"

  // موتورسیکلت — مسیر تصمیم جداگانه
  if (moto) {
    if (id === "motorcycle") {
      s += 80
      reasons.push(
        "موتورسیکلت هنگام حمل باید با مهار چندنقطه‌ای ثابت شود؛ این سرویس دقیقاً برای همین تجهیز شده است",
      )
    } else if (id === "kafi") {
      s -= 25
      reasons.push("کفی عمومی فقط با تجهیز مهار مخصوص موتور قابل استفاده است")
    } else if (id === "emdad" || id === "battery" || id === "repair") {
      s -= 15
    } else {
      s -= 50
      reasons.push("این سرویس برای موتورسیکلت طراحی نشده است")
    }
  } else if (id === "motorcycle") {
    s -= 10
    reasons.push("این سرویس مخصوص موتورسیکلت است")
  }

  const auto = p.transmission === "automatic" && !moto

  switch (id) {
    case "kafi": {
      if (auto) {
        s += 8
        reasons.push(
          "در حمل روی کفی، گیربکس اتومات اصلاً نمی‌چرخد و از آسیب چرخش بدون روغن‌کاری در امان است",
        )
      }
      if (p.electric) {
        s += 8
        reasons.push(
          "در خودروهای برقی و هیبریدی، چرخش چرخ‌ها هنگام بکسل می‌تواند به موتور الکتریکی آسیب بزند؛ کفی این ریسک را حذف می‌کند",
        )
      }
      if (p.luxury) s += 6
      if (p.lowClearance) {
        s += 4
        reasons.push("بارگیری با رمپ کم‌شیب برای خودروی کف‌پایین امکان‌پذیر است")
      }
      if (p.accident) {
        s += 6
        reasons.push(
          "در خودروی تصادفی، تعلیق و فرمان قابل اعتماد نیست و حمل کامل روی کفی تنها روش مطمئن است",
        )
      }
      if (p.lockedWheels) s += 4
      if (p.offroad) {
        s -= 15
        reasons.push(
          "تا پیش از رهاسازی خودرو از خاک، گودال یا شیب، کفی به‌تنهایی کافی نیست",
        )
      }
      if (p.trip === "none") s -= 20
      if (p.trip === "far") s += 6
      break
    }
    case "yadak": {
      if (auto) {
        s -= 25
        reasons.push(
          "در بکسل با چرخ‌های روی زمین، پمپ روغن گیربکس اتومات کار نمی‌کند و قطعات داخلی بدون روغن‌کاری می‌چرخند",
        )
      }
      if (p.electric) {
        s -= 30
        reasons.push(
          "در بسیاری از خودروهای برقی، چرخش چرخ محرک هنگام بکسل برق تولید می‌کند و به مدارها و موتور الکتریکی آسیب می‌زند",
        )
      }
      if (p.luxury) s -= 15
      if (p.lowClearance) {
        s -= 18
        reasons.push(
          "زاویه بکسل برای خودروی کف‌پایین باعث برخورد سپر و کف خودرو با زمین می‌شود",
        )
      }
      if (p.accident) {
        s -= 25
        reasons.push(
          "کشیدن خودروی تصادفی روی زمین می‌تواند آسیب تعلیق و بدنه را تشدید کند",
        )
      }
      if (p.lockedWheels) {
        s -= 35
        reasons.push("چرخ قفل‌شده نمی‌غلتد و بکسل معمولی عملاً غیرممکن است")
      }
      if (p.offroad) s -= 15
      if (p.trip === "far") {
        s -= 25
        reasons.push(
          "بکسل ممتد در مسیر طولانی به جلوبندی و لاستیک‌ها فشار زیادی وارد می‌کند",
        )
      }
      if (p.trip === "none") s -= 20
      if (
        !auto &&
        !p.electric &&
        !p.luxury &&
        !p.lowClearance &&
        !p.accident &&
        !p.lockedWheels &&
        !p.offroad &&
        p.trip === "city"
      ) {
        s += 5
        reasons.push(
          "برای خودروی دنده‌ای بدون شرایط خاص در مسافت کوتاه، گزینه‌ای اقتصادی است",
        )
      }
      break
    }
    case "winch": {
      if (p.offroad) {
        s += 55
        reasons.push(
          "خروج از جاده پیش از هر چیز به رهاسازی اصولی با وینچ و نقاط اتصال استاندارد نیاز دارد",
        )
      }
      if (p.lockedWheels) {
        s += 30
        reasons.push("خودروی چرخ‌قفل باید با وینچ و غلتک روی کفی بارگیری شود")
      }
      if (!p.offroad && !p.lockedWheels) {
        s -= 8
        reasons.push("خودروی شما به رهاسازی نیاز ندارد")
      }
      break
    }
    case "emdad": {
      if (!p.running && !p.accident) {
        s += 18
        reasons.push(
          "روشن‌نشدن خودرو اغلب ریشه در باتری، استارت یا سوخت‌رسانی دارد و گاهی در محل قابل رفع است",
        )
      }
      if (p.running && p.trip === "none") s += 20
      if (p.accident) {
        s -= 20
        reasons.push("خودروی تصادفی معمولاً به حمل، نه تعمیر در محل، نیاز دارد")
      }
      if (p.trip === "far") s -= 20
      if (p.trip === "near") s -= 10
      if (p.offroad) s += 5
      break
    }
    case "battery": {
      if (!p.running && !p.accident) {
        s += 28
        reasons.push(
          "رایج‌ترین علت روشن‌نشدن، باتری خالی است و با تعویض یا شارژ در محل حل می‌شود",
        )
      }
      if (p.running) s -= 20
      if (p.accident) s -= 30
      if (p.electric && !p.running) {
        s -= 10
        reasons.push("سیستم برق خودروهای برقی متفاوت است و به تشخیص تخصصی نیاز دارد")
      }
      if (p.trip === "far") s -= 15
      break
    }
    case "repair": {
      if (!p.running && !p.accident) {
        s += 22
        reasons.push("عیب‌های سبک مثل تسمه، فیوز یا شیلنگ گاهی در محل قابل تعمیر است")
      }
      if (p.running && p.trip === "none") s += 10
      if (p.accident) {
        s -= 25
        reasons.push("خسارت تصادف در محل قابل تعمیر نیست")
      }
      if (p.trip === "far") s -= 15
      break
    }
    case "expert-flatbed": {
      if (p.newPurchase) {
        s += 52
        reasons.push(
          "خودرو را تازه خریده‌اید؛ پس از امضای فرم تحویل، اثبات ایراد قبلی عملاً غیرممکن می‌شود",
        )
        if (p.trip === "far" || p.trip === "near") {
          s += 10
          reasons.push("خودرو در شهر دیگری است و بازگشت برای اعتراض پرهزینه است")
        }
        if (p.luxury || p.electric) {
          s += 8
          reasons.push(
            "در خودروی گران‌قیمت، هزینه‌ی کارشناسی در برابر ریسک ایراد پنهان ناچیز است",
          )
        }
      } else {
        s -= 22
        reasons.push(
          "این سرویس برای لحظه‌ی خرید و تحویل خودرو طراحی شده، نه برای خرابی در مسیر",
        )
      }
      if (p.accident) {
        s -= 18
        reasons.push("برای خودروی تصادفی، اولویت حمل است نه کارشناسی خرید")
      }
      if (!p.running && !p.newPurchase) s -= 12
      if (p.offroad) s -= 20
      if (p.trip === "none") s -= 24
      break
    }
    case "intercity": {
      if (p.trip === "far") {
        s += 45
        reasons.push(
          "برای مسیر طولانی بین‌شهری، حمل یکسره روی کفی هم ایمن‌تر و هم به‌صرفه‌تر از هر روش دیگر است",
        )
      }
      if (p.trip === "near") s += 20
      if (p.trip === "city") {
        s -= 15
        reasons.push("برای جابه‌جایی درون‌شهری، کفی خودروبر شهری کافی است")
      }
      if (p.trip === "none") s -= 25
      if (p.offroad) s -= 10
      break
    }
    default:
      break
  }

  return { score: Math.max(4, Math.min(98, Math.round(s))), reasons }
}

function verdictFor(score: number): Verdict {
  if (score >= 70) return "recommended"
  if (score >= 40) return "possible"
  return "not-recommended"
}

/** ایمنی و ریسک آسیب — متناسب با شرایط همین خودرو، نه به‌صورت کلی */
function levelsFor(
  id: EstimatorServiceId,
  p: ComparisonProfile,
  score: number,
): { safety: LevelId; damageRisk: LevelId } {
  if (
    id === "kafi" ||
    id === "expert-flatbed" ||
    id === "intercity" ||
    id === "motorcycle"
  ) {
    return { safety: "high", damageRisk: "low" }
  }
  if (id === "yadak") {
    const risky =
      p.transmission === "automatic" ||
      p.electric ||
      p.lowClearance ||
      p.accident ||
      p.lockedWheels ||
      p.trip === "far"
    return risky
      ? { safety: "low", damageRisk: "high" }
      : { safety: "medium", damageRisk: "medium" }
  }
  if (id === "winch") {
    return score >= 40
      ? { safety: "medium", damageRisk: "medium" }
      : { safety: "medium", damageRisk: "low" }
  }
  // خدمات در‌محل — خودرو جابه‌جا نمی‌شود
  return { safety: "high", damageRisk: "low" }
}

/* ────────── خروجی مقایسه ────────── */

/**
 * ارزان‌ترین گروه فرمولی نرخ‌نامه را پیدا می‌کند و یک خودروی واقعی از
 * همان گروه برمی‌گرداند.
 *
 * چرا این‌گونه و نه با فرمول دستی:
 * صفحه مقایسه فقط «دسته خودرو» را می‌پرسد، نه مدل دقیق را؛ پس
 * گروه تعرفه قابل تعیین نیست. به جای حدس زدن گروه یا نوشتن دوباره‌ی
 * فرمول در این فایل، یک خودروی واقعی از ارزان‌ترین گروه را به همان
 * موتور قیمت می‌دهیم و خروجی را «شروع از» برچسب می‌زنیم. یک منبع
 * حقیقت می‌ماند و هیچ عددی دروغین نمی‌شود.
 */
function cheapestGroupVehicleId(config: PricingConfig): string | null {
  const groups = (config.yadakKesh?.groups ?? []).filter(
    (g) => g.enabled && g.pricingMode === "formula" && g.entryFee > 0,
  )
  if (groups.length === 0) return null
  const cheapest = groups.reduce(
    (min, g) => (g.entryFee < min.entryFee ? g : min),
    groups[0],
  )
  const vehicle = (config.yadakKesh?.vehicles ?? []).find(
    (v) => v.enabled && !v.needsReview && v.tariffGroup === cheapest.id,
  )
  return vehicle?.id ?? null
}

function estimateFor(
  id: EstimatorServiceId,
  p: ComparisonProfile,
  config: PricingConfig,
): {
  priceLow: number | null
  priceHigh: number | null
  priceIsStartingPoint: boolean
} {
  const empty = {
    priceLow: null,
    priceHigh: null,
    priceIsStartingPoint: false,
  }
  const model = findService(config.services, id)
  if (!model) return empty
  const yadak = usesYadakEngine(id, config.yadakKesh)
  const modelId = yadak ? cheapestGroupVehicleId(config) : null
  if (yadak && !modelId) return empty
  const { distanceKm, intercity } = tripDistanceFor(p.trip)
  try {
    const est = calculateEstimate(config, {
      serviceId: id,
      distanceKm: model.needsDestination ? distanceKm : 0,
      intercity: model.needsDestination ? intercity : false,
      vehicle: model.supportedVehicles.length > 1 ? vehicleTypeFor(p) : null,
      vehicleModelId: modelId,
      distanceIsMeasured: true,
      condition: model.needsCondition ? conditionFor(p) : null,
      timing: "immediate",
      night: false,
      needsInspection: id === "expert-flatbed",
      /*
       * جدول مقایسه باید سیب را با سیب مقایسه کند: فقط هزینه حمل.
       * اگر روزی مالک افزودنی کارشناسی را پیش‌فرض روشن کند، بدون این خط
       * ۳٫۵ میلیون تومان به ستون یدک‌کش اضافه می‌شد و مقایسه بی‌معنا می‌شد.
       */
      selectedAddOns: [],
      inspectionType: p.luxury ? "luxury" : "used",
      sellerType: "dealer",
      writtenReport: true,
      vehicleValue: p.luxury ? 3_200_000_000 : 1_200_000_000,
    })
    if (!est) return empty
    /*
     * اگر موتور قیمت به مسیر استعلام رفته، جدول مقایسه حق ندارد
     * عددی بسازد — صفر هم یک عدد دروغین است. خالی می‌ماند تا
     * رابط کاربری «نیازمند استعلام» نشان دهد.
     */
    if (est.quote) return empty
    return {
      priceLow: est.priceLow,
      priceHigh: est.priceHigh,
      priceIsStartingPoint: yadak,
    }
  } catch {
    return empty
  }
}

function buildExplanation(p: ComparisonProfile, best: ServiceComparison): string {
  const facts: string[] = []
  if (p.vehicleClass === "motorcycle") {
    facts.push(
      "وسیله شما موتورسیکلت است و تعادل آن هنگام حمل فقط با مهار چندنقطه‌ای حفظ می‌شود",
    )
  }
  if (p.transmission === "automatic" && p.vehicleClass !== "motorcycle") {
    facts.push(
      "خودروی شما گیربکس اتومات دارد و هنگام بکسل با چرخ‌های روی زمین، قطعات گیربکس بدون روغن‌کاری می‌چرخند و در معرض آسیب جدی هستند",
    )
  }
  if (p.electric) {
    facts.push(
      "در خودروهای برقی و هیبریدی، چرخش چرخ‌ها هنگام بکسل به موتور الکتریکی و مدارهای قدرت آسیب می‌زند",
    )
  }
  if (p.lowClearance) {
    facts.push("ارتفاع کم شاسی، ریسک برخورد سپر و کف خودرو را در بکسل معمولی بالا می‌برد")
  }
  if (p.accident) {
    facts.push(
      "در خودروی تصادفی، سیستم تعلیق و فرمان قابل اعتماد نیست و کشیدن روی زمین خسارت را بیشتر می‌کند",
    )
  }
  if (p.lockedWheels) {
    facts.push("چرخ قفل‌شده نمی‌غلتد و خودرو باید با وینچ بارگیری شود")
  }
  if (p.offroad) {
    facts.push("خروج از جاده پیش از حمل، به رهاسازی اصولی با وینچ نیاز دارد")
  }
  if (!p.running && !p.accident) {
    facts.push(
      "روشن‌نشدن خودرو اغلب ریشه در باتری، استارت یا سوخت‌رسانی دارد و گاهی بدون حمل و در محل قابل رفع است",
    )
  }
  if (p.trip === "far") {
    facts.push("برای مسیر طولانی بین‌شهری، حمل کامل روی کفی از بکسل ممتد ایمن‌تر است")
  }
  if (p.newPurchase) {
    facts.push(
      "خودرو را تازه خریده‌اید و هنوز تحویل نگرفته‌اید؛ پس از امضای صورتجلسه‌ی تحویل، پیگیری ایرادهای قبلی عملاً غیرممکن می‌شود",
    )
  }
  const base = facts.length > 0 ? `${facts.join(". ")}. ` : ""
  return `${base}بر اساس همین شرایط، «${best.title}» امن‌ترین و مناسب‌ترین انتخاب برای شماست.`
}

export function compareServices(
  profile: ComparisonProfile,
  config: PricingConfig,
): ComparisonResult {
  const services = COMPARED_SERVICES.map((id): ServiceComparison => {
    const model = findService(config.services, id) ?? findService(defaultServices, id)
    const info = SERVICE_INFO[id]
    const { score, reasons } = scoreService(id, profile)
    const { safety, damageRisk } = levelsFor(id, profile, score)
    const { priceLow, priceHigh, priceIsStartingPoint } = estimateFor(id, profile, config)
    return {
      serviceId: id,
      title: model?.title ?? id,
      href: model?.href ?? "#",
      score,
      verdict: verdictFor(score),
      safety,
      damageRisk,
      pros: info.pros,
      cons: info.cons,
      suitableFor: info.suitableFor,
      arrival: info.arrival,
      priceLow,
      priceHigh,
      priceIsStartingPoint,
      reasons,
    }
  }).sort((a, b) => b.score - a.score)

  const best = services[0]
  return { services, best, explanation: buildExplanation(profile, best) }
}

/* ────────── حمل ویژه: دسته‌هایی که موتور مقایسه نباید برایشان قیمت بسازد ────────── */

/**
 * ون، مینی‌بوس، کامیونت، آمبولانس، بابکت، مینی‌بیل و لیفتراک.
 *
 * چرا اینجا فقط متن است و هیچ عددی نیست:
 * SERVICE_INFO فقط سرویس‌های سواری‌محور را می‌شناسد. اگر یک لیفتراک ۳ تنی وارد
 * این مسیر شود، خروجی «کفی معمولی» می‌شود که هم تجهیز غلطی است و هم قیمتش
 * گمراه‌کننده. پس به جای عدد، مسیر استعلام را نشان می‌دهیم.
 */
export type SpecialVehicleAdvisory = {
  needsSpecialEquipment: string
  automaticPricingUnavailable: string
  specialistConfirmationRequired: string
  cta: string
}

export const SPECIAL_VEHICLE_ADVISORY: SpecialVehicleAdvisory = {
  needsSpecialEquipment:
    "این دسته به بارگیر و تجهیزات مخصوص نیاز دارد — کفی سواری معمولی برای آن مناسب نیست.",
  automaticPricingUnavailable:
    "محاسبهٔ خودکار قیمت برای این دسته فعال نیست؛ نرخ ثابتی وجود ندارد که بتوان از پیش اعلام کرد.",
  specialistConfirmationRequired:
    "قیمت و نوع بارگیر باید توسط کارشناس و بر اساس وزن، ابعاد و شرایط محل تأیید شود.",
  cta: "ثبت درخواست استعلام",
}

/** عنوان دسته‌های حمل ویژه — فقط برای نمایش. */
export const SPECIAL_VEHICLE_LABELS: string[] = [
  "ون",
  "مینی‌بوس",
  "کامیونت",
  "آمبولانس",
  "بابکت",
  "مینی‌بیل",
  "لیفتراک",
]
