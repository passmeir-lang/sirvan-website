"use client"

/**
 * ------------------------------------------------------------------
 * بخش سرویس‌ها
 * ------------------------------------------------------------------
 * هر سرویس یک کارت بازشونده است. فیلدها از serviceSchema خوانده می‌شوند،
 * پس افزودن یک تنظیم جدید به سرویس‌ها فقط یک سطر در admin-schema.ts می‌خواهد.
 */

import { useState } from "react"
import type { FieldSchema } from "@/pricing/admin-schema"
import {
  SERVICE_GROUPS,
  sectionIntros,
  serviceSchema,
  vehicleLabels,
} from "@/pricing/admin-schema"
import { formatMoney } from "@/pricing/format"
import { MOTORCYCLE_SERVICE_ID } from "@/pricing/motorcycle-parity"
import { isRoadsideTariffService } from "@/pricing/roadside-tariff"
import type { ServiceDefinition } from "@/pricing/types"
import type { SectionProps } from "./shared"
import { rid } from "./shared"
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GroupTitle,
  SearchBox,
  SectionHeader,
  SmartField,
  Switch,
  cx,
} from "./ui"

const asRecord = (value: object): Record<string, unknown> =>
  value as unknown as Record<string, unknown>

const vehicleOptions = Object.entries(vehicleLabels).map(([value, label]) => ({
  value,
  label,
}))

/** فهرست خودروها در اسکیما ثابت نیست — اینجا از جدول ضرایب پر می‌شود */
function withOptions(field: FieldSchema): FieldSchema {
  if (field.key === "supportedVehicles") return { ...field, options: vehicleOptions }
  return field
}

function blankService(priority: number): ServiceDefinition {
  return {
    id: rid("svc"),
    title: "سرویس جدید",
    description: "توضیح کوتاه این سرویس را بنویسید.",
    href: "",
    basePrice: 1_000_000,
    perKm: null,
    minPrice: 1_000_000,
    maxPrice: 0,
    coefficient: 1,
    visible: false,
    priority,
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
  }
}

