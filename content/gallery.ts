/**
 * رجیستری تصاویر واقعی خودروبر سیروان
 * ------------------------------------------------------------------
 * تمام رکوردهای این فایل به عکس‌های دست‌اول از عملیات واقعی خودروبر سیروان
 * اشاره می‌کنند. در این پروژه هیچ عکس استوک یا آرشیوی استفاده نمی‌شود.
 *
 * افزودن عکس جدید (راهنمای مالک/توسعه‌دهنده):
 *   ۱) فایل اصلی را با یک نام لاتین معنادار در assets/images/ قرار دهید،
 *      مثلاً sirvan-khodrobar-haml-khodro-sefr-karaj.jpg
 *   ۲) دستور `npm run images` را اجرا کنید. اسکریپت scripts/optimize-images.mjs
 *      نسخه‌های AVIF/WebP/JPEG را در عرض‌های ۴۰۰/۶۴۰/۹۶۰/۱۲۸۰ داخل public/images می‌سازد.
 *   ۳) یک رکورد تازه به آرایه‌ی photos اضافه کنید و widths را برابر عرض‌هایی
 *      بگذارید که واقعاً تولید شده‌اند (هرگز بزرگ‌تر از عرض اصلی عکس).
 *
 * قواعد نوشتن alt (متن جایگزین):
 *   - alt توصیف است: فقط چیزی را بنویسید که واقعاً در عکس دیده می‌شود.
 *   - اگر مدل خودرو یا موقعیت مکانی قابل تشخیص نیست، آن را ننویسید.
 *
 * قواعد نوشتن caption (زیرنویس):
 *   - زیرنویس توصیف نیست؛ باید بگوید «چرا این تصویر مهم است».
 *     ننویسید: «خودرو روی کفی قرار دارد و ساختمان‌ها در پس‌زمینه دیده می‌شوند.»
 *     بنویسید: «انتقال خودروی نو با کفی؛ خودرو بدون رانده‌شدن به مقصد می‌رسد.»
 *   - هر زیرنویس دست‌کم یکی از این‌ها را برساند: نوع سرویس، سناریوی کاربرد،
 *     ارزش آن برای مشتری، یا دلیل فنی مناسب‌بودن کفی.
 *   - هرگز آسمان، درخت، آسفالت، ساختمان پس‌زمینه، لوگو یا شماره‌تماس
 *     روی رمپ را توصیف نکنید؛ کاربر خودش می‌بیند.
 *   - ادعای اثبات‌نشده نسازید: مکان دقیق، هویت مشتری یا نمایندگی، تاریخ،
 *     مسیر، مسافت، قیمت و دلیل حمل را حدس نزنید.
 *   - از صفت تبلیغاتی («بهترین»، «امن‌ترین»، «صددرصد تضمینی») استفاده نکنید.
 *   - طول مناسب: یک تا دو جمله، تقریباً ۱۵ تا ۳۵ واژه.
 *   - alt و caption نباید یکی باشند؛ اولی توصیف، دومی معناست.
 *   - برای هر جایگاه می‌توانید زیرنویس اختصاصی در captions تعریف کنید؛
 *     اجرای `node scripts/check-captions.mjs` این قواعد را بررسی می‌کند.
 */

export type PhotoFormat = "avif" | "webp" | "jpg"

/** جایگاه‌های مجاز استفاده از هر عکس */
export type PhotoUsage =
  | "hero"
  | "og"
  | "gallery"
  | "service"
  | "segment"
  | "expert"
  | "blog"
  | "trust"

/** دسته‌بندی محتوایی عکس — مبنای فیلترهای گالری */
export type PhotoCategory =
  | "lux"
  | "barghi"
  | "sefr"
  | "classic"
  | "vanet"

