/**
 * pricing/types.ts — قرارداد نوع‌های موتور قیمت‌گذاری سیروان
 * ═══════════════════════════════════════════════════════════════════════════
 * این فایل «زبان مشترک» کل پلتفرم قیمت است. هیچ عدد و هیچ منطقی اینجا نیست —
 * فقط تعریف می‌کند که هر چیز چه شکلی دارد.
 *
 * قانون طلایی معماری:
 *   داده (PricingConfig)  ≠  منطق (calculator/engine)  ≠  رابط کاربری (admin)
 * تنها راه تغییر قیمت، تغییر PricingConfig است؛ نه دست‌کاری کد.
 */

/* ═══════════════════════════════════════════════════════════════════
   ۱) واحدها و مفاهیم پایه
   ═══════════════════════════════════════════════════════════════════ */

/** مبلغ به واحد پول پیکربندی‌شده (پیش‌فرض: تومان) */
export type Money = number

/** ضریب نسبی: ۱ یعنی بدون تغییر، ۱٫۲ یعنی ۲۰٪ گران‌تر، ۰٫۹ یعنی ۱۰٪ ارزان‌تر */
export type Multiplier = number

/** درصد — همیشه به صورت عدد انسانی ذخیره می‌شود: ۱۵ یعنی ۱۵٪ */
export type Percent = number

/** سطح اطمینان به یک عدد استخراج‌شده یا تحقیق‌شده */
export type Confidence = "high" | "medium" | "low"

export const confidenceLabels: Record<Confidence, string> = {
  high: "بالا — مستقیم از جدول تعرفه خوانده شده",
  medium: "متوسط — خوانده شده ولی بهتر است یک‌بار بررسی شود",
  low: "پایین — تصویر ناخوانا بود؛ حتماً بررسی و اصلاح کنید",
}

/* ═══════════════════════════════════════════════════════════════════
   ۲) تنظیمات عمومی کسب‌وکار
   ═══════════════════════════════════════════════════════════════════ */

export type RoundingMode = "nearest" | "up" | "down"

export type GeneralSettings = {
  /** واحد پول نمایشی */
  currency: string
  /** نرخ هر کیلومتر داخل شهر */
  cityPerKm: Money
  /** نرخ هر کیلومتر بین‌شهری */
  intercityPerKm: Money
  /** حداقل مبلغ قابل صدور فاکتور (کف تعرفه کل پلتفرم) */
  minimumCharge: Money
  /** بیشترین مسافتی که ناوگان می‌پذیرد (کیلومتر) — بیشتر از آن هشدار می‌دهد */
  maxDistanceKm: number

  /** ضریب اعزام شبانه */
  nightCoefficient: Multiplier
  /** ساعت شروع شب (۰ تا ۲۳) */
  nightFromHour: number
  /** ساعت پایان شب (۰ تا ۲۳) */
  nightToHour: number
  /** ضریب روزهای تعطیل رسمی */
  holidayCoefficient: Multiplier
  /** ضریب ترافیک سنگین / جاده صعب‌العبور / شرایط جوی */
  trafficCoefficient: Multiplier

  /** دقایق انتظار رایگان امدادگر در محل */
  freeWaitingMinutes: number
  /** نرخ هر دقیقه انتظار پس از دقایق رایگان */
  waitingPerMinute: Money
  /** هزینه خروج از پارکینگ (زیرزمینی یا شیب‌دار) */
  parkingFee: Money
  /** هزینه بارگیری تخصصی (وینچ، ریل، مهار ویژه) */
  loadingFee: Money
  /** هزینه هر توقف اضافه در مسیر */
  extraStopFee: Money
  /** ورودیه جمع‌آوری خودرو داخل شهر تهران */
  cityEntryFee: Money

  /** مالیات بر ارزش افزوده (درصد) — ۰ یعنی غیرفعال */
  vatPercent: Percent
  /** آیا مالیات روی مبلغ نهایی اعمال شود؟ */
  vatEnabled: boolean

  /** گرد کردن خودکار مبالغ نهایی */
  roundingEnabled: boolean
  /** مبالغ به مضرب این عدد گرد می‌شوند */
  roundTo: Money
  /** جهت گرد کردن */
  roundingMode: RoundingMode

  /**
   * پهنای بازه قیمت اعلامی به مشتری (± درصد).
   * ⚠️ این درصد فقط روی «اجزای متغیر» اعمال می‌شود (مسافت، شرایط، انتظار)
   * و هرگز روی اجزای قطعی مثل هزینه پایه، افزودنی‌های ثابت و مالیات.
   * ۰ یعنی یک عدد قطعی.
   */
  rangeSpreadPercent: Percent

  /**
   * سقف مطلق پهنای بازه نسبت به قیمت مورد انتظار (± درصد).
   * حتی اگر بخش متغیر بزرگ باشد، بازه از این درصد پهن‌تر نمی‌شود.
   * سوپاپ اطمینان علیه «بازه بی‌معنی».
   */
  maxRangeSpreadPercent: Percent

  /** درصد تعدیل کلی شرکت روی همه قیمت‌ها (مثبت = گران‌تر، منفی = ارزان‌تر) */
  globalAdjustmentPercent: Percent

  /** اگر اختلاف تعرفه شهری با محاسبه کیلومتری از این درصد بیشتر شد، هشدار بده */
  tariffVsDistanceWarnPercent: Percent

  /** سرعت متوسط داخل شهر — فقط برای تخمین زمان سفر */
  avgSpeedCityKmh: number
  /** سرعت متوسط بین‌شهری — فقط برای تخمین زمان سفر */
  avgSpeedIntercityKmh: number
}

/* ═══════════════════════════════════════════════════════════════════
   ۳) سرویس‌ها
   ═══════════════════════════════════════════════════════════════════ */

