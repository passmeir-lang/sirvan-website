/**
 * pricing/service-tree.ts — دسته‌بندی دو سطحی سرویس‌ها
 * ═══════════════════════════════════════════════════════════
 * مشتری در فرم برآورد اول یکی از دو دسته اصلی را می‌بیند:
 *
 *   حمل خودرو  →  کفی خودروبر ، یدک‌کش ، همراه با کارشناس ، بین‌شهری ، موتورسیکلت
 *   امداد خودرو →  حمل خودرو (زیرمجموعه: کفی ، یدک‌کش) ، باتری‌به‌دست ،
 *                  تعمیر اضطراری در محل ، رهاسازی و وینچ ، امداد سیار
 *
 * یک سرویس می‌تواند در هر دو دسته دیده شود (کفی و یدک‌کش دقیقاً همین‌طورند)
 * ولی موتور قیمت همان یک سرویس است؛ پس هیچ قیمتی دو نسخه نمی‌شود.
 *
 * جای نگاشت کجاست؟ روی خود سرویس (`categories` و `subgroupId`) تا مالک
 * بتواند از پنل جابه‌جا کند. برای پیکربندی‌های قدیمی ذخیره‌شده در KV که
 * این دو فیلد را ندارند، `DEFAULT_SERVICE_PLACEMENT` پشتیبان است.
 */

import type { ServiceCategoryId, ServiceDefinition } from "./types"

/* ═══════════════════════════════════════════════════════════
   ۱) دسته‌های اصلی
   ═══════════════════════════════════════════════════════════ */

export type ServiceCategory = {
  id: ServiceCategoryId
  title: string
  description: string
  /** کلید آیکون — نام آیکون در داده می‌ماند تا در JSX هاردکد نشود */
  icon: "transport" | "roadside"
  priority: number
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    id: "transport",
    title: "حمل خودرو",
    description: "جابه‌جایی خودرو از یک نقطه به نقطه دیگر — با کفی یا یدک‌کش",
    icon: "transport",
    priority: 1,
  },
  {
    id: "roadside",
    title: "امداد خودرو",
    description: "خودرو در محل مانده — حمل، باتری‌به‌دست، تعمیر در محل یا رهاسازی",
    icon: "roadside",
    priority: 2,
  },
]

/* ═══════════════════════════════════════════════════════════
   ۲) زیرمجموعه‌ها
   ═══════════════════════════════════════════════════════════
   زیرمجموعه فقط داخل دسته خودش تو رفته نمایش داده می‌شود. کفی و
   یدک‌کش زیرمجموعه «حمل» در دسته امداد هستند، ولی در دسته حمل خودرو
   مستقیم و بدون یک کلیک اضافه دیده می‌شوند.
   ═══════════════════════════════════════════════════════════ */

export type ServiceSubgroup = {
  id: string
  categoryId: ServiceCategoryId
  title: string
  description: string
  priority: number
}

export const SERVICE_SUBGROUPS: ServiceSubgroup[] = [
  {
    id: "haml",
    categoryId: "roadside",
    title: "حمل خودرو",
    description: "خودرو روشن نمی‌شود یا اجازه حرکت ندارد — کفی یا یدک‌کش",
    priority: 1,
  },
]

/* ═══════════════════════════════════════════════════════════
   ۳) نگاشت پیش‌فرض — پشتیبان پیکربندی‌های قدیمی
   ═══════════════════════════════════════════════════════════ */

export type ServicePlacement = {
  categories: ServiceCategoryId[]
  subgroupId: string | null
}

export const DEFAULT_SERVICE_PLACEMENT: Record<string, ServicePlacement> = {
  kafi: { categories: ["transport", "roadside"], subgroupId: "haml" },
  yadak: { categories: ["transport", "roadside"], subgroupId: "haml" },
  "expert-flatbed": { categories: ["transport"], subgroupId: null },
  intercity: { categories: ["transport"], subgroupId: null },
  motorcycle: { categories: ["transport"], subgroupId: null },
  emdad: { categories: ["roadside"], subgroupId: null },
  battery: { categories: ["roadside"], subgroupId: null },
  repair: { categories: ["roadside"], subgroupId: null },
  winch: { categories: ["roadside"], subgroupId: null },
}

export function findServiceCategory(
  id: string | null | undefined,
): ServiceCategory | null {
  if (!id) return null
  return SERVICE_CATEGORIES.find((c) => c.id === id) ?? null
}