export type SirvanPhoto = {
  /** شناسه پایدار — در کد به همین ارجاع بدهید، نه به نام فایل */
  id: string
  /** نام فایل بدون پسوند و بدون عرض (خروجی‌ها: {file}-{width}.{format}) */
  file: string
  /** ابعاد اصلی عکس؛ برای جلوگیری از پرش چیدمان (CLS) */
  width: number
  height: number
  /** عرض‌هایی که واقعاً در public/images تولید شده‌اند */
  widths: number[]
  /** نسبت تصویر برای CSS aspect-ratio */
  aspectRatio: string
  /** متن جایگزین — توصیف طبیعی چیزی که در عکس دیده می‌شود */
  alt: string
  /** عنوان کوتاه؛ روی attribute title و در لایت‌باکس استفاده می‌شود */
  title: string
  /**
   * زیرنویس پیش‌فرض — «چرا این عکس مهم است»، نه «در عکس چه دیده می‌شود».
   * توصیف ظاهری بر عهده‌ی alt است.
   */
  caption: string
  /**
   * زیرنویس‌های وابسته به بافت. کلید = جایگاه نمایش:
   *   "hero" | "proof" | "pillar" | "gallery" | "about"
   *   "expert:<slug>" | "segment:<slug>" | "service:<slug>" | "blog:<slug>"
   * اگر کلید دقیق نبود، پیشوند پیش از ":" و سپس caption پیش‌فرض.
   */
  captions?: Record<string, string>
  /** جمله‌ی زمینه‌ساز برای متن اطراف عکس در گالری */
  context: string
  category: PhotoCategory
  /** نوع خودرو، همان‌طور که در عکس دیده می‌شود */
  vehicleType: string
  /** آیا برند/شماره تماس سیروان در خود قاب دیده می‌شود؟ */
  brandingVisible: boolean
  /** slugهای content/services.ts */
  services: string[]
  /** slugهای content/segments.ts */
  segments: string[]
  /** slugهای لندینگ‌های همراه با کارشناس */
  expertLandings: string[]
  /** slugهای مقالاتی که این عکس تصویر شاخص آن‌هاست */
  posts: string[]
  usage: PhotoUsage[]
  /** ۱ = مهم‌ترین؛ ترتیب نمایش در گالری و نوار اثبات */
  priority: number
  /** کلیدواژه‌های واقعاً مرتبط — فقط برای مستندسازی و انتخاب جایگاه */
  seoKeywords: string[]
  /** مقدار object-position هنگام برش */
  focalPoint: string
  /** لینک‌های داخلی مرتبط که کنار عکس نمایش داده می‌شوند */
  relatedPages: Array<{ href: string; label: string }>
  /** منبع عکس */
  credit: string
}

export const IMAGE_BASE = "/images"

/** تصویر پیش‌فرض اشتراک‌گذاری اجتماعی — از عکس واقعی لندکروزر برش خورده است */
export const OG_IMAGE_PATH = `${IMAGE_BASE}/og-default.jpg`
export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630

const CREDIT = "عکس دست‌اول از عملیات خودروبر سیروان"