export type VehicleTypeId =
  | "sedan"
  | "suv"
  | "pickup"
  | "van"
  | "lux"
  | "sport"
  | "classic"
  | "electric"
  | "commercial"

export type ConditionId =
  "running" | "not-running" | "accident" | "low-clearance" | "locked-wheels" | "no-wheels"

export type TimingId = "immediate" | "scheduled"

/** یک سرویس قابل فروش — همه فیلدها از پنل مدیریت قابل ویرایش‌اند */
export type ServiceDefinition = {
  /** شناسه یکتا (انگلیسی، بدون فاصله) — پس از ساخت تغییر ندهید */
  id: string
  /** نام فارسی سرویس */
  title: string
  /** توضیح کوتاه برای مشتری */
  description: string
  /** آدرس صفحه سرویس در سایت */
  href: string

  /** هزینه پایه اعزام و خدمت */
  basePrice: Money
  /** نرخ هر کیلومتر مخصوص این سرویس؛ null یعنی از تنظیمات عمومی استفاده کن */
  perKm: Money | null
  /** حداقل مبلغ این سرویس */
  minPrice: Money
  /** سقف مبلغ این سرویس — ۰ یعنی بدون سقف */
  maxPrice: Money
  /** ضریب کلی سرویس (روی کل مبلغ اعمال می‌شود) */
  coefficient: Multiplier

  /** نمایش در سایت و فرم برآورد */
  visible: boolean
  /** ترتیب نمایش — عدد کوچک‌تر بالاتر */
  priority: number
  /** رنگ نشان سرویس در پنل و سایت (HEX) */
  color: string
  /** سرویس اضطراری؟ (نمایش با نشان قرمز و اولویت اعزام) */
  emergency: boolean
  /** زمان تقریبی رسیدن به محل (دقیقه) */
  etaMinutes: number

  /** نوع خودروهایی که این سرویس پشتیبانی می‌کند */
  supportedVehicles: VehicleTypeId[]

  /** آیا این سرویس برای سفر بین‌شهری استفاده می‌شود؟ */
  intercityCapable: boolean
  /** آیا برای این سرویس باید مقصد پرسیده شود؟ */
  needsDestination: boolean
  /** آیا برای این سرویس باید وضعیت خودرو پرسیده شود؟ */
  needsCondition: boolean
  /** آیا جدول تعرفه شهری برای این سرویس معتبر است؟ */
  useCityTariff: boolean
  /** آیا برای این سرویس بارنامه صادر می‌شود؟ */
  waybillApplies: boolean
  /** آیا برای این سرویس بیمه حمل محاسبه می‌شود؟ */
  insuranceApplies: boolean
  /**
   * آیا این سرویس کارشناسی خودرو ارائه می‌دهد؟
   * اختیاری است تا پیکربندی‌های ذخیره‌شده قدیمی در KV خراب نشوند؛
   * مقدار تعریف‌نشده یعنی «خیر».
   */
  inspectionApplies?: boolean

  /**
   * دسته‌های اصلی فرم برآورد که این سرویس در آن‌ها دیده می‌شود.
   * یک سرویس می‌تواند در هر دو دسته باشد (کفی و یدک‌کش همین‌طورند)
   * و قیمتش همان یک سرویس می‌ماند. مقدار تعریف‌نشده یعنی
   * نگاشت پیش‌فرض `pricing/service-tree.ts` حاکم است.
   */
  categories?: ServiceCategoryId[]
  /**
   * زیرمجموعه درون دسته (مانند «حمل خودرو» داخل امداد خودرو).
   * null یعنی مستقیم زیر دسته نشان داده شود.
   */
  subgroupId?: string | null

  /** یادداشت داخلی مدیر */
  notes?: string
}

/**
 * دسته اصلی فرم برآورد.
 *   transport = حمل خودرو (کفی، یدک‌کش و بین‌شهری)
 *   roadside  = امداد خودرو (حمل، باتری‌به‌دست، تعمیر در محل، رهاسازی)
 */
export type ServiceCategoryId = "transport" | "roadside"

/* ═══════════════════════════════════════════════════════════════════
   ۴) شهرها و جدول تعرفه
   ═══════════════════════════════════════════════════════════════════ */

export type CityZone = "tehran-province" | "intercity"

/** یک ردیف جدول تعرفه شهرها */
export type CityTariff = {
  /** نام شهر */
  city: string
  /** استان */
  province: string
  /** قیمت پایه حرکت از تهران تا این شهر */
  basePrice: Money
  /** سقف بازه اعلامی جدول (اگر تعرفه بازه‌ای بود، مثل «۲۸-۳۰») */
  priceMax?: Money
  /** منطقه: داخل استان تهران یا بین‌شهری */
  zone: CityZone
  /** نام‌های دیگر همان شهر — برای پیدا شدن در جست‌وجو */
  aliases?: string[]

  /** ضریب پیش‌فرض شهر (روی قیمت پایه) */
  coefficient?: Multiplier
  /** ضریب مناطق دوردست */
  remoteCoefficient?: Multiplier
  /** ضریب مسیر کوهستانی */
  mountainCoefficient?: Multiplier
  /** ضریب جزیره (نیاز به شناور / لندینگ) */
  islandCoefficient?: Multiplier

  /** فعال یا غیرفعال بودن این مقصد */
  enabled: boolean
  /** سطح اطمینان به عدد استخراج‌شده از عکس تعرفه */
  confidence: Confidence
  /** کدام عکس تعرفه منبع این ردیف بوده */
  sourceImage: string
  /** آخرین به‌روزرسانی (تاریخ شمسی) */
  lastUpdated: string
  /** یادداشت دلخواه مدیر */
  notes?: string
}

/* ═══════════════════════════════════════════════════════════════════
   ۵) پله‌های مسافت
   ═══════════════════════════════════════════════════════════════════ */

