/**
 * منوی سراسری سایت — یک منبع برای هدر دسکتاپ و منوی موبایل.
 * priority = "primary" یعنی از عرض lg (۱۰۲۴px) در هدر دیده می‌شود؛
 * بقیه از xl (۱۲۸۰px) به بعد. همه موارد همیشه در منوی کشویی هستند.
 */
export type NavItem = {
  href: string
  label: string
  priority: "primary" | "secondary"
}

export const HEADER_NAV: NavItem[] = [
  { href: "/khodrobar/", label: "کفی خودروبر", priority: "primary" },
  { href: "/services/expert-flatbed/", label: "همراه با کارشناس", priority: "secondary" },
  { href: "/estimate/", label: "برآورد قیمت", priority: "primary" },
  { href: "/services/", label: "خدمات", priority: "primary" },
  { href: "/routes/", label: "حمل بین‌شهری", priority: "primary" },
  { href: "/coverage/", label: "مناطق پوشش", priority: "secondary" },
  { href: "/blog/", label: "مجله", priority: "primary" },
  { href: "/contact/", label: "تماس", priority: "secondary" },
]

export type NavGroup = { title: string; items: Array<{ href: string; label: string }> }

export const DRAWER_NAV: NavGroup[] = [
  {
    title: "خدمات",
    items: [
      { href: "/khodrobar/", label: "کفی خودروبر" },
      { href: "/services/expert-flatbed/", label: "حمل همراه با کارشناس" },
      { href: "/services/", label: "همه خدمات و امداد خودرو" },
      { href: "/routes/", label: "حمل بین‌شهری" },
      { href: "/coverage/", label: "مناطق تحت پوشش" },
    ],
  },
  {
    title: "قیمت",
    items: [
      { href: "/estimate/", label: "برآورد آنلاین قیمت" },
      { href: "/pricing/", label: "تعرفه‌ها" },
      { href: "/compare/", label: "مقایسه سرویس‌ها" },
    ],
  },
  {
    title: "اطلاعات",
    items: [
      { href: "/blog/", label: "مجله خودروبر" },
      { href: "/faq/", label: "پرسش‌های پرتکرار" },
      { href: "/gallery/", label: "گالری" },
      { href: "/about/", label: "درباره ما" },
      { href: "/contact/", label: "تماس با ما" },
    ],
  },
]

/** آیا این لینک صفحه فعلی (یا والد آن) است؟ */
export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false
  const norm = (p: string) => (p.endsWith("/") ? p : `${p}/`)
  const cur = norm(pathname)
  const target = norm(href)
  if (target === "/") return cur === "/"
  // «/services/» نباید هنگام بودن در «/services/expert-flatbed/» هم فعال شود اگر لینک دقیق‌تری هست
  return cur === target || cur.startsWith(target)
}

/** دقیق‌ترین لینک فعال از یک فهرست (برای جلوگیری از دو لینک فعال هم‌زمان) */
export function activeHref(pathname: string | null, hrefs: string[]): string | null {
  let best: string | null = null
  for (const h of hrefs) {
    if (isActivePath(pathname, h) && (!best || h.length > best.length)) best = h
  }
  return best
}

/** رویداد سراسری باز/بسته شدن منوی موبایل — نوار تماس شناور به آن گوش می‌دهد */
export const NAV_TOGGLE_EVENT = "sirvan:nav-toggle"