const photos: SirvanPhoto[] = [
  {
    id: "land-cruiser-lux",
    file: "sirvan-khodrobar-haml-khodro-lux-land-cruiser",
    width: 1080,
    height: 808,
    widths: [400, 640, 960, 1080],
    aspectRatio: "1080 / 808",
    alt: "تویوتا لندکروزر سفید بارگیری‌شده روی کفی خودروبر سیروان",
    title: "حمل خودروی لوکس با کفی خودروبر سیروان",
    caption:
      "حمل شاسی‌بلندهای بزرگ و ارزشمند با کفی؛ خودرو کامل از زمین جدا می‌شود تا گیربکس و سیستم چهارچرخ‌محرک در طول مسیر درگیر نشود.",
    captions: {
      hero:
        "یکی از حمل‌های انجام‌شده با ناوگان کفی سیروان؛ خودرو بدون روشن‌شدن و بدون افزوده‌شدن کیلومتر به مقصد می‌رسد.",
      proof:
        "شاسی‌بلند سنگین؛ حمل کامل بدون درگیر شدن گیربکس و سیستم چهارچرخ‌محرک.",
      pillar:
        "خودروهای شاسی‌بلند به رمپ و سطح بارگیری بلندتری نیاز دارند؛ همین باعث می‌شود این دسته تقریباً همیشه با کفی جابه‌جا شود.",
      gallery:
        "حمل شاسی‌بلند لوکس با کفی؛ نمونه‌ای از سفارش‌هایی که به رمپ بلندتر و فضای بارگیری بیشتر نیاز دارند.",
      expert:
        "حمل خودروی ارزشمند در سرویس همراه با کارشناس؛ کارشناسی پیش از بارگیری انجام می‌شود و گزارش آن جداگانه و مکتوب تحویل داده می‌شود.",
      "segment:haml-khodro-lux":
        "برای خودروهای لوکس، کفی انتخابی مناسب است: مسیر بدون تردد خودرو طی می‌شود و ریسک سنگ‌پرانی و خط‌وخش جاده کاهش پیدا می‌کند.",
      "blog:haml-khodro-lux-ba-kafi":
        "در حمل خودروی لوکس هدف فقط رساندن خودرو نیست؛ رساندن آن بدون کیلومتر اضافه و بدون آسیب سطحی است.",
    },
    context:
      "خودروهای شاسی‌بلند سنگین با تعلیق و سیستم چهارچرخ‌محرک، تنها روشی که بدون درگیر کردن گیربکس و دیفرانسیل جابه‌جا می‌شوند، حمل کامل روی کفی است.",
    category: "lux",
    vehicleType: "شاسی‌بلند لوکس",
    brandingVisible: true,
    services: ["khodrobar"],
    segments: ["haml-khodro-lux"],
    expertLandings: ["luxury-vehicle-transport"],
    posts: ["haml-khodro-lux-ba-kafi"],
    usage: ["hero", "og", "gallery", "service", "segment", "trust", "blog"],
    priority: 1,
    seoKeywords: ["حمل خودروی لوکس", "کفی خودروبر", "خودروبر سیروان"],
    focalPoint: "50% 55%",
    relatedPages: [
      { href: "/khodrobar/haml-khodro-lux/", label: "حمل خودروی لوکس با کفی" },
      { href: "/blog/haml-khodro-lux-ba-kafi/", label: "راهنمای حمل خودروی لوکس" },
    ],
    credit: CREDIT,
  },
  {
    id: "tahvil-sefr-namayandegi",
    file: "sirvan-khodrobar-tahvil-khodro-sefr-namayandegi",
    width: 1080,
    height: 808,
    widths: [400, 640, 960, 1080],
    aspectRatio: "1080 / 808",
    alt: "خودروی سواری سفید روی کفی خودروبر سیروان در محوطه‌ی یک نمایندگی خودرو",
    title: "بارگیری خودروی نو از نمایندگی روی کفی",
    caption:
      "انتقال خودروی نو با کفی؛ خودرو بدون رانده‌شدن در مسیر و بدون افزوده‌شدن کیلومتر به مقصد می‌رسد.",
    captions: {
      proof:
        "خودروی نو، منتقل‌شده از محل تحویل بدون رانندگی در مسیر.",
      pillar:
        "خودرویی که تازه تحویل گرفته می‌شود هنوز کیلومتری کار نکرده؛ حمل با کفی همین وضعیت را تا مقصد حفظ می‌کند.",
      gallery:
        "نمونه‌ای از حمل خودروی نو؛ سرویس همراه با کارشناس هم دقیقاً از همین نقطه آغاز می‌شود.",
      expert:
        "مرحله‌ی حمل در سرویس همراه با کارشناس؛ کارشناسی خودرو پیش از بارگیری انجام و گزارش آن به‌صورت جداگانه و مکتوب تحویل داده می‌شود.",
      "service:expert-flatbed":
        "در این سرویس کارشناسی و حمل در یک نوبت انجام می‌شود؛ این تصویر مرحله‌ی حمل است و گزارش کارشناسی جداگانه و مکتوب تحویل داده می‌شود.",
      "segment:tahvil-khodro-sefr-nemayandegi":
        "خودروی تازه‌تحویل‌گرفته‌شده هنوز حتی یک کیلومتر هم کار نکرده است؛ حمل با کفی از محل تحویل تا مقصد، این وضعیت را دست‌نخورده نگه می‌دارد.",
      "segment:haml-khodro-sefr":
        "حمل خودروی صفر با کفی، راهی برای رساندن خودرو بدون طی مسیر با آن و بدون ثبت کیلومتر در روز اول مالکیت.",
      "blog:tahvil-khodro-sefr-az-nemayandegi":
        "خودرو را می‌توان از همان محل تحویل مستقیم روی کفی بارگیری کرد؛ این کار مسیر رانندگی با خودروی تازه و ناشناخته را حذف می‌کند.",
      "blog:mazaya-haml-khodro-hamrah-karshenas":
        "وقتی بررسی خودرو و حمل آن در یک نوبت انجام شود، خریدار برای هر مرحله جداگانه وقت و هزینه صرف نمی‌کند.",
    },
    context:
      "خودرویی که تازه از نمایندگی تحویل گرفته می‌شود هنوز حتی یک کیلومتر هم کار نکرده است. حمل با کفی از درِ نمایندگی تا درِ خانه، کیلومتر و ریسک جاده را از پرونده‌ی خودرو حذف می‌کند.",
    category: "sefr",
    vehicleType: "سواری نو",
    brandingVisible: false,
    services: ["khodrobar", "expert-flatbed"],
    segments: ["tahvil-khodro-sefr-nemayandegi", "haml-khodro-sefr"],
    expertLandings: ["dealer-delivery", "flatbed-with-expert", "dealer-to-home"],
    posts: ["tahvil-khodro-sefr-az-nemayandegi", "mazaya-haml-khodro-hamrah-karshenas"],
    usage: ["gallery", "service", "segment", "expert", "blog", "trust"],
    priority: 2,
    seoKeywords: [
      "حمل خودرو از نمایندگی",
      "تحویل خودروی صفر",
      "حمل خودرو صفر",
    ],
    focalPoint: "50% 50%",
    relatedPages: [
      {
        href: "/khodrobar/tahvil-khodro-sefr-nemayandegi/",
        label: "تحویل خودروی صفر از نمایندگی",
      },
      { href: "/services/expert-flatbed/", label: "حمل همراه با کارشناس" },
    ],
    credit: CREDIT,
  },
  {
    id: "byd-varedati",
    file: "sirvan-khodrobar-haml-khodro-varedati-byd",
    width: 1080,
    height: 808,
    widths: [400, 640, 960, 1080],
    aspectRatio: "1080 / 808",
    alt: "شاسی‌بلند برقی BYD با روکش محافظ کارخانه روی کفی خودروبر سیروان",
    title: "حمل خودروی وارداتی برقی با کفی",
    caption:
      "حمل خودروی وارداتی برقی با کفی؛ خودرویی که هنوز به دست مالک نرسیده، بدون رانده‌شدن و بدون ثبت کیلومتر جابه‌جا می‌شود.",
    captions: {
      proof:
        "خودروی وارداتی برقی؛ انتقال پیش از شروع استفاده، بدون رانده‌شدن.",
      pillar:
        "خودروی وارداتی پیش از پلاک‌گذاری و تحویل نهایی هم قابل جابه‌جایی است؛ با کفی و بدون نیاز به رانندگی.",
      gallery:
        "ترکیب دو شرط سخت‌گیرانه در یک سفارش: خودروی برقی و خودرویی که هنوز تحویل مالک نشده است.",
      expert:
        "خودروی وارداتی معمولاً پیش از پلاک‌گذاری جابه‌جا می‌شود؛ کارشناسی پیش از بارگیری، وضعیت بدنه و تجهیزات را پیش از تحویل ثبت می‌کند.",
      "segment:haml-khodro-barghi":
        "بیشتر سازنده‌های خودروی برقی حمل روی کفی را توصیه می‌کنند، چون چرخش آزاد چرخ‌ها می‌تواند به سیستم بازیابی انرژی آسیب بزند.",
      "segment:haml-khodro-sefr":
        "بدنه و پوشش محافظ کارخانه تا لحظه‌ی تحویل به مالک دست‌نخورده می‌ماند؛ دلیل اصلی انتخاب کفی برای خودروی وارداتی صفر.",
      "segment:haml-khodro-lux":
        "خودروهای وارداتی گران‌قیمت معمولاً پیش از تحویل با کفی جابه‌جا می‌شوند تا مسیر بدون تردد و بدون ریسک جاده طی شود.",
      "blog:cheklist-tahvil-khodro":
        "بررسی خودرو پیش از بارگیری، مناسب‌ترین فرصت برای ثبت وضعیت بدنه است؛ پس از تحویل، اثبات ایرادهای اولیه دشوار می‌شود.",
    },
    context:
      "خودروهای وارداتی معمولاً پیش از نصب پلاک و تحویل نهایی جابه‌جا می‌شوند؛ در این وضعیت حمل با کفی تنها راهی است که بدنه، روکش محافظ و باتری خودرو دست‌نخورده باقی می‌ماند.",
    category: "barghi",
    vehicleType: "شاسی‌بلند برقی وارداتی",
    brandingVisible: false,
    services: ["khodrobar"],
    segments: ["haml-khodro-barghi", "haml-khodro-sefr", "haml-khodro-lux"],
    expertLandings: ["imported-vehicle-inspection", "zero-km-inspection"],
    posts: ["cheklist-tahvil-khodro"],
    usage: ["gallery", "segment", "expert", "blog", "service"],
    priority: 3,
    seoKeywords: ["حمل خودروی وارداتی", "حمل خودروی برقی", "حمل خودرو صفر"],
    focalPoint: "50% 50%",
    relatedPages: [
      { href: "/khodrobar/haml-khodro-sefr/", label: "حمل خودروی صفر با کفی" },
      {
        href: "/expert/imported-vehicle-inspection/",
        label: "کارشناسی خودروی وارداتی",
      },
    ],
    credit: CREDIT,
  },
  {
    id: "suv-barghi",
    file: "sirvan-khodrobar-haml-khodro-barghi-suv",
    width: 1080,
    height: 808,
    widths: [400, 640, 960, 1080],
    aspectRatio: "1080 / 808",
    alt: "شاسی‌بلند برقی خاکستری روی کفی خودروبر سیروان در یک خیابان شهری",
    title: "حمل خودروی برقی با کفی خودروبر",
    caption:
      "حمل خودروی برقی با کفی؛ خودرو بدون روشن‌شدن و بدون درگیر شدن سیستم محرکه جابه‌جا می‌شود.",
    captions: {
      proof:
        "خودروی برقی؛ حمل بدون چرخش چرخ‌ها و بدون درگیر شدن موتور الکتریکی.",
      pillar:
        "در خودروهای برقی هیچ چرخی نباید روی زمین بچرخد؛ کفی تنها روشی است که این شرط را کامل رعایت می‌کند.",
      gallery:
        "جابه‌جایی خودروی برقی در مسیر شهری، بدون روشن‌کردن خودرو و بدون مصرف شارژ باتری.",
      "segment:haml-khodro-barghi":
        "چرخ‌های خودروی برقی به موتور الکتریکی متصل‌اند؛ حمل روی کفی مانع چرخش آن‌ها و آسیب به سیستم بازیابی انرژی می‌شود.",
      "blog:haml-khodro-ba-kafi-dar-tehran":
        "در مسیرهای کوتاه شهری هم حمل با کفی معنا دارد، مخصوصاً وقتی خودرو نباید رانده شود یا امکان روشن‌شدن ندارد.",
    },
    context:
      "در خودروهای برقی، چرخ‌ها به موتور الکتریکی متصل‌اند و چرخش آزاد آن‌ها روی زمین می‌تواند به سیستم بازیابی انرژی آسیب بزند؛ به همین دلیل سازنده‌ها فقط حمل روی کفی را تأیید می‌کنند.",
    category: "barghi",
    vehicleType: "شاسی‌بلند برقی",
    brandingVisible: false,
    services: ["khodrobar"],
    segments: ["haml-khodro-barghi"],
    expertLandings: [],
    posts: ["haml-khodro-ba-kafi-dar-tehran"],
    usage: ["gallery", "segment", "blog", "service"],
    priority: 4,
    seoKeywords: ["حمل خودروی برقی", "حمل خودرو با کفی", "خودروبر تهران"],
    focalPoint: "50% 50%",
    relatedPages: [
      { href: "/khodrobar/haml-khodro-barghi/", label: "حمل خودروی برقی" },
      { href: "/khodrobar/", label: "کفی خودروبر" },
    ],
    credit: CREDIT,
  },
  {
    id: "classic-tehran",
    file: "sirvan-khodrobar-haml-khodro-classic-tehran",
    width: 960,
    height: 720,
    widths: [400, 640, 960],
    aspectRatio: "960 / 720",
    alt: "خودروی کلاسیک آبی‌رنگ روی کفی یک کامیونت خودروبر در خیابانی در تهران",
    title: "حمل خودروی کلاسیک با کفی خودروبر",
    caption:
      "حمل خودروی کلاسیک با کفی؛ برای خودرویی که قطعه‌ی یدکی و ترمز مدرن ندارد، کشیدن روی چرخ ریسکی است که ارزشش را ندارد.",
    captions: {
      about:
        "ناوگان کفی سیروان برای انواع خودرو به کار می‌رود؛ از سواری روزمره تا خودروهای کلاسیک و کم‌یابی که جایگزینی برایشان وجود ندارد.",
      gallery:
        "نمونه‌ای از حمل خودروی کلاسیک؛ این دسته معمولاً برای نمایشگاه، تعمیرگاه تخصصی یا انتقال بین مالکان جابه‌جا می‌شود.",
      "segment:haml-khodro-classic":
        "برای خودروی کلاسیک مسئله فقط رساندن خودرو نیست؛ نبود قطعه‌ی یدکی باعث می‌شود هر آسیب مسیر عملاً جبران‌ناپذیر باشد.",
      "blog:kafi-khodrobar-chist":
        "در حمل با کفی، کل خودرو روی سطح صاف بارگیری و مهار می‌شود؛ هیچ چرخی با زمین تماس ندارد و نیروی کشش به بدنه وارد نمی‌شود.",
    },
    context:
      "خودروی کلاسیک نه سیستم ترمز مدرن دارد و نه قطعات یدکی در دسترس. کشیدن آن روی چرخ ریسکی است که هیچ مالکی نمی‌پذیرد؛ کفی خودرو را کامل از زمین جدا می‌کند.",
    category: "classic",
    vehicleType: "خودروی کلاسیک",
    brandingVisible: true,
    services: ["khodrobar"],
    segments: ["haml-khodro-classic"],
    expertLandings: [],
    posts: ["kafi-khodrobar-chist"],
    usage: ["gallery", "segment", "blog", "service", "trust"],
    priority: 5,
    seoKeywords: ["حمل خودروی کلاسیک", "کفی خودروبر", "حمل خودرو تهران"],
    focalPoint: "50% 50%",
    relatedPages: [
      { href: "/khodrobar/haml-khodro-classic/", label: "حمل خودروی کلاسیک" },
      { href: "/blog/kafi-khodrobar-chist/", label: "کفی خودروبر چیست؟" },
    ],
    credit: CREDIT,
  },
  {
    id: "id4-barghi",
    file: "sirvan-khodrobar-haml-khodro-barghi-volkswagen-id4",
    width: 960,
    height: 719,
    widths: [400, 640, 960],
    aspectRatio: "960 / 719",
    alt: "فولکس‌واگن ID.4 سرمه‌ای روی کفی خودروبر سیروان در خیابانی درخت‌کاری‌شده",
    title: "حمل خودروی برقی فولکس‌واگن با کفی",
    caption:
      "انتقال خودروی برقی وارداتی با کفی؛ مسیر بدون روشن‌شدن خودرو، بدون مصرف شارژ و بدون افزوده‌شدن کیلومتر طی می‌شود.",
    captions: {
      gallery:
        "در این دسته خودرو معمولاً نباید در مسیر روشن یا رانده شود؛ کفی دقیقاً همین شرط را رعایت می‌کند.",
      expert:
        "دریافت خودرو از نمایشگاه یا محل فروشنده؛ بررسی کارشناس پیش از بارگیری انجام و سپس خودرو با کفی منتقل می‌شود.",
      "segment:haml-khodro-barghi":
        "خودروی برقی وارداتی معمولاً پیش از تحویل به مالک جابه‌جا می‌شود؛ حمل با کفی، شارژ و کیلومتر خودرو را دست‌نخورده نگه می‌دارد.",
      "segment:haml-khodro-namayeshgah":
        "انتقال خودرو از نمایشگاه تا محل مالک با کفی انجام می‌شود تا خریدار مسیر را با خودروی تازه‌خریداری‌شده رانندگی نکند.",
      "blog:haml-khodro-automatic":
        "در خودروهای اتوماتیک و برقی، چرخش چرخ‌ها بدون روشن بودن خودرو می‌تواند به سیستم انتقال قدرت آسیب بزند؛ کفی این ریسک را حذف می‌کند.",
    },
    context:
      "خودروهای برقی وارداتی معمولاً از نمایشگاه یا انبار ترخیص به مقصد مالک منتقل می‌شوند؛ حمل با کفی مسیر را بدون روشن‌شدن خودرو و بدون افزوده‌شدن کیلومتر طی می‌کند.",
    category: "barghi",
    vehicleType: "سواری برقی وارداتی",
    brandingVisible: false,
    services: ["khodrobar"],
    segments: ["haml-khodro-barghi", "haml-khodro-namayeshgah"],
    expertLandings: ["showroom-pickup", "imported-vehicle-inspection"],
    posts: ["haml-khodro-automatic"],
    usage: ["gallery", "segment", "expert", "blog"],
    priority: 6,
    seoKeywords: [
      "حمل خودروی برقی",
      "حمل خودرو از نمایشگاه",
      "حمل خودروی وارداتی",
    ],
    focalPoint: "50% 50%",
    relatedPages: [
      { href: "/khodrobar/haml-khodro-barghi/", label: "حمل خودروی برقی" },
      {
        href: "/khodrobar/haml-khodro-namayeshgah/",
        label: "حمل خودرو از نمایشگاه",
      },
    ],
    credit: CREDIT,
  },
  {
    id: "vanet-4x4",
    file: "sirvan-khodrobar-haml-vanet-4x4",
    width: 1080,
    height: 808,
    widths: [400, 640, 960, 1080],
    aspectRatio: "1080 / 808",
    alt: "وانت دوکابین چهارچرخ‌محرک سفید روی کفی خودروبر سیروان در مسیری جاده‌ای",
    title: "حمل وانت چهارچرخ‌محرک با کفی",
    caption:
      "حمل خودرو در مسیرهای بین‌شهری با کفی؛ خودرو در طول مسیر کار نمی‌کند، پس نه کیلومتر اضافه می‌شود و نه استهلاک جاده.",
    captions: {
      gallery:
        "حمل بین‌شهری با کفی؛ خودرو به‌جای طی کردن مسیر، روی کفی منتقل می‌شود.",
      "service:haml-beynshahri":
        "در مسیرهای طولانی، تفاوت اصلی کفی با رانندگی این است که خودرو به‌جای طی کردن مسیر منتقل می‌شود؛ بدون راننده، سوخت و استهلاک.",
      "blog:rahnama-kharid-khodro-az-shahr-digar":
        "خرید خودرو از شهر دیگر لزوماً به سفر برگشت با خودرو نیاز ندارد؛ خودرو می‌تواند روی کفی به مقصد برسد.",
    },
    context:
      "در مسیرهای بین‌شهری، حمل روی کفی یعنی خودرو حتی یک کیلومتر هم کار نمی‌کند: نه سنگ‌پرانی، نه سایش لاستیک و نه استهلاک موتور.",
    category: "vanet",
    vehicleType: "وانت دوکابین چهارچرخ‌محرک",
    brandingVisible: true,
    services: ["haml-beynshahri", "khodrobar"],
    segments: [],
    expertLandings: [],
    posts: ["rahnama-kharid-khodro-az-shahr-digar"],
    usage: ["gallery", "service", "blog", "trust"],
    priority: 7,
    seoKeywords: ["حمل خودرو بین‌شهری", "کفی خودروبر", "خودروبر سیروان"],
    focalPoint: "50% 50%",
    relatedPages: [
      { href: "/services/haml-beynshahri/", label: "حمل خودرو بین‌شهری" },
      { href: "/routes/", label: "مسیرهای پرتردد حمل خودرو" },
    ],
    credit: CREDIT,
  },
]