/** یک پله مسافتی: از fromKm تا toKm، هر کیلومتر perKm تومان */
export type DistanceBand = {
  id: string
  /** شروع بازه (کیلومتر) */
  fromKm: number
  /** پایان بازه (کیلومتر) — null یعنی «به بالا» */
  toKm: number | null
  /** نرخ هر کیلومتر در این بازه */
  perKm: Money
  /** برچسب نمایشی */
  label: string
  enabled: boolean
}

/* ═══════════════════════════════════════════════════════════════════
   ۶) بیمه
   ═══════════════════════════════════════════════════════════════════ */

export type InsuranceBracket = {
  id: string
  /** کف ارزش خودرو */
  fromValue: Money
  /** سقف ارزش خودرو — null یعنی «به بالا» */
  toValue: Money | null
  /** درصد بیمه از ارزش خودرو */
  percent: Percent
  /** حداقل مبلغ بیمه این پله */
  minFee: Money
  /** سقف مبلغ بیمه این پله — ۰ یعنی بدون سقف */
  maxFee: Money
  label: string
  enabled: boolean
}

export type InsuranceRules = {
  /** آیا بیمه حمل فعال است؟ */
  enabled: boolean
  /** وقتی ارزش خودرو اعلام نشده، این مبلغ ثابت اعمال می‌شود */
  defaultFee: Money
  /** پله‌های ارزش خودرو */
  brackets: InsuranceBracket[]
}

/* ═══════════════════════════════════════════════════════════════════
   ۷) بارنامه
   ═══════════════════════════════════════════════════════════════════ */

export type WaybillMode = "fixed" | "percentage" | "per_km"

export type WaybillRules = {
  enabled: boolean
  /** روش محاسبه */
  mode: WaybillMode
  /** مبلغ ثابت — در حالت fixed */
  fixedAmount: Money
  /** درصد از مبلغ حمل — در حالت percentage */
  percent: Percent
  /** نرخ هر کیلومتر — در حالت per_km */
  perKm: Money
  /** حداقل مبلغ بارنامه */
  minAmount: Money
  /** سقف مبلغ بارنامه — ۰ یعنی بدون سقف */
  maxAmount: Money
  /** فقط برای سفرهای بین‌شهری صادر شود؟ */
  intercityOnly: boolean
}

/* ══════════════════════════════════════════════════════════
   ۷.۵) بارنامه و بیمه‌نامه بر پایه ارزش خودرو
   ══════════════════════════════════════════════════════════
   قاعده کسب‌وکار: مبلغ اسناد حمل (بارنامه + بیمه‌نامه) از ارزش خودرو
   تعیین می‌شود: هر ۱ میلیارد تومان ارزش → ۵۰۰ هزار تومان.
   هر دو عدد از پنل قابل تغییرند و در کد هاردکد نمی‌شوند.
   ══════════════════════════════════════════════════════════ */

/** روش تبدیل ارزش خودرو به تعداد پله */
export type DocumentFeeStepRounding = "ceil" | "proportional"

export type DocumentFeeRules = {
  enabled: boolean
  /** برچسبی که در فاکتور مشتری دیده می‌شود */
  label: string
  /** هر چند تومان ارزش خودرو یک پله است (پیش‌فرض ۱ میلیارد) */
  valueStep: Money
  /** مبلغ هر پله (پیش‌فرض ۵۰۰ هزار) */
  feePerStep: Money
  /**
   * ceil         = هر پله شروع‌شده کامل حساب می‌شود (۱۲۰۰م → ۲ پله)
   * proportional = نسبتی حساب می‌شود (۱۲۰۰م → ۱٫۲ پله)
   */
  stepRounding: DocumentFeeStepRounding
  /** حداقل مبلغ — ۰ یعنی بدون حداقل */
  minAmount: Money
  /** سقف مبلغ — ۰ یعنی بدون سقف */
  maxAmount: Money
  /** وقتی مشتری ارزش خودرو را اعلام نکرده، این ارزش فرض می‌شود */
  defaultVehicleValue: Money
  /**
   * true یعنی این ردیف جای دو ردیف قدیمی «بیمه» و «بارنامه» را
   * می‌گیرد تا هزینه اسناد دو بار حساب نشود.
   */
  replacesInsuranceAndWaybill: boolean
  /** منبع عدد — برای ردیابی در پنل */
  source: string
}

/* ═══════════════════════════════════════════════════════════════════
   ۸) ضرایب
   ═══════════════════════════════════════════════════════════════════ */

/** یک ضریب نام‌دار قابل ویرایش */
export type CoefficientEntry = {
  id: string
  label: string
  value: Multiplier
  help: string
  enabled: boolean
}

export type CoefficientTables = {
  /** ضریب نوع خودرو */
  vehicle: CoefficientEntry[]
  /** ضریب وضعیت خودرو */
  condition: CoefficientEntry[]
  /** ضریب زمان‌بندی (فوری / رزرو) */
  timing: CoefficientEntry[]
}

/* ═══════════════════════════════════════════════════════════════════
   ۹) استراتژی قیمت‌گذاری (زنجیره جایگزین — فاز ۱۲)
   ═══════════════════════════════════════════════════════════════════ */

export type PricingSourceId = "city-tariff" | "distance-engine" | "regional-estimate"

export type FallbackStep = {
  source: PricingSourceId
  enabled: boolean
  label: string
}

/** ضریب تخمینی هر استان — وقتی نه تعرفه شهری هست و نه مسافت دقیق */
export type RegionalEstimate = {
  province: string
  /** قیمت پایه تخمینی حرکت از تهران به این استان */
  estimatedBasePrice: Money
  coefficient: Multiplier
  enabled: boolean
}

/* ═══════════════════════════════════════════════════════════════════
   ۹.۵) کارشناسی خودرو — سرویس «همراه با کارشناس»
   ═══════════════════════════════════════════���═══════════════════════
   این بخش کاملاً مستقل از حمل است. یک سفارش می‌تواند فقط حمل باشد،
   فقط کارشناسی، یا هر دو با هم (که در این حالت تخفیف بسته اعمال می‌شود).
   ═══════════════════════════════════════════════════════════════════ */

