/**
 * pricing/services.ts — مدیریت فهرست سرویس‌ها
 * ════════════════════════════════════════════
 * تنها مسئولیت: پیدا کردن، مرتب کردن و ساختن سرویس.
 * هیچ محاسبه قیمتی اینجا انجام نمی‌شود.
 */

import { normalizeMotorcycleParity } from "./motorcycle-parity"
import { normalizeRoadsideServices } from "./roadside-tariff"
import type { ServiceDefinition, VehicleTypeId } from "./types"

/**
 * فهرست سرویس‌ها پس از اعمال قفل‌های نرخ‌نامه — موتور قیمت فقط این نسخه را می‌بیند.
 *
 *   ۱) تعمیر در محل (عیب‌یابی، باتری، تعمیر) = ایاب و ذهاب ۵۰۰٬۰۰۰ تومان نرخ‌نامه
 *   ۲) حمل موتورسیکلت = آینه‌ی کامل نرخ کفی خودروبر
 *
 * این تابع خالص است و چیزی را ذخیره نمی‌کند؛ فقط تضمین می‌کند حتی اگر
 * پیکربندی دست‌کاری‌شده‌ای به موتور برسد، قیمت اعلامی از نرخ‌نامه بیرون نزند.
 */
export function guardedServices(services: ServiceDefinition[]): ServiceDefinition[] {
  return normalizeMotorcycleParity(normalizeRoadsideServices(services))
}

/** آیا این سرویس کارشناسی خودرو ارائه می‌دهد؟ (مقدار تعریف‌نشده = خیر) */
export function supportsInspection(service: ServiceDefinition | null | undefined): boolean {
  return service?.inspectionApplies === true
}

/** سرویس‌هایی که کارشناسی خودرو دارند — برای فرم برآورد و صفحات سایت */
export function inspectionServices(services: ServiceDefinition[]): ServiceDefinition[] {
  return services.filter((s) => s.visible && supportsInspection(s)).sort(byPriority)
}

/** پیدا کردن یک سرویس با شناسه */
export function findService(services: ServiceDefinition[], id: string | null | undefined): ServiceDefinition | undefined {
  if (!id) return undefined
  return services.find((s) => s.id === id)
}

/** سرویس‌های قابل نمایش در سایت، مرتب بر اساس اولویت */
export function visibleServices(services: ServiceDefinition[]): ServiceDefinition[] {
  return services.filter((s) => s.visible).sort(byPriority)
}

/** همه سرویس‌ها مرتب بر اساس اولویت (برای پنل مدیریت) */
export function sortedServices(services: ServiceDefinition[]): ServiceDefinition[] {
  return [...services].sort(byPriority)
}

function byPriority(a: ServiceDefinition, b: ServiceDefinition): number {
  if (a.priority !== b.priority) return a.priority - b.priority
  return a.title.localeCompare(b.title, "fa")
}

/** آیا این سرویس این نوع خودرو را می‌پذیرد؟ */
export function supportsVehicle(service: ServiceDefinition, vehicle: VehicleTypeId | null | undefined): boolean {
  if (!vehicle) return true
  if (!service.supportedVehicles || service.supportedVehicles.length === 0) return true
  return service.supportedVehicles.includes(vehicle)
}

/** سرویس‌های مناسب برای یک سفر مشخص */
export function eligibleServices(
  services: ServiceDefinition[],
  opts: { vehicle?: VehicleTypeId | null; intercity?: boolean; visibleOnly?: boolean } = {},
): ServiceDefinition[] {
  const { vehicle = null, intercity = false, visibleOnly = true } = opts
  return sortedServices(services).filter((s) => {
    if (visibleOnly && !s.visible) return false
    if (intercity && !s.intercityCapable) return false
    return supportsVehicle(s, vehicle)
  })
}