/** همه‌ی عکس‌ها، مرتب‌شده بر اساس اولویت */
export const galleryPhotos: SirvanPhoto[] = [...photos].sort(
  (a, b) => a.priority - b.priority,
)

/** چهار عکس منتخب برای نوار «نمونه حمل‌های انجام‌شده» در صفحه اصلی */
export const proofPhotos: SirvanPhoto[] = galleryPhotos.slice(0, 4)

/** عکس هیرو — تنها عکسی که با اولویت بالا بارگذاری می‌شود */
export const heroPhoto: SirvanPhoto = galleryPhotos[0]

export const galleryFilters: Array<{
  id: string
  label: string
  categories: PhotoCategory[]
}> = [
  { id: "all", label: "همه نمونه‌ها", categories: [] },
  { id: "lux", label: "لوکس و شاسی‌بلند", categories: ["lux"] },
  { id: "barghi", label: "برقی و وارداتی", categories: ["barghi"] },
  { id: "sefr", label: "خودروی نو و نمایندگی", categories: ["sefr"] },
  { id: "other", label: "کلاسیک و وانت", categories: ["classic", "vanet"] },
]

/** آدرس یک نسخه‌ی مشخص از عکس */
export function photoSrc(
  photo: SirvanPhoto,
  width: number,
  format: PhotoFormat = "jpg",
): string {
  return `${IMAGE_BASE}/${photo.file}-${width}.${format}`
}