/** نوع کارشناسی درخواستی */
export type InspectionTypeId = "zero-km" | "used" | "imported" | "luxury"

/** فروشنده خودرو — نمایندگی/نمایشگاه یا فروشنده شخصی */
export type SellerTypeId = "dealer" | "private" | "auction"

/** یک نوع کارشناسی قابل فروش — همه اعداد از پنل مدیریت قابل ویرایش‌اند */
export type InspectionTypeRule = {
  /** شناسه ثابت — پس از ساخت تغییر ندهید */
  id: InspectionTypeId
  /** نام فارسی */
  label: string
  /** توضیح کوتاه برای مشتری */
  description: string
  /** مبلغ اضافه روی کارمزد پایه کارشناسی */
  surcharge: Money
  /** ضریب مخصوص این نوع کارشناسی */
  coefficient: Multiplier
  /** تعداد بندهای چک‌لیست این نوع — فقط نمایشی */
  checkpoints: number
  /** مدت تقریبی کارشناسی در محل (دقیقه) */
  durationMinutes: number
  enabled: boolean
}

/** پله ارزش خودرو برای کارشناسی — خودروی گران‌تر، کارشناسی سنگین‌تر */
export type InspectionValueBracket = {
  id: string
  /** کف ارزش خودرو */
  fromValue: Money
  /** سقف ارزش خودرو — null یعنی «به بالا» */
  toValue: Money | null
  /** مبلغ ثابت اضافه برای این پله */
  extraFee: Money
  /**
   * درصد از ارزش خودرو — الگوی رایج بازار برای خودروهای بسیار گران
   * (مثلاً ۰٫۱٪ ارزش برای خودروهای بالای ۴ میلیارد). ۰ یعنی غیرفعال.
   */
  percentOfValue: Percent
  label: string
  enabled: boolean
}

export type InspectionRules = {
  /** آیا سرویس کارشناسی اصلاً فعال است؟ */
  enabled: boolean
  /** کارمزد پایه حضور کارشناس در محل */
  baseFee: Money
  /** حداقل مبلغ کل کارشناسی */
  minFee: Money
  /** سقف مبلغ کل کارشناسی — ۰ یعنی بدون سقف */
  maxFee: Money

  /** انواع کارشناسی */
  types: InspectionTypeRule[]
  /** پله‌های ارزش خودرو */
  valueBrackets: InspectionValueBracket[]

  /** ضریب کلاس خودرو روی کارشناسی — با شناسه VehicleTypeId */
  vehicleClassCoefficients: CoefficientEntry[]

  /** هزینه گزارش کتبی مهر و امضا شده */
  writtenReportFee: Money
  /** هزینه گزارش تصویری (عکس و ویدئوی مستند) */
  photoReportFee: Money
  /** آیا گزارش تصویری به‌صورت پیش‌فرض رایگان است؟ */
  photoReportIncluded: boolean

  /** هزینه هماهنگی و تشریفات تحویل از نمایندگی یا نمایشگاه */
  dealerPickupFee: Money
  /** هزینه هماهنگی خرید از مزایده */
  auctionPickupFee: Money

  /** ضریب رزرو فوری کارشناس (کمتر از ۲۴ ساعت) */
  priorityCoefficient: Multiplier
  /** مبلغ ثابت رزرو فوری — علاوه بر ضریب */
  priorityFee: Money

  /** ضریب پنجشنبه و جمعه */
  weekendCoefficient: Multiplier
  /** ضریب تعطیل رسمی */
  holidayCoefficient: Multiplier
  /** ضریب کارشناسی در ساعات شبانه */
  nightCoefficient: Multiplier

  /** شعاع رایگان اعزام کارشناس (کیلومتر) */
  freeTravelKm: number
  /** نرخ هر کیلومتر اعزام کارشناس فراتر از شعاع رایگان */
  travelPerKm: Money
  /** سقف هزینه اعزام کارشناس — ۰ یعنی بدون سقف */
  travelMaxFee: Money

  /** درصد تخفیف وقتی حمل و کارشناسی با هم سفارش داده شوند */
  bundleDiscountPercent: Percent
  /** سقف مبلغ تخفیف بسته — ۰ یعنی بدون سقف */
  bundleDiscountMax: Money
  /** تخفیف بسته روی کدام بخش اعمال شود */
  bundleDiscountTarget: "inspection" | "total"
}

/* ═══════════════════════════════════════════════════════════════════
   ۱۰) پیکربندی کامل — تنها منبع حقیقت
   ═══════════════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════════════
   ۹ـ۵) قواعد اختصاصی «یدک‌کش»
   ──────────────────────────────────────────────────────────────────
   یدک‌کش (نیسان جرثقیل) یک سرویس عملیاتی کوتاه‌برد است، نه حمل جاده‌ای.
   پس ساختار قیمتش هم مثل کفی نیست: برگه تعرفه اتحادیه برای آن
   «ورودی + نرخ کیلومتری + درصد شرایط ویژه» تعیین کرده است.

   دو قانون حاکم بر این بخش:
     ۱) همه اضافه‌بهاها «جمع‌شدنی» و سقف‌دارند — هیچ ضریبی روی کل فاکتور نیست.
     ۲) هر لایه یک «قاعده اعمال‌پذیری» صریح دارد؛ لایه‌های عمومی خودکار فعال نمی‌شوند.
   ══════════════════════════════════════════════════════════════ */

/** شرایط خاصی که برگه تعرفه یا سیاست شرکت برای یدک‌کش مجاز می‌داند */
export type YadakModifierId = "night" | "traffic" | "weather" | "mountain" | "holiday"

