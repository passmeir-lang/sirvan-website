"use client"

/**
 * ------------------------------------------------------------------
 * بخش کارشناسی خودرو — سرویس «همراه با کارشناس»
 * ------------------------------------------------------------------
 * اینجا همه‌ی اعداد مربوط به «کارمزد کارشناس» تنظیم می‌شود؛ هزینه‌ی حمل
 * جای دیگری (بخش سرویس‌ها و پله‌های مسافت) تعیین می‌شود.
 *
 * قاعده‌ی مهم پروژه: هیچ فرمولی در این فایل نیست. فرمول‌ها در
 * pricing/inspection.ts هستند و اینجا فقط ورودی‌ها ویرایش می‌شوند.
 * هر فیلد از roی admin-schema رندر می‌شود، پس افزودن یک تنظیم جدید
 * فقط یک سطر در admin-schema.ts می‌خواهد و این فایل دست نمی‌خورد.
 */

import { useState } from "react"
import {
  INSPECTION_GROUPS,
  inspectionClassColumns,
  inspectionSchema,
  inspectionTypeColumns,
  inspectionValueColumns,
  sectionIntros,
} from "@/pricing/admin-schema"
import { formatMoney, toFaDigits } from "@/pricing/format"
import type { SectionProps } from "./shared"
import { rid } from "./shared"
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GroupTitle,
  SectionHeader,
  SmartCell,
  SmartField,
  Stat,
  Switch,
  Table,
  Td,
  Th,
  cx,
} from "./ui"

const asRecord = (value: object): Record<string, unknown> =>
  value as unknown as Record<string, unknown>

const SECTION = "کارشناسی"

