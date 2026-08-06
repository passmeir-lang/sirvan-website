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

  /** پهنای بازه قیمت اعلامی به مشتری (± درصد). ۰ یعنی یک عدد قطعی */
  rangeSpreadPercent: Percent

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
  | "motorcycle"

export type ConditionId =
  | "running"
  | "not-running"
  | "accident"
  | "low-clearance"
  | "locked-wheels"
  | "no-wheels"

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

  /** یادداشت داخلی مدیر */
  notes?: string
}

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
   ۱۰) پیکربندی کامل — تنها منبع حقیقت
   ═══════════════════════════════════════════════════════════════════ */

export type PricingConfig = {
  /** نسخه ساختار داده — برای مهاجرت خودکار */
  schemaVersion: number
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
  coefficients: CoefficientTables
  fallbackChain: FallbackStep[]
  regionalEstimates: RegionalEstimate[]
}

/* ═══════════════════════════════════════════════════════════════════
   ۱۱) ورودی و خروجی محاسبه
   ═══════════════════════════════════════════════════════════════════ */

export type EstimateRequest = {
  /** شناسه سرویس انتخاب‌شده */
  serviceId: string
  /** مسافت حمل (کیلومتر) */
  distanceKm: number
  /** سفر بین‌شهری است؟ */
  intercity: boolean

  /** نام شهر مبدأ — برای فعال شدن تعرفه شهری باید تهران باشد */
  originCity?: string | null
  /** نام شهر مقصد — کلید جست‌وجو در جدول تعرفه */
  destinationCity?: string | null

  vehicle?: VehicleTypeId | null
  condition?: ConditionId | null
  timing?: TimingId

  /** ارزش خودرو (تومان) — مبنای پله بیمه */
  vehicleValue?: number | null

  night?: boolean
  holiday?: boolean
  heavyTraffic?: boolean
  parking?: boolean
  loading?: boolean
  cityEntry?: boolean
  waitingMinutes?: number
  extraStops?: number

  /** تعدیل دستی اپراتور (تومان) — مثبت یا منفی */
  manualAdjustment?: number
  /** دلیل تعدیل دستی */
  manualAdjustmentReason?: string
}

/** نوع هر لایه قیمت — برای رنگ‌بندی و گروه‌بندی در رابط کاربری */
export type LayerKind = "base" | "distance" | "addon" | "coefficient" | "tax" | "floor" | "cap" | "manual"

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
  /** کف بازه اعلامی */
  priceLow: Money
  /** سقف بازه اعلامی */
  priceHigh: Money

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
}

/* ═══════════════════════════════════════════════════════════════════
   ۱۲) تاریخچه نسخه و گزارش تغییرات (فاز ۱۴)
   ═══════════════════════════════════════════════════════════════════ */

export type ChangeLogEntry = {
  id: string
  at: string
  /** بخشی که تغییر کرد */
  section: string
  /** توضیح فارسی تغییر */
  summary: string
  /** مقدار قبلی → مقدار جدید */
  before?: string
  after?: string
}

export type ConfigVersion = {
  id: string
  at: string
  label: string
  config: PricingConfig
}