/** یک اضافه‌بهای مبلغی و سقف‌دار (نوع خودرو یا وضعیت خودرو) */
export type YadakSurcharge = {
  /** شناسه — برای خودرو VehicleTypeId و برای وضعیت ConditionId */
  id: string
  /** برچسب فارسی قابل نمایش به مشتری */
  label: string
  /** مبلغ ثابت اضافه (تومان) — نه درصد، نه ضریب */
  amount: Money
  /** متن راهنمای مدیر: این عدد چه کاری می‌کند و روی چه چیزی اثر دارد */
  help: string
  /** منبع این عدد (برگه تعرفه یا سیاست شرکت) */
  source: string
  /** سطح اطمینان به این عدد */
  confidence: Confidence
  enabled: boolean
}

/** یک درصد شرایط خاص — جمع‌شدنی روی «پایه + مسیر» */
export type YadakModifier = {
  id: YadakModifierId
  label: string
  /** درصد افزایش روی تعرفه حمل (پایه + مسیر) — ۲۰ یعنی ۲۰٪ */
  percent: Percent
  /**
   * قاعده اعمال‌پذیری: اگر false باشد، حتی وقتی مشتری این شرط را
   * اعلام کند هم روی یدک‌کش اعمال نمی‌شود (و دلیلش شفاف توضیح داده می‌شود).
   */
  applies: boolean
  help: string
  source: string
  confidence: Confidence
}

/** پله مسافت مخصوص یدک‌کش — مستقل از پله‌های کفی */
export type YadakDistanceBand = {
  fromKm: number
  /** null یعنی «به بالا» */
  toKm: number | null
  perKm: Money
  label: string
  enabled: boolean
}

/** یک سرویس جانبی اختیاری — مستقل، مبلغ ثابت، بدون ضریب */
export type YadakAddOn = {
  /** شناسه پایدار — مبنای انتخاب مشتری */
  id: string
  /** نام فارسی دقیقاً همان‌طور که به مشتری نشان داده می‌شود */
  title: string
  /** چرا این مبلغ وجود دارد — مستقیم به مشتری نشان داده می‌شود */
  description: string
  /** مبلغ ثابت (تومان) */
  amount: Money
  /** آیا پیش‌فرض انتخاب شده باشد؟ (برای کارشناسی: false) */
  defaultSelected: boolean
  enabled: boolean
  source: string
  confidence: Confidence
}

