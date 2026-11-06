"use client"

/**
 * ------------------------------------------------------------------
 * بخش‌های پایه‌ی پنل: تنظیمات عمومی، ضرایب، پله‌های مسافت، بیمه، بارنامه، زنجیره جایگزین
 * ------------------------------------------------------------------
 * همه‌ی این بخش‌ها از روی admin-schema.ts رندر می‌شوند؛ یعنی برای اضافه کردن
 * یک تنظیم جدید کافی است یک سطر به آن فایل اضافه شود — این فایل دست نمی‌خورد.
 */

import type { FieldSchema } from "@/pricing/admin-schema"
import {
  GENERAL_GROUPS,
  distanceBandColumns,
  documentFeesSchema,
  generalSchema,
  insuranceColumns,
  insuranceGeneralSchema,
  sectionIntros,
  waybillSchema,
} from "@/pricing/admin-schema"
import { calculateDocumentFees } from "@/pricing/document-fees"
import { pricingSourceLabels } from "@/pricing/engine"
import { formatMoney, formatMultiplierAsPercent } from "@/pricing/format"
import type { CoefficientEntry } from "@/pricing/types"
import type { SectionProps } from "./shared"
import { rid } from "./shared"
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GroupTitle,
  MoneyInput,
  NumberInput,
  SectionHeader,
  SmartCell,
  SmartField,
  Switch,
  Table,
  Td,
  Th,
  TextInput,
} from "./ui"

/* ============================================================
   ابزارهای مشترک این فایل
   ============================================================ */

const asRecord = (value: object): Record<string, unknown> =>
  value as unknown as Record<string, unknown>

/** سرستون با راهنمای فارسی زیر آن */
function ColumnHead({ field }: { field: FieldSchema }) {
  return (
    <Th>
      <div>{field.label}</div>
      <div className="mt-0.5 max-w-[13rem] whitespace-normal text-[11px] font-normal leading-5 text-slate-500 dark:text-slate-400">
        {field.help}
      </div>
    </Th>
  )
}