/** ساختن یک سرویس جدید با مقادیر معقول (دکمه «سرویس جدید» در پنل) */
export function createBlankService(existing: ServiceDefinition[]): ServiceDefinition {
  const n = existing.length + 1
  let id = `service-${n}`
  let i = n
  while (existing.some((s) => s.id === id)) {
    i++
    id = `service-${i}`
  }
  return {
    id,
    title: "سرویس جدید",
    description: "توضیح کوتاه این سرویس را بنویسید.",
    href: "/services/",
    basePrice: 1_000_000,
    perKm: null,
    minPrice: 1_000_000,
    maxPrice: 0,
    coefficient: 1,
    visible: false,
    priority: (existing.reduce((m, s) => Math.max(m, s.priority), 0) || 0) + 1,
    color: "#F5A623",
    emergency: false,
    etaMinutes: 30,
    supportedVehicles: ["sedan", "suv", "pickup", "van"],
    intercityCapable: false,
    needsDestination: true,
    needsCondition: false,
    useCityTariff: false,
    waybillApplies: false,
    insuranceApplies: false,
    inspectionApplies: false,
    notes: "تا زمانی که «نمایش در سایت» را روشن نکنید، مشتری این سرویس را نمی‌بیند.",
  }
}

/** کپی گرفتن از یک سرویس موجود */
export function duplicateService(service: ServiceDefinition, existing: ServiceDefinition[]): ServiceDefinition {
  let id = `${service.id}-copy`
  let i = 2
  while (existing.some((s) => s.id === id)) {
    id = `${service.id}-copy-${i++}`
  }
  return {
    ...structuredClone(service),
    id,
    title: `${service.title} (کپی)`,
    visible: false,
    priority: (existing.reduce((m, s) => Math.max(m, s.priority), 0) || 0) + 1,
  }
}

/** بررسی سلامت فهرست سرویس‌ها */
export function checkServices(services: ServiceDefinition[]): string[] {
  const issues: string[] = []
  if (services.length === 0) {
    issues.push("هیچ سرویسی تعریف نشده است.")
    return issues
  }
  if (services.filter((s) => s.visible).length === 0) {
    issues.push("هیچ سرویسی در سایت نمایش داده نمی‌شود. حداقل یک سرویس را روشن کنید.")
  }

  const seen = new Set<string>()
  for (const s of services) {
    if (seen.has(s.id)) issues.push(`شناسه سرویس «${s.id}» تکراری است.`)
    seen.add(s.id)

    if (!s.title.trim()) issues.push(`سرویس «${s.id}» نام فارسی ندارد.`)
    if (s.basePrice < 0) issues.push(`قیمت پایه «${s.title}» منفی است.`)
    if (s.minPrice > 0 && s.maxPrice > 0 && s.minPrice > s.maxPrice) {
      issues.push(`در سرویس «${s.title}» حداقل قیمت از سقف بیشتر است.`)
    }
    if (s.coefficient <= 0) issues.push(`ضریب کلی «${s.title}» باید بزرگ‌تر از صفر باشد.`)
    if (s.supportedVehicles.length === 0) {
      issues.push(`سرویس «${s.title}» هیچ نوع خودرویی را پشتیبانی نمی‌کند.`)
    }
    if (s.useCityTariff && !s.intercityCapable) {
      issues.push(`سرویس «${s.title}» جدول تعرفه را روشن دارد ولی بین‌شهری نیست — جدول بی‌اثر می‌ماند.`)
    }
    if (s.needsDestination && s.perKm == null && !s.useCityTariff) {
      issues.push(`سرویس «${s.title}» مقصد می‌پرسد ولی نرخ کیلومتری مخصوص ندارد؛ پله‌های عمومی مسافت استفاده می‌شود.`)
    }
    if (supportsInspection(s) && !s.needsDestination) {
      issues.push(
        `سرویس «${s.title}» کارشناسی دارد ولی مقصد نمی‌پرسد — هزینه اعزام کارشناس بدون مسافت محاسبه نمی‌شود.`,
      )
    }
  }
  if (services.filter((s) => s.visible && supportsInspection(s)).length === 0) {
    issues.push(
      "هیچ سرویس قابل نمایشی کارشناسی خودرو ندارد؛ سرویس «همراه با کارشناس» در فرم برآورد دیده نمی‌شود.",
    )
  }
  return issues
}