export type YadakKeshRules = {
  /** اگر false شود، یدک‌کش به موتور ضریبی قدیمی برمی‌گردد (فقط برای موارد اضطراری) */
  enabled: boolean
  /** کدام سرویس با این مدل قیمت می‌گیرد */
  serviceId: string
  /**
   * فیلد قدیمی اتصال کفی به نرخ‌نامه؛ فقط برای سازگاری با KV نگه داشته شده.
   * در مدل فعلی همیشه خالی می‌شود؛ کفی با موتور عمومی قیمت می‌گیرد.
   */
  flatbedServiceIds?: string[]

  /* ── تعرفه پنج گروهی — قلب مدل یدک‌کش ── */

  /**
   * پنج گروه نرخ‌نامه، هر کدام با ورودی و کیلومتری مستقل خودشان.
   * این جدول جایگزین baseFee/perKm عمومی شده است.
   */
  groups: YadakTariffGroup[]

  /** فهرست خودروها و نگاشت آن‌ها به گروه تعرفه */
  vehicles: YadakVehicle[]

  /** شرایط ویژه صفحه ۲ سند — درصدهای مجاز */
  specialConditions: YadakSpecialCondition[]

  /** شناسنامه سند منبع — سال، نام فایل، وضعیت راستی‌آزمایی */
  document: YadakTariffDocument

  /**
   * قاعده گرد کردن مسافت. نرخ‌نامه درباره آن ساکت است، پس قابل تنظیم است.
   * exact = بدون گرد کردن ، ceil = رو به بالا ، floor = رو به پایین ، nearest = نزدیک‌ترین
   */
  /**
   * گرد کردن مبلغ نهایی یدک‌کش (تومان). صفر یعنی بدون گرد کردن.
   *
   * چرا جدا از گرد کردن عمومی سایت: مبلغ این سرویس مستقیماً از
   * نرخ‌نامه می‌آید و اجزایش زیر فاکتور نمایش داده می‌شود. گرد کردن
   * عمومی به مضرب ۵۰٬۰۰۰ باعث می‌شد جمع اجزای نمایش‌داده‌شده با
   * مبلغ نهایی نخواند — مشتری حق دارد بپرسد این عدد اضافه از کدام
   * ردیف سند آمده است. سند درباره گرد کردن ساکت است، پس پیش‌فرض
   * ما صفر است و مالک می‌تواند از پنل عوضش کند.
   */
  priceRoundTo: Money

  distanceRounding: {
    mode: "exact" | "ceil" | "floor" | "nearest"
    /** گام گرد کردن (کیلومتر) */
    stepKm: number
    /** حداقل مسافت قابل محاسبه — صفر یعنی بدون حداقل */
    minimumKm: number
    /** منبع/دلیل این انتخاب — در پنل نمایش داده می‌شود */
    source: string
  }

  /**
   * قاعده جمع‌شدن درصدهای شرایط ویژه:
   *   sum = جمع جبری همه درصدهای فعال (سپس سقف)
   *   max = فقط بزرگترین درصد فعال
   * نرخ‌نامه درباره جمع‌شدن ساکت است، پس این کلید قابل تنظیم و مستند است.
   */
  modifierStacking: "sum" | "max"

  /**
   * درصدهای شرایط ویژه روی کدام مبلغ می‌نشینند؟
   * طبق سند: فقط روی «ورودی + هزینه مسیر»، نه روی افزودنی‌ها.
   */
  modifierBase: "tariff-only"

  /* ── تعرفه پایه ── */
  /**
   * @deprecated از نسخه تعرفه پنج‌گروهی به بعد، ورودی از گروه تعرفه می‌آید.
   * فقط برای سازگاری با پیکربندی‌های قدیمی KV نگه داشته شده و در محاسبه استفاده نمی‌شود.
   */
  baseFee: Money
  /** چند کیلومتر اول در هزینه پایه گنجانده شده است؟ (طبق برگه تعرفه: ۰) */
  includedKm: number
  /** @deprecated نرخ کیلومتری از گروه تعرفه می‌آید؛ این فیلد فقط برای سازگاری مانده است. */
  perKm: Money
  /** پله‌های مسافتی اختیاری — لیست خالی یعنی نرخ یکنواخت */
  distanceBands: YadakDistanceBand[]

  /* ── کف و سقف ── */
  /** حداقل هزینه حمل — پیش از افزودنی‌ها اعمال می‌شود */
  minTransportCharge: Money
  /** سقف هزینه حمل — ۰ یعنی بدون سقف */
  maxTransportCharge: Money
  /** بیشترین مسافت توصیه‌شده برای یدک‌کش — بیشتر از آن فقط هشدار می‌دهد */
  maxRecommendedKm: number

  /**
   * @deprecated حذف‌شده از محاسبه. این جدول همان «اضافه‌بهای نوع خودرو» بود که روی
   * گروه‌بندی نرخ‌نامه می‌نشست و دوباره‌شماری می‌ساخت. فقط برای مهاجرت KV مانده است.
   */
  vehicleSurcharges: YadakSurcharge[]
  /** سقف مطلق اضافه‌بهای نوع خودرو — سوپاپ اطمینان قانون کاری شماره ۵ */
  maxVehicleSurcharge: Money

  /* ── اضافه‌بهای وضعیت خودرو ── */
  conditionSurcharges: YadakSurcharge[]
  maxConditionSurcharge: Money

  /* ── شرایط خاص ── */
  modifiers: YadakModifier[]
  /** سقف جمع درصدها — جلوگیری از انفجار قیمت */
  maxCombinedModifierPercent: Percent
  /** ساعت شروع شب مخصوص یدک‌کش (برگه تعرفه: ۱۲ شب) */
  nightFromHour: number
  /** ساعت پایان شب مخصوص یدک‌کش (برگه تعرفه: ۶ صبح) */
  nightToHour: number

  /* ── خدمات عملیاتی — فقط وقتی واقعاً رخ بدهند ── */
  parkingFee: Money
  parkingApplies: boolean
  freeWaitingMinutes: number
  waitingPerMinute: Money
  extraStopFee: Money

  /* ── قواعد اعمال‌پذیری لایه‌های عمومی — عمداً خاموش ── */
  /** جدول تعرفه شهرها (مخصوص حمل بین‌شهری کفی) */
  useCityTariff: boolean
  /** بیمه بار (مخصوص حمل جاده‌ای) */
  insuranceApplies: boolean
  /** بارنامه (مخصوص حمل جاده‌ای) */
  waybillApplies: boolean
  /** هزینه بارگی��ی روی کفی */
  loadingFeeApplies: boolean
  /** مالیات بر ارزش افزوده */
  vatApplies: boolean

  /* ── تخفیف ── */
  /** درصد تخفیف رزرو زمان‌بندی‌شده (غیرفوری) */
  scheduledDiscountPercent: Percent
  /** سقف مبلغ تخفیف رزرو — ۰ یعنی بدون سقف */
  maxScheduledDiscount: Money

  /* ── افزودنی‌های اختیاری (کارشناسی خودرو و …) ── */
  addOns: YadakAddOn[]

  /* ── بازه اعلامی ── */
  /** درصد پهنای بازه — فقط روی اجزای متغیر */
  rangeSpreadPercent: Percent
  /** سقف مطلق پهنای بازه نسبت به قیمت مورد انتظار */
  maxRangeSpreadPercent: Percent

  /* ── مستندات ── */
  /** منبع تعرفه — مطابق قانون کاری شماره ۲ */
  tariffSource: string
  /** تاریخ اعتبار تعرفه */
  tariffEffectiveDate: string
  /** سطح اطمینان کلی به این تعرفه */
  confidence: Confidence
  /** یادداشت مدیر */
  notes: string
}

import type { SpecialVehicleRules } from "./special-vehicles"
export type { SpecialVehicleRules } from "./special-vehicles"

import type {
  YadakSpecialCondition,
  YadakTariffDocument,
  YadakTariffGroup,
  YadakTariffGroupId,
} from "./yadak-tariff"
import type { YadakVehicle } from "./vehicle-catalog"
export type {
  YadakConditionId,
  YadakPricingMode,
  YadakSpecialCondition,
  YadakTariffDocument,
  YadakTariffGroup,
  YadakTariffGroupId,
  YadakTariffVariant,
} from "./yadak-tariff"
export type { YadakVehicle, VehicleMatch, VehicleMatchStatus } from "./vehicle-catalog"

export type PricingConfig = {
  /** نسخه ساختار داده — برای مهاجرت خودکار */
  schemaVersion: number
  /** نشانگر مهاجرت یک‌باره تعرفه کفی به مدل نسخه آپلودشده */
  flatbedPricingVersion?: number
  /** آخرین ذخیره (ISO) */
  updatedAt: string
  /** توضیح این نسخه */
  label: string

  general: GeneralSettings
  services: ServiceDefinition[]
  cities: CityTariff[]
  distanceBands: DistanceBand[]
  insurance: InsuranceRules
  waybill: WaybillRules
  documentFees: DocumentFeeRules
  coefficients: CoefficientTables
  fallbackChain: FallbackStep[]
  regionalEstimates: RegionalEstimate[]
  /** قواعد کارشناسی خودرو — سرویس «همراه با کارشناس» */
  inspection: InspectionRules
  /** قواعد اختصاصی یدک‌کش — مستقل از موتور ضریبی کفی */
  yadakKesh: YadakKeshRules
  /**
   * دسته‌های حمل ویژه با قیمت توافقی (ون، مینی‌بوس، کامیونت، آمبولانس،
   * بابکت، مینی‌بیل، لیفتراک). این دسته‌ها هیچ عددی در موتور قیمت ندارند.
   */
  specialVehicles: SpecialVehicleRules
}