/** srcSet کامل برای یک فرمت مشخص */
export function photoSrcSet(photo: SirvanPhoto, format: PhotoFormat): string {
  return photo.widths.map((w) => `${photoSrc(photo, w, format)} ${w}w`).join(", ")
}

/** بزرگ‌ترین نسخه‌ی موجود — به‌عنوان src پیش‌فرض تگ img */
export function photoFallbackSrc(photo: SirvanPhoto): string {
  return photoSrc(photo, photo.widths[photo.widths.length - 1], "jpg")
}

export function getPhoto(id: string): SirvanPhoto | undefined {
  return photos.find((p) => p.id === id)
}

export function photosForSegment(slug: string): SirvanPhoto[] {
  return galleryPhotos.filter((p) => p.segments.includes(slug))
}

export function photoForSegment(slug: string): SirvanPhoto | undefined {
  return photosForSegment(slug)[0]
}

export function photosForService(slug: string): SirvanPhoto[] {
  return galleryPhotos.filter((p) => p.services.includes(slug))
}

export function photoForService(slug: string): SirvanPhoto | undefined {
  return photosForService(slug)[0]
}

export function photoForExpertLanding(slug: string): SirvanPhoto | undefined {
  return galleryPhotos.find((p) => p.expertLandings.includes(slug))
}