/** خانه‌ای که می‌تواند «بی‌نهایت» باشد — سقف پله مسافت و سقف ارزش خودرو */
function OpenEndedCell({
  value,
  onChange,
  kind,
  fallback,
}: {
  value: number | null
  onChange: (v: number | null) => void
  kind: "money" | "number"
  fallback: number
}) {
  if (value === null || value === undefined) {
    return (
      <div className="flex items-center gap-2">
        <Badge tone="info">بدون سقف</Badge>
        <Button onClick={() => onChange(fallback)} title="تعیین سقف مشخص">
          سقف بگذار
        </Button>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2">
      {kind === "money" ? (
        <MoneyInput value={value} onChange={(v) => onChange(v)} />
      ) : (
        <NumberInput value={value} onChange={(v) => onChange(v)} />
      )}
      <Button onClick={() => onChange(null)} title="بدون سقف — تا بی‌نهایت">
        ∞
      </Button>
    </div>
  )
}

/* ============================================================
   ۱) تنظیمات عمومی
   ============================================================ */

export function GeneralSection({ config, update, query }: SectionProps) {
  const q = query.trim().toLowerCase()
  const matches = (f: FieldSchema) =>
    !q || f.label.toLowerCase().includes(q) || f.help.toLowerCase().includes(q)

  const groups = GENERAL_GROUPS.map((group) => ({
    group,
    fields: generalSchema.filter((f) => f.group === group && matches(f)),
  })).filter((g) => g.fields.length > 0)

  return (
    <div>
      <SectionHeader title="تنظیمات عمومی" intro={sectionIntros.general} />
      {groups.length === 0 ? <EmptyState text="تنظیمی با این جستجو پیدا نشد." /> : null}
      {groups.map(({ group, fields }) => (
        <Card key={group} className="mb-5">
          <GroupTitle>{group}</GroupTitle>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {fields.map((f) => (
              <SmartField
                key={f.key}
                field={f}
                value={asRecord(config.general)[f.key]}
                onChange={(v) =>
                  update(
                    (d) => {
                      asRecord(d.general)[f.key] = v
                    },
                    `تغییر «${f.label}»`,
                    "تنظیمات عمومی",
                  )
                }
              />
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}

/* ============================================================
   ۲) پله‌های مسافت
   ============================================================ */

export function DistanceSection({ config, update }: SectionProps) {
  const bands = config.distanceBands

  function addBand() {
    update(
      (d) => {
        const last = d.distanceBands[d.distanceBands.length - 1]
        const from = last ? (last.toKm ?? last.fromKm + 100) : 0
        d.distanceBands.push({
          id: rid("band"),
          fromKm: from,
          toKm: null,
          perKm: d.general.intercityPerKm,
          label: "پله جدید",
          enabled: true,
        })
      },
      "افزودن پله مسافت",
      "پله‌های مسافت",
    )
  }

  return (
    <div>
      <SectionHeader
        title="پله‌های مسافت"
        intro={sectionIntros.distance}
        action={
          <Button tone="accent" onClick={addBand}>
            + افزودن پله
          </Button>
        }
      />

      <Card padded={false}>
        <Table>
          <thead>
            <tr>
              {distanceBandColumns.map((c) => (
                <ColumnHead key={c.key} field={c} />
              ))}
              <Th>حذف</Th>
            </tr>
          </thead>
          <tbody>
            {bands.map((band, i) => (
              <tr key={band.id}>
                {distanceBandColumns.map((c) => (
                  <Td key={c.key} className="min-w-[10rem]">
                    {c.key === "toKm" ? (
                      <OpenEndedCell
                        kind="number"
                        fallback={band.fromKm + 100}
                        value={band.toKm}
                        onChange={(v) =>
                          update(
                            (d) => {
                              d.distanceBands[i].toKm = v
                            },
                            `تغییر سقف پله «${band.label}»`,
                            "پله‌های مسافت",
                          )
                        }
                      />
                    ) : (
                      <SmartCell
                        field={c}
                        value={asRecord(band)[c.key]}
                        onChange={(v) =>
                          update(
                            (d) => {
                              asRecord(d.distanceBands[i])[c.key] = v
                            },
                            `تغییر «${c.label}» در پله «${band.label}»`,
                            "پله‌های مسافت",
                          )
                        }
                      />
                    )}
                  </Td>
                ))}
                <Td>
                  <Button
                    tone="danger"
                    onClick={() =>
                      update(
                        (d) => {
                          d.distanceBands.splice(i, 1)
                        },
                        `حذف پله «${band.label}»`,
                        "پله‌های مسافت",
                      )
                    }
                  >
                    حذف
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <p className="mt-3 text-xs leading-6 text-slate-500 dark:text-slate-400">
        نکته: پله‌ها باید پشت سر هم باشند و بین آن‌ها فاصله نیفتد. آخرین پله را روی «بدون
        سقف» بگذارید تا مسیرهای خیلی دور هم قیمت بگیرند.
      </p>
    </div>
  )
}

/* ============================================================
   ۳) بیمه
   ============================================================ */

export function InsuranceSection({ config, update }: SectionProps) {
  const brackets = config.insurance.brackets

  function addBracket() {
    update(
      (d) => {
        const last = d.insurance.brackets[d.insurance.brackets.length - 1]
        const from = last ? (last.toValue ?? last.fromValue * 2) : 0
        d.insurance.brackets.push({
          id: rid("ins"),
          fromValue: from,
          toValue: null,
          percent: 0.15,
          minFee: 300_000,
          maxFee: 0,
          label: "پله جدید",
          enabled: true,
        })
      },
      "افزودن پله بیمه",
      "بیمه",
    )
  }

  return (
    <div>
      <SectionHeader
        title="بیمه"
        intro={sectionIntros.insurance}
        action={
          <Button tone="accent" onClick={addBracket}>
            + افزودن پله
          </Button>
        }
      />

      <Card className="mb-5">
        <GroupTitle>تنظیمات کلی بیمه</GroupTitle>
        <div className="grid gap-5 sm:grid-cols-2">
          {insuranceGeneralSchema.map((f) => (
            <SmartField
              key={f.key}
              field={f}
              value={asRecord(config.insurance)[f.key]}
              onChange={(v) =>
                update(
                  (d) => {
                    asRecord(d.insurance)[f.key] = v
                  },
                  `تغییر «${f.label}»`,
                  "بیمه",
                )
              }
            />
          ))}
        </div>
      </Card>

      <Card padded={false}>
        <Table>
          <thead>
            <tr>
              {insuranceColumns.map((c) => (
                <ColumnHead key={c.key} field={c} />
              ))}
              <Th>حذف</Th>
            </tr>
          </thead>
          <tbody>
            {brackets.map((bracket, i) => (
              <tr key={bracket.id}>
                {insuranceColumns.map((c) => (
                  <Td key={c.key} className="min-w-[10rem]">
                    {c.key === "toValue" ? (
                      <OpenEndedCell
                        kind="money"
                        fallback={bracket.fromValue * 2 || 1_000_000_000}
                        value={bracket.toValue}
                        onChange={(v) =>
                          update(
                            (d) => {
                              d.insurance.brackets[i].toValue = v
                            },
                            `تغییر سقف پله «${bracket.label}»`,
                            "بیمه",
                          )
                        }
                      />
                    ) : (
                      <SmartCell
                        field={c}
                        value={asRecord(bracket)[c.key]}
                        onChange={(v) =>
                          update(
                            (d) => {
                              asRecord(d.insurance.brackets[i])[c.key] = v
                            },
                            `تغییر «${c.label}» در پله بیمه «${bracket.label}»`,
                            "بیمه",
                          )
                        }
                      />
                    )}
                  </Td>
                ))}
                <Td>
                  <Button
                    tone="danger"
                    onClick={() =>
                      update(
                        (d) => {
                          d.insurance.brackets.splice(i, 1)
                        },
                        `حذف پله بیمه «${bracket.label}»`,
                        "بیمه",
                      )
                    }
                  >
                    حذف
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <p className="mt-3 text-xs leading-6 text-slate-500 dark:text-slate-400">
        مثال: خودروی ۵۰۰ میلیونی با درصد ۰٫۱۵ می‌شود {formatMoney(750_000)} — اگر از
        «حداقل حق بیمه» کمتر شود، همان حداقل گرفته می‌شود.
      </p>
    </div>
  )
}

/* ============================================================
   ۴) بارنامه
   ============================================================ */

export function WaybillSection({ config, update }: SectionProps) {
  return (
    <div>
      <SectionHeader title="بارنامه" intro={sectionIntros.waybill} />
      <Card>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {waybillSchema.map((f) => (
            <SmartField
              key={f.key}
              field={f}
              value={asRecord(config.waybill)[f.key]}
              onChange={(v) =>
                update(
                  (d) => {
                    asRecord(d.waybill)[f.key] = v
                  },
                  `تغییر «${f.label}»`,
                  "بارنامه",
                )
              }
            />
          ))}
        </div>
      </Card>
      <p className="mt-3 text-xs leading-6 text-slate-500 dark:text-slate-400">
        «روش محاسبه» تعیین می‌کند کدام فیلدها اثر دارند: مبلغ ثابت، درصدی از کرایه، یا
        به‌ازای هر کیلومتر. حداقل و سقف در هر سه حالت اعمال می‌شوند.
      </p>
    </div>
  )
}

/* ============================================================
   ۴٫۵) بارنامه و بیمه‌نامه — بر پایه ارزش خودرو
   ============================================================ */

/** چند ارزش نمونه تا مدیر اثر تغییرش را فوری ببیند. */
const DOC_FEE_PREVIEW_VALUES = [500_000_000, 1_000_000_000, 1_200_000_000, 3_000_000_000]

export function DocumentFeesSection({ config, update }: SectionProps) {
  const rules = config.documentFees

  return (
    <div>
      <SectionHeader title="بارنامه و بیمه‌نامه" intro={sectionIntros.documentFees} />
      <Card>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {documentFeesSchema.map((f) => (
            <SmartField
              key={f.key}
              field={f}
              value={asRecord(config.documentFees)[f.key]}
              onChange={(v) =>
                update(
                  (d) => {
                    asRecord(d.documentFees)[f.key] = v
                  },
                  `تغییر «${f.label}»`,
                  "بارنامه و بیمه‌نامه",
                )
              }
            />
          ))}
        </div>
      </Card>

      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-6 text-slate-600 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-300">
        <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          پیش‌نمایش زنده
        </div>
        <div className="mb-2">
          قاعده فعلی: هر {formatMoney(rules.valueStep)} ارزش خودرو ←{" "}
          {formatMoney(rules.feePerStep)}
          {rules.enabled ? "" : " — این بخش الان خاموش است و مبلغی گرفته نمی‌شود."}
        </div>
        <ul className="space-y-1">
          {DOC_FEE_PREVIEW_VALUES.map((value) => (
            <li key={value}>
              ارزش خودرو {formatMoney(value)} ←{" "}
              <b>{formatMoney(calculateDocumentFees(rules, value).amount)}</b>
            </li>
          ))}
        </ul>
        <p className="mt-2">
          این ردیف فقط روی سرویس‌هایی حساب می‌شود که در بخش «سرویس‌ها» تیک بیمه یا بارنامه
          دارند.
        </p>
      </div>
    </div>
  )
}

/* ============================================================
   ۵) ضرایب
   ============================================================ */

const coefficientTables: Array<{
  key: "vehicle" | "condition" | "timing"
  title: string
  help: string
}> = [
  {
    key: "vehicle",
    title: "ضریب نوع خودرو",
    help: "خودروی سنگین‌تر یا حساس‌تر گران‌تر تمام می‌شود. عدد ۱ یعنی بدون تغییر.",
  },
  {
    key: "condition",
    title: "ضریب وضعیت خودرو",
    help: "خودرویی که روشن نمی‌شود یا چرخ‌هایش قفل است، کار بیشتری می‌برد.",
  },
  {
    key: "timing",
    title: "ضریب زمان‌بندی",
    help: "سفارش فوری گران‌تر و سفارش برنامه‌ریزی‌شده کمی ارزان‌تر است.",
  },
]

export function CoefficientsSection({ config, update, query }: SectionProps) {
  const q = query.trim().toLowerCase()

  return (
    <div>
      <SectionHeader title="ضرایب" intro={sectionIntros.coefficients} />

      {coefficientTables.map((table) => {
        const rows: CoefficientEntry[] = config.coefficients[table.key]
        const filtered = rows.filter(
          (r) =>
            !q || r.label.toLowerCase().includes(q) || r.id.toLowerCase().includes(q),
        )
        if (filtered.length === 0 && q) return null

        return (
          <Card key={table.key} className="mb-5" padded={false}>
            <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
              <div>
                <GroupTitle>{table.title}</GroupTitle>
                <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
                  {table.help}
                </p>
              </div>
              <Button
                onClick={() =>
                  update(
                    (d) => {
                      d.coefficients[table.key].push({
                        id: rid("c"),
                        label: "مورد جدید",
                        value: 1,
                        help: "توضیح این گزینه را بنویسید.",
                        enabled: true,
                      })
                    },
                    `افزودن گزینه به ${table.title}`,
                    "ضرایب",
                  )
                }
              >
                + افزودن گزینه
              </Button>
            </div>

            <Table>
              <thead>
                <tr>
                  <Th>عنوان</Th>
                  <Th>ضریب</Th>
                  <Th>یعنی چقدر</Th>
                  <Th>راهنمای مشتری</Th>
                  <Th>فعال</Th>
                  <Th>حذف</Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const i = rows.indexOf(row)
                  return (
                    <tr key={row.id}>
                      <Td className="min-w-[10rem]">
                        <TextInput
                          value={row.label}
                          onChange={(v) =>
                            update(
                              (d) => {
                                d.coefficients[table.key][i].label = v
                              },
                              `تغییر عنوان «${row.label}»`,
                              "ضرایب",
                            )
                          }
                        />
                      </Td>
                      <Td className="min-w-[7rem]">
                        <NumberInput
                          value={row.value}
                          step={0.05}
                          min={0.1}
                          max={5}
                          onChange={(v) =>
                            update(
                              (d) => {
                                d.coefficients[table.key][i].value = v
                              },
                              `تغییر ضریب «${row.label}»`,
                              "ضرایب",
                            )
                          }
                        />
                      </Td>
                      <Td>
                        <Badge
                          tone={
                            row.value > 1 ? "warn" : row.value < 1 ? "good" : "neutral"
                          }
                        >
                          {formatMultiplierAsPercent(row.value)}
                        </Badge>
                      </Td>
                      <Td className="min-w-[16rem]">
                        <TextInput
                          value={row.help}
                          onChange={(v) =>
                            update(
                              (d) => {
                                d.coefficients[table.key][i].help = v
                              },
                              `تغییر راهنمای «${row.label}»`,
                              "ضرایب",
                            )
                          }
                        />
                      </Td>
                      <Td>
                        <Switch
                          checked={row.enabled}
                          onChange={(v) =>
                            update(
                              (d) => {
                                d.coefficients[table.key][i].enabled = v
                              },
                              `${v ? "فعال" : "غیرفعال"} کردن «${row.label}»`,
                              "ضرایب",
                            )
                          }
                        />
                      </Td>
                      <Td>
                        <Button
                          tone="danger"
                          onClick={() =>
                            update(
                              (d) => {
                                d.coefficients[table.key].splice(i, 1)
                              },
                              `حذف «${row.label}»`,
                              "ضرایب",
                            )
                          }
                        >
                          حذف
                        </Button>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </Card>
        )
      })}
    </div>
  )
}

/* ============================================================
   ۶) زنجیره جایگزین (اولویت منابع قیمت)
   ============================================================ */

export function FallbackSection({ config, update }: SectionProps) {
  const chain = config.fallbackChain

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= chain.length) return
    update(
      (d) => {
        const list = d.fallbackChain
        const [item] = list.splice(index, 1)
        list.splice(target, 0, item)
      },
      "تغییر ترتیب منابع قیمت",
      "زنجیره جایگزین",
    )
  }

  return (
    <div>
      <SectionHeader title="زنجیره جایگزین" intro={sectionIntros.fallback} />

      <Card className="mb-5">
        <GroupTitle>ترتیب منابع قیمت</GroupTitle>
        <ol className="space-y-3">
          {chain.map((step, i) => (
            <li
              key={step.source}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-primary-600"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-100 font-bold text-accent-700">
                {i + 1}
              </span>
              <div className="flex-1">
                <div className="font-semibold text-primary-900 dark:text-white">
                  {step.label}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {pricingSourceLabels[step.source]}
                </div>
              </div>
              <Switch
                checked={step.enabled}
                onChange={(v) =>
                  update(
                    (d) => {
                      d.fallbackChain[i].enabled = v
                    },
                    `${v ? "فعال" : "غیرفعال"} کردن «${step.label}»`,
                    "زنجیره جایگزین",
                  )
                }
              />
              <div className="flex gap-1">
                <Button onClick={() => move(i, -1)} disabled={i === 0} title="بالاتر">
                  ↑
                </Button>
                <Button
                  onClick={() => move(i, 1)}
                  disabled={i === chain.length - 1}
                  title="پایین‌تر"
                >
                  ↓
                </Button>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs leading-6 text-slate-500 dark:text-slate-400">
          سیستم از بالا شروع می‌کند؛ هر کدام که جواب داد همان ملاک است. اگر همه غیرفعال
          باشند، محاسبه کیلومتری به‌عنوان آخرین راه‌حل استفاده می‌شود.
        </p>
      </Card>

      <Card padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
          <div>
            <GroupTitle>تخمین استانی</GroupTitle>
            <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
              وقتی شهری نه در جدول تعرفه هست و نه مسافتش معلوم است، از روی استان تخمین زده
              می‌شود.
            </p>
          </div>
          <Button
            onClick={() =>
              update(
                (d) => {
                  d.regionalEstimates.push({
                    province: "استان جدید",
                    estimatedBasePrice: 15_000_000,
                    coefficient: 1,
                    enabled: true,
                  })
                },
                "افزودن تخمین استانی",
                "زنجیره جایگزین",
              )
            }
          >
            + افزودن استان
          </Button>
        </div>

        <Table>
          <thead>
            <tr>
              <Th>استان</Th>
              <Th>قیمت پایه تخمینی</Th>
              <Th>ضریب</Th>
              <Th>فعال</Th>
              <Th>حذف</Th>
            </tr>
          </thead>
          <tbody>
            {config.regionalEstimates.map((row, i) => (
              <tr key={`${row.province}-${i}`}>
                <Td className="min-w-[10rem]">
                  <TextInput
                    value={row.province}
                    onChange={(v) =>
                      update(
                        (d) => {
                          d.regionalEstimates[i].province = v
                        },
                        `تغییر نام استان «${row.province}»`,
                        "زنجیره جایگزین",
                      )
                    }
                  />
                </Td>
                <Td className="min-w-[11rem]">
                  <MoneyInput
                    value={row.estimatedBasePrice}
                    onChange={(v) =>
                      update(
                        (d) => {
                          d.regionalEstimates[i].estimatedBasePrice = v
                        },
                        `تغییر قیمت تخمینی «${row.province}»`,
                        "زنجیره جایگزین",
                      )
                    }
                  />
                </Td>
                <Td className="min-w-[7rem]">
                  <NumberInput
                    value={row.coefficient}
                    step={0.05}
                    onChange={(v) =>
                      update(
                        (d) => {
                          d.regionalEstimates[i].coefficient = v
                        },
                        `تغییر ضریب «${row.province}»`,
                        "زنجیره جایگزین",
                      )
                    }
                  />
                </Td>
                <Td>
                  <Switch
                    checked={row.enabled}
                    onChange={(v) =>
                      update(
                        (d) => {
                          d.regionalEstimates[i].enabled = v
                        },
                        `${v ? "فعال" : "غیرفعال"} کردن «${row.province}»`,
                        "زنجیره جایگزین",
                      )
                    }
                  />
                </Td>
                <Td>
                  <Button
                    tone="danger"
                    onClick={() =>
                      update(
                        (d) => {
                          d.regionalEstimates.splice(i, 1)
                        },
                        `حذف تخمین «${row.province}»`,
                        "زنجیره جایگزین",
                      )
                    }
                  >
                    حذف
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </div>
  )
}