/* ═══════════════════════════════════════════════════════════════════
   ۱۱) ورودی و خروجی محاسبه
   ═══════════════════════════════════════════════════════════════════ */

export type EstimateRequest = {
  /** شناسه سرویس انتخاب‌شده */
  serviceId: string
  /** مسافت حمل (کیلومتر) */
  distanceKm: number
  /** سفر بین‌شهری است؟ (اگر tripScope داده شود، از آن مشتق و بازنویسی می‌شود) */
  intercity: boolean
  /**
   * دامنه سفر از مختصات واقعی مبدأ و مقصد (pricing/trip-scope.ts).
   * «tehran-local» سقف برآورد داخل تهران را فعال می‌کند؛ فقط «intercity»
   * اجازه بارنامه و بیمه‌نامه می‌دهد. نبودِ آن یعنی از intercity استنتاج شود.
   */
  tripScope?: "tehran-local" | "local" | "intercity"

  /** نام شهر مبدأ — برای فعال شدن تعرفه شهری باید تهران باشد */
  originCity?: string | null
  /** نام شهر مقصد — کلید جست‌وجو در جدول تعرفه */
  destinationCity?: string | null

  vehicle?: VehicleTypeId | null
  /**
   * شناسه دقیق مدل خودرو از فهرست تعرفه (مثلاً "samand").
   * تنها ورودی‌ای است که گروه تعرفه یدک‌کش را تعیین می‌کند.
   */
  vehicleModelId?: string | null
  condition?: ConditionId | null
  timing?: TimingId

  /** ارزش خودرو (تومان) — مبنای پله بیمه */
  vehicleValue?: number | null

  night?: boolean
  holiday?: boolean
  heavyTraffic?: boolean
  /** برف یا باران — ردیف صریح برگه تعرفه یدک‌کش */
  badWeather?: boolean
  /** جاده کوهستانی — ردیف صریح برگه تعرفه یدک‌کش */
  mountainRoad?: boolean
  /**
   * بار یا اضافه‌وزن — ردیف «توافقی» نرخ‌نامه.
   * انتخابش برآورد را به حالت استعلام می‌برد و هیچ عددی تولید نمی‌شود.
   */
  cargoLoad?: boolean
  /**
   * آیا مسافت از مسیریاب واقعی آمده است؟
   * مسافت اندازه‌گیری‌شده قطعی است و هیچ بازه عدم‌قطعیتی نمی‌سازد.
   */
  distanceIsMeasured?: boolean
  parking?: boolean
  loading?: boolean
  cityEntry?: boolean
  waitingMinutes?: number
  extraStops?: number

  /** پنجشنبه یا جمعه — فقط روی کارشناسی اثر دارد */
  weekend?: boolean

  /* ── کارشناسی خودرو ─────────────────────────────────────── */

  /** آیا مشتری کارشناسی هم می‌خواهد؟ */
  needsInspection?: boolean
  /** نوع کارشناسی درخواستی */
  inspectionType?: InspectionTypeId | null
  /** فروشنده خودرو کیست؟ */
  sellerType?: SellerTypeId | null
  /** گزارش کتبی مهرشده لازم است؟ */
  writtenReport?: boolean
  /** گزارش تصویری لازم است؟ */
  photoReport?: boolean
  /** رزرو فوری کارشناس (کمتر از ۲۴ ساعت)؟ */
  priorityInspection?: boolean

  /* ── افزودنی‌های اختیاری یدک‌کش ───────────────────── */

  /**
   * شناسه افزودنی‌های انتخاب‌شده (مانند "expert-inspection").
   * undefined یعنی «انتخاب‌های پیش‌فرض» و لیست خالی یعنی «هیچ افزودنی».
   */
  selectedAddOns?: string[] | null

  /** تعدیل دستی اپراتور (تومان) — مثبت یا منفی */
  manualAdjustment?: number
  /** دلیل تعدیل دستی */
  manualAdjustmentReason?: string
}

/** نوع هر لایه قیمت — برای رنگ‌بندی و گروه‌بندی در رابط کاربری */
export type LayerKind =
  | "base"
  | "distance"
  | "addon"
  | "coefficient"
  | "tax"
  | "floor"
  | "cap"
  | "manual"
  | "inspection"
  | "discount"

/** یک لایه مستقل از فرمول قیمت (فاز ۳ و ۸) */
export type PriceLayer = {
  id: string
  /** برچسب فارسی لایه */
  label: string
  kind: LayerKind
  /**
   * تغییر مبلغ ناشی از این لایه (تومان).
   * برای لایه‌های مبلغی = خود مبلغ. برای لایه‌های ضریبی = مقدار اضافه/کم‌شده.
   * پس همیشه: جمع قبلی + amount = runningTotal
   */
  amount: Money
  /** ضریب اعمال‌شده. برای لایه‌های مبلغی ۱ است */
  factor: Multiplier
  /** جمع تجمعی پس از این لایه */
  runningTotal: Money
  /** توضیح فارسی: این عدد از کجا آمد */
  explain: string
  /** مقدار خام منبع (مثلاً «۲۵٬۰۰۰ تومان × ۱۲۰ کیلومتر») */
  sourceValue: string
  /** کدام فیلد پنل مدیریت این عدد را کنترل می‌کند */
  editableField: string
}

export type EstimateWarning = {
  level: "info" | "warning" | "error"
  message: string
}