/** تصویر شاخص یک مقاله — اگر تعریف نشده باشد undefined برمی‌گرداند */
export function photoForPost(slug: string): SirvanPhoto | undefined {
  return galleryPhotos.find((p) => p.posts.includes(slug))
}

/**
 * زیرنویس مناسب هر جایگاه.
 * نمونه‌ی context: "hero" ، "gallery" ، "segment:haml-khodro-lux" ، "blog:kafi-khodrobar-chist"
 */
export function captionFor(photo: SirvanPhoto, context?: string): string {
  const map = photo.captions
  if (context && map) {
    const exact = map[context]
    if (exact) return exact
    const sep = context.indexOf(":")
    if (sep > 0) {
      const generic = map[context.slice(0, sep)]
      if (generic) return generic
    }
  }
  return photo.caption
}

/** ImageObject معتبر برای structured data */
export function photoImageObject(photo: SirvanPhoto, baseUrl: string) {
  return {
    "@type": "ImageObject",
    contentUrl: `${baseUrl}${photoFallbackSrc(photo)}`,
    url: `${baseUrl}${photoFallbackSrc(photo)}`,
    width: photo.width,
    height: photo.height,
    name: photo.title,
    caption: photo.caption,
    description: photo.alt,
    creditText: photo.credit,
  }
}

export function photoImageObjects(baseUrl: string) {
  return galleryPhotos.map((p) => photoImageObject(p, baseUrl))
}

/** فهرست کامل فایل‌هایی که باید در public/images وجود داشته باشند — برای اسکریپت ممیزی */
export function photoAssetPaths(): string[] {
  const formats: PhotoFormat[] = ["avif", "webp", "jpg"]
  const out: string[] = []
  for (const p of photos) {
    for (const w of p.widths) {
      for (const f of formats) out.push(photoSrc(p, w, f))
    }
  }
  out.push(OG_IMAGE_PATH)
  return out
}
