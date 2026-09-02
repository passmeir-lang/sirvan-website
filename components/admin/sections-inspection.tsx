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
  inspectionTypeColumns,
  inspectionValueColumns,
  sectionIntros,
} from "@/pricing/admin-schema"
import { formatMoney, toFaDigits } from "@/pricing/format"
import { INSPECTION_FLAT_FEE } from "@/pricing/inspection"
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

  /* نرخ کارشناسی ثابت است — هیچ محاسبه‌ای لازم نیست. */
  const flatFee = INSPECTION_FLAT_FEE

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
          label="نرخ کارشناسی (ثابت)"
          value={formatMoney(flatFee)}
          hint="در هر مسافت و هر شرایطی همین عدد — بیشتر از این محاسبه نمی‌شود."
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
          label="اعزام، گزارش و فوریت"
          value="رایگان"
          hint="مسافت، گزارش کتبی و تصویری، رزرو فوری، شب و تعطیلی داخل همین مبلغ است."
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

      {/* نرخ ثابت کارشناسی */}
      <Card className="mb-6">
        <GroupTitle>نرخ ثابت کارشناسی</GroupTitle>
        <p className="mb-3 font-display text-2xl font-black text-primary-900 dark:text-white">
          {formatMoney(flatFee)}
        </p>
        <p className="text-sm leading-8 text-slate-600 dark:text-slate-300">
          کارمزد کارشناسی خودرو در هر مسافت و هر شرایطی همین عدد است و هرگز بیشتر
          محاسبه نمی‌شود: نوع کارشناسی، ارزش خودرو، کلاس خودرو، محل تحویل، گزارش کتبی و
          تصویری، فاصله‌ی اعزام کارشناس، رزرو فوری، آخر هفته، تعطیل رسمی و ساعات شبانه —
          هیچ‌کدام مبلغی اضافه نمی‌کنند.
        </p>
        <p className="mt-3 text-xs leading-7 text-slate-500 dark:text-slate-400">
          به همین دلیل فیلدهای عددی قیمت از این بخش برداشته شده‌اند؛ دکمه‌ای که کاری
          نمی‌کند فقط اشتباه می‌سازد. برای تغییر نرخ، ثابت INSPECTION_FLAT_FEE در فایل
          pricing/inspection.ts عوض می‌شود و همه‌ی سایت، فرم برآورد و فاکتورها با آن هم‌گام می‌شوند.
        </p>
      </Card>

      {/* ── انواع کارشناسی ───────────────────────────────────────── */}
      <div className="mb-6">
        <GroupTitle>انواع کارشناسی</GroupTitle>
        <p className="mb-3 text-sm leading-8 text-slate-600 dark:text-slate-300">
          مشتری در فرم برآورد یکی از این‌ها را انتخاب می‌کند. نوع کارشناسی فقط دامنه‌ی کار و مدت حضور کارشناس را توضیح می‌دهد؛ روی مبلغ اثری ندارد و هر چهار نوع، همین نرخ ثابت را دارند.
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
                        <Badge tone="info">
                          {toFaDigits(String(type.checkpoints))} بند بازرسی
                        </Badge>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {formatMoney(flatFee)} — نرخ ثابت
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
          این پله‌ها فقط توضیحی‌اند: در ریز فاکتور می‌نویسیم خودرو در کدام بازه‌ی ارزشی است، ولی ارزش خودرو هیچ مبلغی به کارمزد ثابت کارشناسی اضافه نمی‌کند. اگر «ارزش خودرو تا» را صفر بگذارید یعنی «به بالا».
        </p>

        {insp.valueBrackets.length === 0 ? (
          <EmptyState text="پله‌ای تعریف نشده است. بدون پله، بازه‌ی ارزش خودرو در فاکتور نوشته نمی‌شود." />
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

      {/* کلاس خودرو در کارشناسی */}
      <div className="mb-2">
        <GroupTitle>کلاس خودرو در کارشناسی</GroupTitle>
        <p className="text-sm leading-8 text-slate-600 dark:text-slate-300">
          کلاس خودرو (سواری، شاسی‌بلند، لوکس، برقی، کلاسیک و …) در کارشناسی هیچ ضریبی
          ندارد؛ کارشناسی یک پراید و یک خودروی لوکس، هر دو {formatMoney(flatFee)} است.
          ضریب‌های کلاس خودرو فقط در بخش حمل معنا دارند و از همانجا ویرایش می‌شوند.
        </p>
      </div>
    </div>
  )
}