export function ServicesSection({ config, update, query }: SectionProps) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [localQuery, setLocalQuery] = useState("")

  const q = (localQuery || query).trim().toLowerCase()
  const services = [...config.services].sort((a, b) => a.priority - b.priority)
  const filtered = q
    ? services.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q),
      )
    : services

  function addService() {
    const priority = config.services.length + 1
    const created = blankService(priority)
    update(
      (d) => {
        d.services.push(created)
      },
      "افزودن سرویس جدید",
      "سرویس‌ها",
    )
    setOpenId(created.id)
  }

  return (
    <div>
      <SectionHeader
        title="سرویس‌ها"
        intro={sectionIntros.services}
        action={
          <Button tone="accent" onClick={addService}>
            + سرویس جدید
          </Button>
        }
      />

      <div className="mb-4">
        <SearchBox
          value={localQuery}
          onChange={setLocalQuery}
          placeholder="جستجوی سرویس…"
        />
      </div>

      {filtered.length === 0 ? <EmptyState text="سرویسی پیدا نشد." /> : null}

      <div className="space-y-4">
        {filtered.map((service) => {
          const index = config.services.findIndex((s) => s.id === service.id)
          const open = openId === service.id

          return (
            <Card key={service.id} padded={false}>
              {/* سربرگ کارت */}
              <div className="flex flex-wrap items-center gap-3 p-4">
                <span
                  className="h-9 w-9 shrink-0 rounded-xl"
                  style={{ backgroundColor: service.color }}
                  aria-hidden
                />
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : service.id)}
                  className="flex-1 text-right"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-bold text-primary-900 dark:text-white">
                      {service.title}
                    </span>
                    {service.emergency ? <Badge tone="bad">اضطراری</Badge> : null}
                    {service.intercityCapable ? <Badge tone="info">بین‌شهری</Badge> : null}
                    {service.useCityTariff ? <Badge tone="warn">جدول تعرفه</Badge> : null}
                    {/*
                      قیمت این دو دسته قفل نرخ‌نامه دارد: ویرایش دستی عددها در پنل
                      ذخیره می‌شود ولی در محاسبه بی‌اثر است؛ پس به مدیر هشدار می‌دهیم.
                    */}
                    {isRoadsideTariffService(service.id) ? (
                      <Badge tone="info">قفل نرخ‌نامه: ایاب و ذهاب ۵۰۰٬۰۰۰</Badge>
                    ) : null}
                    {service.id === MOTORCYCLE_SERVICE_ID ? (
                      <Badge tone="info">هم‌نرخ با کفی خودروبر</Badge>
                    ) : null}
                    {!service.visible ? <Badge>مخفی</Badge> : null}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    قیمت پایه {formatMoney(service.basePrice)}
                    {(service.perKm ?? 0) > 0
                      ? ` — هر کیلومتر ${formatMoney(service.perKm ?? 0)}`
                      : " — کیلومتر از جدول پله‌ها"}
                  </div>
                </button>

                <Switch
                  checked={service.visible}
                  labelOn="در سایت"
                  labelOff="مخفی"
                  onChange={(v) =>
                    update(
                      (d) => {
                        d.services[index].visible = v
                      },
                      `${v ? "نمایش" : "مخفی کردن"} سرویس «${service.title}»`,
                      "سرویس‌ها",
                    )
                  }
                />

                <Button onClick={() => setOpenId(open ? null : service.id)}>
                  {open ? "بستن" : "ویرایش"}
                </Button>
              </div>

              {/* بدنه‌ی ویرایش */}
              {open ? (
                <div className="border-t border-slate-200 p-5 dark:border-primary-600">
                  {SERVICE_GROUPS.map((group) => {
                    const fields = serviceSchema.filter((f) => f.group === group)
                    if (fields.length === 0) return null
                    return (
                      <div key={group} className="mb-6 last:mb-0">
                        <GroupTitle>{group}</GroupTitle>
                        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                          {fields.map((f) => (
                            <SmartField
                              key={f.key}
                              field={withOptions(f)}
                              value={asRecord(service)[f.key]}
                              onChange={(v) =>
                                update(
                                  (d) => {
                                    asRecord(d.services[index])[f.key] = v
                                  },
                                  `تغییر «${f.label}» در سرویس «${service.title}»`,
                                  "سرویس‌ها",
                                )
                              }
                            />
                          ))}
                        </div>
                      </div>
                    )
                  })}

                  <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-primary-600">
                    <Button
                      onClick={() =>
                        update(
                          (d) => {
                            const copy: ServiceDefinition = {
                              ...d.services[index],
                              id: rid("svc"),
                              title: `${service.title} (کپی)`,
                              visible: false,
                              priority: d.services.length + 1,
                              supportedVehicles: [...d.services[index].supportedVehicles],
                            }
                            d.services.push(copy)
                          },
                          `کپی سرویس «${service.title}»`,
                          "سرویس‌ها",
                        )
                      }
                    >
                      کپی گرفتن از این سرویس
                    </Button>

                    <Button
                      tone="danger"
                      onClick={() => {
                        const sure = window.confirm(
                          `سرویس «${service.title}» حذف شود؟ می‌توانید بعداً با دکمه واگرد برگردانید.`,
                        )
                        if (!sure) return
                        setOpenId(null)
                        update(
                          (d) => {
                            d.services.splice(index, 1)
                          },
                          `حذف سرویس «${service.title}»`,
                          "سرویس‌ها",
                        )
                      }}
                    >
                      حذف سرویس
                    </Button>

                    <span className={cx("self-center text-xs text-slate-400")}>
                      شناسه فنی: {service.id}
                    </span>
                  </div>
                </div>
              ) : null}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