export function InspectionSection({ config, update, query }: SectionProps) {
  const insp = config.inspection
  const [openTypeId, setOpenTypeId] = useState<string | null>(null)

  const q = query.trim().toLowerCase()
  const matches = (text: string) => !q || text.toLowerCase().includes(q)

  const enabledTypes = insp.types.filter((t) => t.enabled)
  const inspectionServices = config.services.filter(
    (s) => s.visible && s.inspectionApplies,
  )

  /* ── محاسبه‌ی «شروع قیمت» فقط برای نمایش، نه برای فاکتور ───────── */
  const cheapestType = enabledTypes.reduce<number | null>((min, t) => {
    const v = (insp.baseFee + t.surcharge) * t.coefficient
    return min === null || v < min ? v : min
  }, null)
  const startingPrice = Math.max(insp.minFee, cheapestType ?? insp.baseFee)

  return (
    <div>
      <SectionHeader
        title="کارشناسی خودرو"
        intro={sectionIntros.inspection}
        action={
          <Switch
            checked={insp.enabled}
            labelOn="سرویس روشن است"
            labelOff="سرویس خاموش است"
            onChange={(v) =>
              update(
                (d) => {
                  d.inspection.enabled = v
                },
                v ? "روشن کردن سرویس کارشناسی" : "خاموش کردن سرویس کارشناسی",
                SECTION,
              )
            }
          />
        }
      />

      {/* ── وضعیت یک‌نگاهی ───────────────────────────────────────── */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="کارشناسی از"
          value={formatMoney(startingPrice)}
          hint="ارزان‌ترین حالت ممکن — همین عدد در صفحه سرویس نمایش داده می‌شود."
        />
        <Stat
          label="انواع فعال کارشناسی"
          value={toFaDigits(String(enabledTypes.length))}
          hint={
            enabledTypes.length > 0
              ? enabledTypes.map((t) => t.label).join("، ")
              : "هیچ نوعی روشن نیست"
          }
        />
        <Stat
          label="تخفیف بسته"
          value={
            insp.bundleDiscountPercent > 0
              ? `${toFaDigits(String(insp.bundleDiscountPercent))}٪`
              : "ندارد"
          }
          hint={
            insp.bundleDiscountTarget === "total"
              ? "روی کل فاکتور اعمال می‌شود"
              : "فقط روی کارمزد کارشناسی"
          }
        />
        <Stat
          label="سرویس‌های دارای کارشناسی"
          value={toFaDigits(String(inspectionServices.length))}
          hint={
            inspectionServices.length > 0
              ? inspectionServices.map((s) => s.title).join("، ")
              : "هیچ سرویسی این گزینه را ندارد"
          }
        />
      </div>

      {/* ── هشدارهای پیکربندی ────────────────────────────────────── */}
      {insp.enabled && inspectionServices.length === 0 ? (
        <Card className="mb-5 border-danger-600/40 bg-danger-100/40">
          <p className="text-sm leading-8 text-danger-600">
            کارشناسی روشن است، ولی هیچ سرویس قابل‌نمایشی تیک «شامل کارشناسی
            خودرو» را ندارد. یعنی مشتری هرگز این گزینه را در فرم برآورد
            نمی‌بیند. به بخش «سرویس‌ها» بروید و این تیک را دست‌کم برای سرویس
            «همراه با کارشناس» روشن کنید.
          </p>
        </Card>
      ) : null}

      {!insp.enabled && inspectionServices.length > 0 ? (
        <Card className="mb-5 border-accent-500/40 bg-accent-100/40">
          <p className="text-sm leading-8 text-accent-600">
            سرویس کارشناسی خاموش است، ولی{" "}
            {toFaDigits(String(inspectionServices.length))} سرویس هنوز آن را به
            مشتری تبلیغ می‌کند. تا وقتی این کلید روشن نشود، هیچ کارمزدی برای
            کارشناس به فاکتور اضافه نمی‌شود.
          </p>
        </Card>
      ) : null}

      {/* ── تنظیمات عمومی، گروه‌بندی‌شده ─────────────────────────── */}
      <Card className="mb-6">
        {INSPECTION_GROUPS.map((group) => {
          const fields = inspectionSchema.filter(
            (f) =>
              f.group === group &&
              f.key !== "enabled" &&
              (matches(f.label) || matches(f.help) || matches(group)),
          )
          if (fields.length === 0) return null
          return (
            <div key={group} className="mb-6 last:mb-0">
              <GroupTitle>{group}</GroupTitle>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {fields.map((f) => (
                  <SmartField
                    key={f.key}
                    field={f}
                    value={asRecord(insp)[f.key]}
                    onChange={(v) =>
                      update(
                        (d) => {
                          asRecord(d.inspection)[f.key] = v
                        },
                        `تغییر «${f.label}» در کارشناسی خودرو`,
                        SECTION,
                      )
                    }
                  />
                ))}
              </div>
            </div>
          )
        })}
      </Card>

      {/* ── انواع کارشناسی ───────────────────────────────────────── */}
      <div className="mb-6">
        <GroupTitle>انواع کارشناسی</GroupTitle>
        <p className="mb-3 text-sm leading-8 text-slate-600 dark:text-slate-300">
          مشتری در فرم برآورد یکی از این‌ها را انتخاب می‌کند. «مبلغ اضافه» روی
          کارمزد پایه جمع می‌شود و «ضریب» بعد از آن روی کل کارمزد کارشناسی
          اعمال می‌گردد.
        </p>

        {insp.types.length === 0 ? (
          <EmptyState text="هیچ نوع کارشناسی تعریف نشده است." />
        ) : (
          <div className="space-y-3">
            {insp.types.map((type, index) => {
              const open = openTypeId === type.id
              if (!matches(type.label) && !matches(type.description) && !open)
                if (q) return null

              return (
                <Card key={type.id} padded={false}>
                  <div className="flex flex-wrap items-center gap-3 p-4">
                    <button
                      type="button"
                      onClick={() => setOpenTypeId(open ? null : type.id)}
                      className="flex-1 text-right"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-primary-900 dark:text-white">
                          {type.label}
                        </span>
                        {!type.enabled ? <Badge>خاموش</Badge> : null}
                        {type.coefficient !== 1 ? (
                          <Badge tone="warn">
                            ضریب {toFaDigits(String(type.coefficient))}
                          </Badge>
                        ) : null}
                        <Badge tone="info">
                          {toFaDigits(String(type.checkpoints))} بند بازرسی
                        </Badge>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        کارمزد پایه {formatMoney(insp.baseFee)}
                        {type.surcharge > 0
                          ? ` + ${formatMoney(type.surcharge)} اضافه`
                          : " بدون مبلغ اضافه"}
                        {" — حدود "}
                        {toFaDigits(String(type.durationMinutes))} دقیقه در محل
                      </div>
                    </button>

                    <Switch
                      checked={type.enabled}
                      labelOn="در فرم"
                      labelOff="مخفی"
                      onChange={(v) =>
                        update(
                          (d) => {
                            d.inspection.types[index].enabled = v
                          },
                          `${v ? "فعال" : "غیرفعال"} کردن کارشناسی «${type.label}»`,
                          SECTION,
                        )
                      }
                    />

                    <Button onClick={() => setOpenTypeId(open ? null : type.id)}>
                      {open ? "بستن" : "ویرایش"}
                    </Button>
                  </div>

                  {open ? (
                    <div className="border-t border-slate-200 p-5 dark:border-primary-600">
                      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {inspectionTypeColumns
                          .filter((f) => f.key !== "enabled")
                          .map((f) => (
                            <SmartField
                              key={f.key}
                              field={f}
                              value={asRecord(type)[f.key]}
                              onChange={(v) =>
                                update(
                                  (d) => {
                                    asRecord(d.inspection.types[index])[f.key] = v
                                  },
                                  `تغییر «${f.label}» در کارشناسی «${type.label}»`,
                                  SECTION,
                                )
                              }
                            />
                          ))}
                      </div>
                      <p className="mt-4 text-xs text-slate-400">
                        شناسه فنی: {type.id} — این شناسه در کد استفاده می‌شود و
                        قابل تغییر نیست.
                      </p>
                    </div>
                  ) : null}
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* ── پله‌های ارزش خودرو ───────────────────────────────────── */}
      <div className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <GroupTitle>پله‌های ارزش خودرو</GroupTitle>
          <Button
            tone="accent"
            onClick={() =>
              update(
                (d) => {
                  const list = d.inspection.valueBrackets
                  const last = list[list.length - 1]
                  const from = last ? (last.toValue ?? last.fromValue) : 0
                  list.push({
                    id: rid("iv"),
                    fromValue: from,
                    toValue: null,
                    extraFee: 0,
                    percentOfValue: 0,
                    label: "پله جدید",
                    enabled: true,
                  })
                },
                "افزودن پله ارزش خودرو در کارشناسی",
                SECTION,
              )
            }
          >
            + پله جدید
          </Button>
        </div>

        <p className="mb-3 text-sm leading-8 text-slate-600 dark:text-slate-300">
          هر چه خودرو گران‌تر باشد، مسئولیت کارشناس سنگین‌تر است. برای هر بازه
          می‌توانید یک مبلغ ثابت اضافه بگذارید یا درصدی از ارزش خودرو بگیرید —
          یا هر دو. اگر «ارزش خودرو تا» را صفر بگذارید یعنی «به بالا».
        </p>

        {insp.valueBrackets.length === 0 ? (
          <EmptyState text="پله‌ای تعریف نشده است. بدون پله، ارزش خودرو روی کارمزد اثری ندارد." />
        ) : (
          <Table>
            <thead>
              <tr>
                {inspectionValueColumns.map((f) => (
                  <Th key={f.key}>{f.label}</Th>
                ))}
                <Th className="w-20">حذف</Th>
              </tr>
            </thead>
            <tbody>
              {insp.valueBrackets.map((bracket, index) => (
                <tr
                  key={bracket.id}
                  className={cx(!bracket.enabled && "opacity-50")}
                >
                  {inspectionValueColumns.map((f) => (
                    <Td key={f.key}>
                      <SmartCell
                        field={f}
                        value={
                          f.key === "toValue"
                            ? (bracket.toValue ?? 0)
                            : asRecord(bracket)[f.key]
                        }
                        onChange={(v) =>
                          update(
                            (d) => {
                              const row = d.inspection.valueBrackets[index]
                              if (f.key === "toValue") {
                                const n = typeof v === "number" ? v : 0
                                row.toValue = n > 0 ? n : null
                              } else {
                                asRecord(row)[f.key] = v
                              }
                            },
                            `تغییر «${f.label}» در پله «${bracket.label}»`,
                            SECTION,
                          )
                        }
                      />
                    </Td>
                  ))}
                  <Td>
                    <Button
                      tone="danger"
                      onClick={() => {
                        const sure = window.confirm(
                          `پله «${bracket.label}» حذف شود؟ با دکمه واگرد قابل بازگشت است.`,
                        )
                        if (!sure) return
                        update(
                          (d) => {
                            d.inspection.valueBrackets.splice(index, 1)
                          },
                          `حذف پله «${bracket.label}»`,
                          SECTION,
                        )
                      }}
                    >
                      حذف
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>

      {/* ── ضریب کلاس خودرو ──────────────────────────────────────── */}
      <div className="mb-2">
        <GroupTitle>ضریب کلاس خودرو در کارشناسی</GroupTitle>
        <p className="mb-3 text-sm leading-8 text-slate-600 dark:text-slate-300">
          این ضریب‌ها کاملاً جدا از ضریب‌های حمل هستند. حمل یک خودروی برقی سخت‌تر
          نیست، ولی کارشناسی آن تخصص و ابزار دیگری می‌خواهد — پس دو عدد جدا
          دارند.
        </p>

        <Table>
          <thead>
            <tr>
              {inspectionClassColumns.map((f) => (
                <Th key={f.key}>{f.label}</Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {insp.vehicleClassCoefficients.map((entry, index) => (
              <tr key={entry.id} className={cx(!entry.enabled && "opacity-50")}>
                {inspectionClassColumns.map((f) => (
                  <Td key={f.key}>
                    <SmartCell
                      field={f}
                      value={asRecord(entry)[f.key]}
                      onChange={(v) =>
                        update(
                          (d) => {
                            asRecord(
                              d.inspection.vehicleClassCoefficients[index],
                            )[f.key] = v
                          },
                          `تغییر «${f.label}» برای کلاس «${entry.label}»`,
                          SECTION,
                        )
                      }
                    />
                  </Td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  )
}