export function findServiceSubgroup(
  id: string | null | undefined,
): ServiceSubgroup | null {
  if (!id) return null
  return SERVICE_SUBGROUPS.find((s) => s.id === id) ?? null
}

/** دسته‌های یک سرویس — مقدار روی سرویس، بعد نگاشت پیش‌فرض، بعد حدس محافظه‌کارانه */
export function serviceCategoriesOf(service: ServiceDefinition): ServiceCategoryId[] {
  const own = (service.categories ?? []).filter((id) =>
    SERVICE_CATEGORIES.some((c) => c.id === id),
  )
  if (own.length > 0) return own

  const placed = DEFAULT_SERVICE_PLACEMENT[service.id]
  if (placed) return placed.categories

  /*
   * سرویس تازه‌ای که مالک ساخته و هنوز دسته‌اش را نزده: سرویس اضطراری
   * زیر امداد می‌رود، بقیه زیر حمل. هیچ سرویسی از فرم غیب نمی‌شود.
   */
  return service.emergency ? ["roadside"] : ["transport"]
}

/** زیرمجموعه یک سرویس — یا از خود سرویس یا از نگاشت پیش‌فرض */
export function serviceSubgroupOf(service: ServiceDefinition): ServiceSubgroup | null {
  const id =
    service.subgroupId === undefined
      ? (DEFAULT_SERVICE_PLACEMENT[service.id]?.subgroupId ?? null)
      : service.subgroupId
  return findServiceSubgroup(id)
}

export function isInCategory(
  service: ServiceDefinition,
  categoryId: ServiceCategoryId,
): boolean {
  return serviceCategoriesOf(service).includes(categoryId)
}

/* ═══════════════════════════════════════════════════════════
   ۴) ساختن درخت نمایش
   ═══════════════════════════════════════════════════════════ */

export type ServiceTreeNode =
  | { kind: "service"; service: ServiceDefinition }
  | { kind: "subgroup"; subgroup: ServiceSubgroup; services: ServiceDefinition[] }

function byPriority(a: ServiceDefinition, b: ServiceDefinition): number {
  if (a.priority !== b.priority) return a.priority - b.priority
  return a.title.localeCompare(b.title, "fa")
}

/** سرویس‌های یک دسته — فقط سرویس‌های قابل نمایش */
export function servicesInCategory(
  services: ServiceDefinition[],
  categoryId: ServiceCategoryId,
): ServiceDefinition[] {
  return services.filter((s) => s.visible && isInCategory(s, categoryId)).sort(byPriority)
}

/** سرویس‌های یک زیرمجموعه */
export function servicesInSubgroup(
  services: ServiceDefinition[],
  subgroupId: string,
): ServiceDefinition[] {
  const subgroup = findServiceSubgroup(subgroupId)
  if (!subgroup) return []
  return servicesInCategory(services, subgroup.categoryId).filter(
    (s) => serviceSubgroupOf(s)?.id === subgroupId,
  )
}

/**
 * درخت یک دسته: هر سرویس یا مستقیم است یا داخل زیرمجموعه‌اش.
 * زیرمجموعه در جای اولین عضوش ظاهر می‌شود تا ترتیب اولویت حفظ شود.
 */
export function buildServiceTree(
  services: ServiceDefinition[],
  categoryId: ServiceCategoryId,
): ServiceTreeNode[] {
  const nodes: ServiceTreeNode[] = []
  const seenSubgroups = new Set<string>()

  for (const service of servicesInCategory(services, categoryId)) {
    const subgroup = serviceSubgroupOf(service)
    if (!subgroup || subgroup.categoryId !== categoryId) {
      nodes.push({ kind: "service", service })
      continue
    }
    if (seenSubgroups.has(subgroup.id)) continue
    seenSubgroups.add(subgroup.id)
    nodes.push({
      kind: "subgroup",
      subgroup,
      services: servicesInSubgroup(services, subgroup.id),
    })
  }

  return nodes
}

/** دسته‌هایی که دست‌کم یک سرویس قابل نمایش دارند */
export function categoriesWithServices(services: ServiceDefinition[]): ServiceCategory[] {
  return [...SERVICE_CATEGORIES]
    .sort((a, b) => a.priority - b.priority)
    .filter((c) => servicesInCategory(services, c.id).length > 0)
}