export type EstimateResult = {
  /** سرویس محاسبه‌شده */
  serviceId: string
  serviceTitle: string

  /** لایه‌های مستقل قیمت به ترتیب اعمال */
  layers: PriceLayer[]
  /** فرمول خوانا: «پایه + مسافت + ... = برآورد» */
  formula: string
  /** فرمول با اعداد واقعی */
  formulaWithNumbers: string
  /** توضیح متنی کامل برای مدیر */
  explanation: string[]

  /** جمع مبالغ پیش از ضرایب */
  subtotal: Money
  /** حاصل‌ضرب همه ضرایب */
  totalCoefficient: Multiplier
  /** مبلغ پیش از گرد کردن */
  rawTotal: Money
  /** مبلغ نهایی (گرد شده) */
  total: Money
  /* ── بازه اعلامی — مدل سه‌گانه ─────────────────────── */

  /** قیمت مورد انتظار — عدد مرکزی و مبنای فاکتور (همان total) */
  expectedPrice: Money
  /** سناریوی معقول خوش‌بینانه */
  minEstimatedPrice: Money
  /** سناریوی معقول بدبینانه */
  maxEstimatedPrice: Money

  /** مستعار قدیمی minEstimatedPrice — برای سازگاری با مصرف‌کننده‌های قدیم */
  priceLow: Money
  /** مستعار قدیمی maxEstimatedPrice — برای سازگاری با مصرف‌کننده‌های قدیم */
  priceHigh: Money

  /** چرا بازه این‌قدر پهن شد؟ مبنای قابل حسابرسی پهنای بازه */
  rangeBasis: {
    /** جمع اجزای قطعی که هیچ عدم‌قطعیتی ایجاد نمی‌کنند */
    fixedAmount: Money
    /** جمع اجزای متغیر که بازه فقط از آن‌ها ساخته می‌شود */
    variableAmount: Money
    /** درصد اعمال‌شده روی بخش متغیر */
    spreadPercent: Percent
    /** مبلغ ± نهایی */
    delta: Money
    /** پهنای واقعی بازه نسبت به قیمت مورد انتظار (درصد) */
    effectivePercent: Percent
    /** توضیح فارسی برای مشتری و مدیر */
    explain: string
    /** اگر بازه به سقف خورده باشد */
    capped: boolean
  }

  /** از کدام منبع قیمت‌گذاری شد */
  pricingSource: PricingSourceId
  pricingSourceLabel: string
  /** اگر تعرفه شهری استفاده شد، ردیف مربوطه */
  matchedCity?: CityTariff
  /** مبلغی که موتور کیلومتری می‌داد — برای مقایسه */
  distanceEngineTotal?: Money

  /** زمان تقریبی سفر (دقیقه) */
  travelMinutes: number
  /** زمان تقریبی رسیدن به محل (دقیقه) */
  etaMinutes: number

  warnings: EstimateWarning[]
  minChargeApplied: boolean
  maxPriceApplied: boolean

  /* ── تفکیک حمل و کارشناسی — برای نمایش شفاف به مشتری ── */

  /** جمع بخش حمل (پیش از مالیات و گرد کردن) */
  transportTotal: Money
  /** جمع بخش کارشناسی (پیش از مالیات و گرد کردن) */
  inspectionTotal: Money
  /** مبلغ تخفیف بسته (عدد مثبت) */
  bundleDiscount: Money
  /** خلاصه فارسی کارشناسی — اگر کارشناسی نداشت، خالی است */
  inspectionSummary: string[]

  /* ── افزودنی‌های اختیاری ──────────────────────────── */

  /** جمع افزودنی‌های اختیاری انتخاب‌شده (کارشناسی خودرو و …) */
  addOnTotal: Money
  /** ریز افزودنی‌های اعمال‌شده — هر کدام دقیقاً یک بار */
  appliedAddOns: Array<{ id: string; title: string; amount: Money }>
  /** آیا این محاسبه با موتور اختصاصی یدک‌کش انجام شد؟ */
  usedYadakEngine: boolean

  /** دامنه سفری که موتور با آن حساب کرد */
  tripScope?: "tehran-local" | "local" | "intercity"

  /** وضعیت سقف برآورد داخل تهران (pricing/local-rules.ts) */
  tehranCap?: {
    /** سرویس و مسیر مشمول سقف هستند */
    eligible: boolean
    /** سقف واقعاً عدد را پایین آورد */
    applied: boolean
    /** مقدار سقف (تومان) */
    cap: Money
    /** هزینه حمل پیش از سقف — فقط برای شفافیت و آزمون */
    uncappedTransport: Money
    /** سقف بازه پیش از اعمال سقف */
    uncappedMax: Money
  }

  /* ── مسیر قیمت توافقی / استعلام ── */

  /**
   * اگر این فیلد مقدار داشته باشد، هیچ عددی قابل اعلام نیست.
   * مصرف‌کننده موظف است مبلغ‌ها را نشان ندهد و مسیر تماس با کارشناس را نشان دهد.
   */
  quote?: {
    required: true
    reason: "group-5" | "unknown-model" | "model-not-selected" | "cargo" | "needs-review"
    /** عنوان کوتاه برای مشتری */
    title: string
    /** متن کامل توضیح برای مشتری */
    message: string
    /** منبع این تصمیم در نرخ‌نامه */
    source: string
  }

  /** گروه تعرفه‌ای که خودکار تشخیص داده شد */
  tariffGroup?: {
    id: YadakTariffGroupId
    label: string
    entryFee: Money
    perKm: Money
    /** اگر ردیف فرعی گروه اعمال شده باشد */
    variantLabel?: string | null
    source: string
  } | null

  /** خودرویی که مشتری انتخاب کرد — برای نمایش در فاکتور */
  vehicleModel?: { id: string; brand: string; model: string } | null

  /** مسافتی که واقعاً در فرمول ضرب شد (پس از قاعده گرد کردن) */
  billedDistanceKm?: number
}
