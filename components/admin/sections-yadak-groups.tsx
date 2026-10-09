"use client"

/**
 * ------------------------------------------------------------------
 * پنل مدیریت — نرخ‌نامه پنج‌گروهی یدک‌کش
 * ------------------------------------------------------------------
 * سه ابزار مستقل که همگی روی همان یک منبع داده (`config.yadakKesh`) کار
 * می‌کنند و از طریق Cloudflare KV بلافاصله روی برآوردگر عمومی اثر می‌گذارند:
 *
 *   ۱) ویرایشگر گروه‌های ۱ تا ۵      — ورودی، نرخ کیلومتری، وضعیت، منبع
 *   ۲) ویرایشگر نگاشت خودرو → گروه    — جستجو، تغییر گروه، نام‌های دیگر
 *   ۳) ویرایشگر شرایط ویژه            — درصدها، متن چاپ‌شده، فعال/غیرفعال
 *
 * قانون طراحی: مقدار «سند» هرگز پاک نمی‌شود. اگر مالک عددی را عوض کند،
 * کنار آن عدد چاپ‌شده در نرخ‌نامه و اختلافش نمایش داده می‌شود تا هر تصمیم
 * تجاری قابل ممیزی بماند (بند ۱۹ کارفرما).
 */

import { useMemo, useState } from "react"

import {
  yadakConditionColumns,
  yadakGroupColumns,
  yadakGroupOptions,
  yadakVehicleColumns,
} from "@/pricing/admin-schema"
import { formatMoney } from "@/pricing/format"
import type { YadakVehicle } from "@/pricing/vehicle-catalog"
import {
  cloneVehicleCatalog,
  countByGroup,
  vehicleBrands,
} from "@/pricing/vehicle-catalog"
import type { YadakTariffGroup, YadakTariffGroupId } from "@/pricing/yadak-tariff"
import {
  YADAK_SPECIAL_CONDITIONS,
  YADAK_TARIFF_GROUPS,
  cloneSpecialConditions,
  cloneTariffGroups,
} from "@/pricing/yadak-tariff"
import type { SectionProps } from "./shared"
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GroupTitle,
  HelpText,
  SearchBox,
  SmartCell,
  Switch,
  Table,
  Td,
  TextInput,
  Th,
} from "./ui"

const SECTION = "یدک‌کش — نرخ‌نامه"

const asRecord = (value: object): Record<string, unknown> =>
  value as unknown as Record<string, unknown>

/** مقادیر چاپ‌شده در سند — مبنای هشدار «انحراف از منبع» */
const SOURCE_GROUPS = new Map<number, YadakTariffGroup>(
  YADAK_TARIFF_GROUPS.map((g) => [g.id, g]),
)
const SOURCE_CONDITIONS = new Map<string, number>(
  YADAK_SPECIAL_CONDITIONS.map((c) => [c.id, c.percent]),
)

const GROUP_NAMES: Record<string, string> = {
  "1": "گروه اول",
  "2": "گروه دوم",
  "3": "گروه سوم",
  "4": "گروه چهارم",
  "5": "گروه پنجم — توافقی",
}

/** سرستون با راهنمای فارسی زیر آن */
function ColumnHead({ label, help }: { label: string; help: string }) {
  return (
    <Th>
      <div>{label}</div>
      <div className="mt-0.5 max-w-[13rem] whitespace-normal text-[11px] font-normal leading-5 text-slate-400">
        {help}
      </div>
    </Th>
  )
}

/** ردیف «مقدار سند در برابر مقدار فعلی» */
function SourceDelta({
  current,
  source,
  currency,
  label,
}: {
  current: number
  source: number
  currency: string
  label: string
}) {
  if (current === source) {
    return (
      <div className="text-[11px] leading-5 text-slate-400">
        مطابق سند: {formatMoney(source, currency)}
      </div>
    )
  }
  const direction = current > source ? "بالاتر" : "پایین‌تر"
  return (
    <div className="mt-1 space-y-0.5 text-[11px] leading-5">
      <div className="flex items-center gap-1.5">
        <Badge tone="warn">انحراف از سند</Badge>
      </div>
      <div className="text-slate-500 dark:text-slate-400">
        {label} در نرخ‌نامه: {formatMoney(source, currency)}
      </div>
      <div className="text-accent-600">
        مقدار فعلی شما {direction} است — تصمیم تجاری مالک، نه خطای سیستم.
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════════
   ۱) ویرایشگر گروه‌های پنج‌گانه
   ══════════════════════════════════════════════════════════════════ */

export function YadakTariffGroupsCard({ config, update }: SectionProps) {
  const rules = config.yadakKesh
  const currency = config.general.currency
  const doc = rules.document
  const counts = countByGroup(rules.vehicles)

  const entryField = yadakGroupColumns.find((f) => f.key === "entryFee")!
  const perKmField = yadakGroupColumns.find((f) => f.key === "perKm")!
  const notesField = yadakGroupColumns.find((f) => f.key === "notes")!

  const setGroup = (
    id: YadakTariffGroupId,
    key: string,
    value: unknown,
    summary: string,
  ) =>
    update(
      (d) => {
        const row = d.yadakKesh.groups.find((g) => g.id === id)
        if (row) asRecord(row)[key] = value
      },
      summary,
      SECTION,
    )

  return (
    <Card className="mb-5">
      <GroupTitle>گروه‌های پنج‌گانه نرخ‌نامه</GroupTitle>
      <HelpText>
        نرخ‌نامه انجمن امداد خودرو، خودروها را در پنج گروه دسته‌بندی کرده و هر گروه ورودی
        و نرخ کیلومتری مستقل دارد. این پنج ردیف هرگز به یک «ضریب نوع خودرو» تبدیل
        نمی‌شوند؛ قیمت هر سفارش دقیقاً از ردیف گروهِ همان خودرو خوانده می‌شود.
      </HelpText>

      <div className="mt-4 space-y-4">
        {rules.groups.map((group) => {
          const source = SOURCE_GROUPS.get(group.id)
          const isQuote = group.pricingMode === "quote"
          const vehicleCount = counts[String(group.id)] ?? 0

          return (
            <div
              key={group.id}
              className="rounded-xl border border-slate-200 p-4 dark:border-primary-600"
            >
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="font-display text-base font-bold text-primary-900 dark:text-white">
                  {group.label}
                </span>
                {isQuote ? (
                  <Badge tone="info">توافقی — بدون قیمت خودکار</Badge>
                ) : (
                  <Badge tone="good">فرمولی</Badge>
                )}
                <Badge tone="neutral">{vehicleCount} خودرو در این گروه</Badge>
                {!group.enabled ? <Badge tone="bad">غیرفعال</Badge> : null}
              </div>

              {isQuote ? (
                <p className="mb-3 rounded-lg bg-sky-50 p-3 text-xs leading-6 text-sky-800 dark:bg-primary-800 dark:text-sky-200">
                  در سند، هر دو ستون این گروه (یدک‌کش و کفی) «توافقی» چاپ شده است. سامانه
                  برای این خودروها هیچ عددی نمی‌سازد و مشتری را مستقیم به کارشناس ارجاع
                  می‌دهد. این رفتار عمدی است و فیلد ورودی و کیلومتری برای همین قفل
                  شده‌اند.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {entryField.label}
                    </div>
                    <SmartCell
                      field={entryField}
                      value={group.entryFee}
                      onChange={(v) =>
                        setGroup(group.id, "entryFee", v, `تغییر ورودی ${group.label}`)
                      }
                    />
                    {source ? (
                      <SourceDelta
                        current={group.entryFee}
                        source={source.entryFee}
                        currency={currency}
                        label="ورودی"
                      />
                    ) : null}
                  </div>

                  <div>
                    <div className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {perKmField.label}
                    </div>
                    <SmartCell
                      field={perKmField}
                      value={group.perKm}
                      onChange={(v) =>
                        setGroup(
                          group.id,
                          "perKm",
                          v,
                          `تغییر نرخ کیلومتری ${group.label}`,
                        )
                      }
                    />
                    {source ? (
                      <SourceDelta
                        current={group.perKm}
                        source={source.perKm}
                        currency={currency}
                        label="نرخ کیلومتری"
                      />
                    ) : null}
                  </div>
                </div>
              )}

              {/* ستون «کفی خودروبر» — قیمت کفی و «همراه با کارشناس» در تهران و البرز */}
              {!isQuote && group.flatbed ? (
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/40 p-3 dark:border-primary-600 dark:bg-primary-800/40">
                  <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    ستون «کفی خودروبر» همین گروه
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ["entryFee", "ورودی کفی", entryField],
                        ["perKm", "کیلومتری کفی", perKmField],
                      ] as const
                    ).map(([key, label, field]) => (
                      <div key={key}>
                        <div className="mb-1 text-xs text-slate-500">{label}</div>
                        <SmartCell
                          field={field}
                          value={group.flatbed?.[key] ?? 0}
                          onChange={(v) =>
                            update(
                              (d) => {
                                const g = d.yadakKesh.groups.find(
                                  (x) => x.id === group.id,
                                )
                                if (g?.flatbed) g.flatbed[key] = Number(v) || 0
                              },
                              `تغییر ${label} ${group.label}`,
                              SECTION,
                            )
                          }
                        />
                        {source?.flatbed ? (
                          <SourceDelta
                            current={group.flatbed?.[key] ?? 0}
                            source={source.flatbed[key]}
                            currency={currency}
                            label={label}
                          />
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* ردیف‌های فرعی همان گروه — مانند نیسان وانت بدون یخچال */}
              {group.variants.length > 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-3 dark:border-primary-600">
                  <div className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                    ردیف‌های فرعی این گروه
                  </div>
                  {group.variants.map((variant, vi) => (
                    <div key={variant.id} className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 text-xs text-slate-500">
                          {variant.label} — ورودی
                        </div>
                        <SmartCell
                          field={entryField}
                          value={variant.entryFee}
                          onChange={(v) =>
                            update(
                              (d) => {
                                const g = d.yadakKesh.groups.find(
                                  (x) => x.id === group.id,
                                )
                                if (g?.variants[vi])
                                  g.variants[vi].entryFee = Number(v) || 0
                              },
                              `تغییر ورودی «${variant.label}»`,
                              SECTION,
                            )
                          }
                        />
                      </div>
                      <div>
                        <div className="mb-1 text-xs text-slate-500">
                          {variant.label} — نرخ کیلومتری
                        </div>
                        <SmartCell
                          field={perKmField}
                          value={variant.perKm}
                          onChange={(v) =>
                            update(
                              (d) => {
                                const g = d.yadakKesh.groups.find(
                                  (x) => x.id === group.id,
                                )
                                if (g?.variants[vi]) g.variants[vi].perKm = Number(v) || 0
                              },
                              `تغییر نرخ کیلومتری «${variant.label}»`,
                              SECTION,
                            )
                          }
                        />
                      </div>
                      <p className="sm:col-span-2 text-[11px] leading-6 text-slate-500 dark:text-slate-400">
                        {variant.notes}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* شناسنامه منبع — هرگز با ویرایش مالک پاک نمی‌شود */}
              <details className="mt-3 text-xs leading-6 text-slate-500 dark:text-slate-400">
                <summary className="cursor-pointer font-semibold text-slate-600 dark:text-slate-300">
                  منبع و شناسنامه این ردیف
                </summary>
                <div className="mt-2 space-y-1">
                  <div>سند: {doc.sourceFilename}</div>
                  <div>
                    صفحه {group.provenance.page} — ستون {group.provenance.column}
                  </div>
                  <div>متن چاپ‌شده ورودی: «{group.provenance.printedEntryText}»</div>
                  <div>متن چاپ‌شده کیلومتری: «{group.provenance.printedPerKmText}»</div>
                  <div>تبدیل واحد: {group.provenance.unitConversion}</div>
                  <div>تاریخ اعتبار: {doc.printedEffectiveDate}</div>
                  <div>تاریخ استخراج: {doc.researchDate}</div>
                  <div>سطح اطمینان: {group.provenance.confidence}</div>
                  {group.provenance.ambiguity ? (
                    <div className="text-accent-600">
                      ابهام: {group.provenance.ambiguity}
                    </div>
                  ) : null}
                  <div>خودروهای چاپ‌شده در همان خانه: {group.printedVehicleExamples}</div>
                </div>
              </details>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {notesField.label}
                  </div>
                  <SmartCell
                    field={notesField}
                    value={group.notes}
                    onChange={(v) =>
                      setGroup(group.id, "notes", v, `یادداشت ${group.label}`)
                    }
                  />
                </div>
                <div>
                  <div className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    وضعیت گروه
                  </div>
                  <Switch
                    checked={group.enabled}
                    onChange={(v) =>
                      setGroup(
                        group.id,
                        "enabled",
                        v,
                        `${v ? "فعال" : "غیرفعال"} کردن ${group.label}`,
                      )
                    }
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4">
        <Button
          onClick={() =>
            update(
              (d) => {
                d.yadakKesh.groups = cloneTariffGroups()
              },
              "بازگرداندن گروه‌های نرخ‌نامه به مقادیر سند",
              SECTION,
            )
          }
          title="همه ورودی‌ها و نرخ‌های کیلومتری به اعداد چاپ‌شده در نرخ‌نامه برمی‌گردند"
        >
          بازگرداندن همه گروه‌ها به مقادیر سند
        </Button>
      </div>
    </Card>
  )
}

/* ═════════════════════════════════════���════════════════════════════
   ۲) ویرایشگر شرایط ویژه
   ══════════════════════════════════════════════════════════════════ */

export function YadakConditionsCard({ config, update }: SectionProps) {
  const rules = config.yadakKesh
  const percentField = yadakConditionColumns.find((f) => f.key === "percent")!
  const labelField = yadakConditionColumns.find((f) => f.key === "label")!

  const activeSum = rules.specialConditions
    .filter((c) => c.enabled && c.mode === "percent")
    .reduce((sum, c) => sum + c.percent, 0)

  return (
    <Card className="mb-5">
      <GroupTitle>شرایط ویژه نرخ‌نامه (صفحه ۲)</GroupTitle>
      <HelpText>
        این درصدها فقط روی «ورودی گروه + هزینه مسیر» اعمال می‌شوند — نه روی کارشناسی، نه
        روی پارکینگ، نه روی انتظار. طبق قاعده فعلی «
        {rules.modifierStacking === "sum" ? "جمع ساده" : "فقط بزرگترین"}»، در بدترین حالت
        جمع درصدها{" "}
        {rules.modifierStacking === "sum"
          ? activeSum
          : Math.max(
              0,
              ...rules.specialConditions
                .filter((c) => c.enabled && c.mode === "percent")
                .map((c) => c.percent),
            )}
        ٪ می‌شود و سقف ایمنی {rules.maxCombinedModifierPercent}٪ جلوی انفجار قیمت را
        می‌گیرد.
      </HelpText>

      <div className="mt-4">
        <Table>
          <thead>
            <tr>
              <ColumnHead label={labelField.label} help={labelField.help} />
              <ColumnHead label={percentField.label} help={percentField.help} />
              <ColumnHead
                label="متن چاپ‌شده در سند"
                help="عیناً همان عبارتی که در نرخ‌نامه آمده است."
              />
              <ColumnHead label="وضعیت" help="شرط خاموش در فرم مشتری دیده نمی‌شود." />
            </tr>
          </thead>
          <tbody>
            {rules.specialConditions.map((condition, index) => {
              const sourcePercent = SOURCE_CONDITIONS.get(condition.id)
              const deviates =
                sourcePercent !== undefined && sourcePercent !== condition.percent
              return (
                <tr key={condition.id}>
                  <Td>
                    <SmartCell
                      field={labelField}
                      value={condition.label}
                      onChange={(v) =>
                        update(
                          (d) => {
                            d.yadakKesh.specialConditions[index].label = String(v)
                          },
                          `تغییر عنوان شرط «${condition.label}»`,
                          SECTION,
                        )
                      }
                    />
                  </Td>
                  <Td>
                    {condition.mode === "quote" ? (
                      <div className="space-y-1">
                        <Badge tone="info">توافقی</Badge>
                        <div className="text-[11px] leading-5 text-slate-500">
                          سند برای این ردیف عدد نداده است؛ انتخاب آن سفارش را به استعلام
                          می‌برد.
                        </div>
                      </div>
                    ) : (
                      <>
                        <SmartCell
                          field={percentField}
                          value={condition.percent}
                          onChange={(v) =>
                            update(
                              (d) => {
                                d.yadakKesh.specialConditions[index].percent =
                                  Number(v) || 0
                              },
                              `تغییر درصد «${condition.label}»`,
                              SECTION,
                            )
                          }
                        />
                        {deviates ? (
                          <div className="mt-1 text-[11px] leading-5 text-accent-600">
                            سند: {sourcePercent}٪ — مقدار فعلی شما متفاوت است.
                          </div>
                        ) : (
                          <div className="mt-1 text-[11px] leading-5 text-slate-400">
                            مطابق سند: {sourcePercent}٪
                          </div>
                        )}
                      </>
                    )}
                  </Td>
                  <Td>
                    <div className="max-w-[16rem] whitespace-normal text-xs leading-6 text-slate-600 dark:text-slate-300">
                      «{condition.printedText}»
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        صفحه {condition.page}
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Switch
                      checked={condition.enabled}
                      onChange={(v) =>
                        update(
                          (d) => {
                            d.yadakKesh.specialConditions[index].enabled = v
                          },
                          `${v ? "فعال" : "غیرفعال"} کردن شرط «${condition.label}»`,
                          SECTION,
                        )
                      }
                    />
                  </Td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      </div>

      <div className="mt-4">
        <Button
          onClick={() =>
            update(
              (d) => {
                d.yadakKesh.specialConditions = cloneSpecialConditions()
              },
              "بازگرداندن شرایط ویژه به مقادیر سند",
              SECTION,
            )
          }
        >
          بازگرداندن شرایط ویژه به مقادیر سند
        </Button>
      </div>
    </Card>
  )
}

/* ═══════════════════════════════════════════════════════════
   ۳) ویرایشگر نگاشت خودرو → گروه تعرفه
   ═══════════════════════════════════════════════════════════ */

/** ویرایشگر نام‌های دیگر — افزودن و حذف تک‌به‌تک */
function AliasEditor({
  aliases,
  onAdd,
  onRemove,
}: {
  aliases: string[]
  onAdd: (alias: string) => void
  onRemove: (alias: string) => void
}) {
  const [draft, setDraft] = useState("")

  const commit = () => {
    const value = draft.trim()
    if (!value) return
    onAdd(value)
    setDraft("")
  }

  return (
    <div className="min-w-[13rem] space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {aliases.length === 0 ? (
          <span className="text-[11px] text-slate-400">بدون نام جایگزین</span>
        ) : null}
        {aliases.map((alias) => (
          <button
            key={alias}
            type="button"
            onClick={() => onRemove(alias)}
            title="حذف این نام"
            className="rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:border-danger-600 hover:text-danger-600 dark:border-primary-500 dark:bg-primary-800 dark:text-slate-300"
          >
            {alias} ✕
          </button>
        ))}
      </div>
      <div className="flex gap-1.5">
        <TextInput value={draft} onChange={setDraft} placeholder="نام جدید…" />
        <Button onClick={commit} title="افزودن نام جایگزین">
          +
        </Button>
      </div>
    </div>
  )
}

export function YadakVehicleCatalogCard({ config, update }: SectionProps) {
  const rules = config.yadakKesh
  const [search, setSearch] = useState("")
  const [brandFilter, setBrandFilter] = useState("")
  const [showOnlyReview, setShowOnlyReview] = useState(false)

  const brands = useMemo(() => vehicleBrands(rules.vehicles), [rules.vehicles])
  const counts = countByGroup(rules.vehicles)

  const groupField = yadakVehicleColumns.find((f) => f.key === "tariffGroup")!
  const modelField = yadakVehicleColumns.find((f) => f.key === "model")!
  const brandField = yadakVehicleColumns.find((f) => f.key === "brand")!
  const notesField = yadakVehicleColumns.find((f) => f.key === "notes")!

  const needle = search.trim().toLowerCase()
  const visible = rules.vehicles.filter((v) => {
    if (brandFilter && v.brandId !== brandFilter) return false
    if (showOnlyReview && !v.needsReview && v.tariffGroup !== null) return false
    if (!needle) return true
    const haystack = [v.model, v.brand, ...v.aliases, v.notes].join(" ").toLowerCase()
    return haystack.includes(needle)
  })

  const mutate = (id: string, summary: string, fn: (vehicle: YadakVehicle) => void) =>
    update(
      (d) => {
        const row = d.yadakKesh.vehicles.find((v) => v.id === id)
        if (!row) return
        fn(row)
        row.updatedAt = new Date().toISOString()
      },
      summary,
      SECTION,
    )

  const reviewCount = rules.vehicles.filter(
    (v) => v.needsReview || v.tariffGroup === null,
  ).length

  return (
    <Card className="mb-5">
      <GroupTitle>کاتالوگ خودرو — نگاشت مدل به گروه تعرفه</GroupTitle>
      <HelpText>
        مشتری فقط برند و مدل خودرویش را انتخاب می‌کند؛ گروه تعرفه را همین جدول تعیین
        می‌کند. هیچ قاعده حدسی در کد وجود ندارد: اگر مدلی اینجا گروه نداشته باشد، سامانه
        قیمت خودکار نمی‌دهد و مشتری را به کارشناس ارجاع می‌دهد.
      </HelpText>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder="جستجوی مدل، برند یا نام جایگزین…"
        />
        <select
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-primary-500 dark:bg-primary-800 dark:text-white"
        >
          <option value="">همه برندها ({rules.vehicles.length})</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.label} ({b.count})
            </option>
          ))}
        </select>
        <Button
          tone={showOnlyReview ? "primary" : "ghost"}
          onClick={() => setShowOnlyReview((v) => !v)}
          title="فقط مدل‌هایی که تکلیفشان در سند قطعی نیست"
        >
          نیازمند بررسی ({reviewCount})
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {([1, 2, 3, 4, 5] as const).map((g) => (
          <Badge key={g} tone="neutral">
            {GROUP_NAMES[String(g)]}: {counts[String(g)] ?? 0}
          </Badge>
        ))}
        <Badge tone="warn">بدون گروه: {counts["null"] ?? 0}</Badge>
      </div>

      <div className="mt-4">
        {visible.length === 0 ? (
          <EmptyState text="مدلی با این جستجو پیدا نشد." />
        ) : (
          <Table>
            <thead>
              <tr>
                <ColumnHead label={brandField.label} help={brandField.help} />
                <ColumnHead label={modelField.label} help={modelField.help} />
                <ColumnHead label={groupField.label} help={groupField.help} />
                <ColumnHead
                  label="نام‌های دیگر"
                  help="فقط روی جستجو اثر دارد؛ هرگز از روی شباهت حدس زده نمی‌شود."
                />
                <ColumnHead
                  label="منبع و اطمینان"
                  help="این مدل در کدام خانه نرخ‌نامه دیده شده است."
                />
                <ColumnHead label="وضعیت" help="مدل خاموش در فهرست مشتری دیده نمی‌شود." />
              </tr>
            </thead>
            <tbody>
              {visible.map((vehicle) => (
                <tr key={vehicle.id}>
                  <Td>
                    <div className="min-w-[7rem] text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {vehicle.brand}
                    </div>
                  </Td>
                  <Td>
                    <div className="min-w-[9rem]">
                      <SmartCell
                        field={modelField}
                        value={vehicle.model}
                        onChange={(v) =>
                          mutate(
                            vehicle.id,
                            `تغییر نام مدل «${vehicle.model}»`,
                            (row) => {
                              row.model = String(v)
                            },
                          )
                        }
                      />
                      {vehicle.updatedAt ? (
                        <div className="mt-1 text-[11px] text-slate-400">
                          آخرین تغییر:{" "}
                          {new Date(vehicle.updatedAt).toLocaleDateString("fa-IR")}
                        </div>
                      ) : (
                        <div className="mt-1 text-[11px] text-slate-400">
                          دست‌نخورده — مطابق سند
                        </div>
                      )}
                    </div>
                  </Td>
                  <Td>
                    <div className="min-w-[11rem] space-y-2">
                      <select
                        value={
                          vehicle.tariffGroup === null ? "" : String(vehicle.tariffGroup)
                        }
                        onChange={(e) => {
                          const raw = e.target.value
                          const next =
                            raw === "" ? null : (Number(raw) as YadakTariffGroupId)
                          mutate(
                            vehicle.id,
                            `تغییر گروه تعرفه «${vehicle.model}» به ${
                              next === null ? "بدون گروه" : GROUP_NAMES[String(next)]
                            }`,
                            (row) => {
                              row.tariffGroup = next
                              /* مدل بدون گروه همیشه به کارشناس می‌رود — قانون ۴ کارفرما */
                              if (next === null) row.needsReview = true
                            },
                          )
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-primary-500 dark:bg-primary-800 dark:text-white"
                      >
                        {yadakGroupOptions.map((o) => (
                          <option key={o.value || "none"} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={vehicle.needsReview}
                          disabled={vehicle.tariffGroup === null}
                          onChange={(e) =>
                            mutate(
                              vehicle.id,
                              `${e.target.checked ? "ارجاع" : "لغو ارجاع"} «${vehicle.model}» به کارشناس`,
                              (row) => {
                                row.needsReview = e.target.checked
                              },
                            )
                          }
                        />
                        همیشه به کارشناس ارجاع شود
                      </label>
                      {vehicle.tariffGroup === null ? (
                        <Badge tone="warn">بدون گروه — استعلام</Badge>
                      ) : null}
                    </div>
                  </Td>
                  <Td>
                    <AliasEditor
                      aliases={vehicle.aliases}
                      onAdd={(alias) =>
                        mutate(
                          vehicle.id,
                          `افزودن نام «${alias}» به ${vehicle.model}`,
                          (row) => {
                            if (!row.aliases.includes(alias)) row.aliases.push(alias)
                          },
                        )
                      }
                      onRemove={(alias) =>
                        mutate(
                          vehicle.id,
                          `حذف نام «${alias}» از ${vehicle.model}`,
                          (row) => {
                            row.aliases = row.aliases.filter((a) => a !== alias)
                          },
                        )
                      }
                    />
                  </Td>
                  <Td>
                    <div className="max-w-[15rem] space-y-1 whitespace-normal text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                      <div>{vehicle.source}</div>
                      <Badge
                        tone={
                          vehicle.confidence === "high"
                            ? "good"
                            : vehicle.confidence === "medium"
                              ? "info"
                              : "warn"
                        }
                      >
                        اطمینان:{" "}
                        {vehicle.confidence === "high"
                          ? "بالا"
                          : vehicle.confidence === "medium"
                            ? "متوسط"
                            : "پایین"}
                      </Badge>
                      <div className="pt-1">
                        <SmartCell
                          field={notesField}
                          value={vehicle.notes}
                          onChange={(v) =>
                            mutate(vehicle.id, `یادداشت ${vehicle.model}`, (row) => {
                              row.notes = String(v)
                            })
                          }
                        />
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Switch
                      checked={vehicle.enabled}
                      onChange={(v) =>
                        mutate(
                          vehicle.id,
                          `${v ? "فعال" : "غیرفعال"} کردن مدل ${vehicle.model}`,
                          (row) => {
                            row.enabled = v
                          },
                        )
                      }
                    />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          tone="primary"
          onClick={() => {
            const id = `custom-${Date.now().toString(36)}`
            const brandLabel =
              brands.find((b) => b.id === brandFilter)?.label ?? "سایر برندها"
            update(
              (d) => {
                d.yadakKesh.vehicles.push({
                  id,
                  brandId: brandFilter || "other-import",
                  brand: brandLabel,
                  model: "مدل تازه — نام را ویرایش کنید",
                  aliases: [],
                  tariffGroup: null,
                  variantId: null,
                  confidence: "low",
                  source: "افزوده شده دستی توسط مالک — خارج از نرخ‌نامه",
                  notes:
                    "این مدل در سند چاپ نشده است. تا وقتی گروه انتخاب نکنید، به کارشناس ارجاع می‌شود.",
                  needsReview: true,
                  enabled: true,
                  updatedAt: new Date().toISOString(),
                })
              },
              "افزودن مدل خودروی تازه به کاتالوگ",
              SECTION,
            )
          }}
        >
          + افزودن مدل تازه
        </Button>
        <Button
          onClick={() =>
            update(
              (d) => {
                d.yadakKesh.vehicles = cloneVehicleCatalog()
              },
              "بازگرداندن کاتالوگ خودرو به نگاشت سند",
              SECTION,
            )
          }
          title="همه تغییرات دستی حذف می‌شود و نگاشت به همان چیزی که از نرخ‌نامه خوانده شده برمی‌گردد"
        >
          بازگرداندن کاتالوگ به نگاشت سند
        </Button>
      </div>
    </Card>
  )
}

/* ═══════════════════════════════════════════════════════════
   ۴) شناسنامه سند — سال، تاریخ اعتبار، وضعیت راستی‌آزمایی
   ═══════════════════════════════════════════════════════════ */

export function YadakDocumentCard({ config }: SectionProps) {
  const doc = config.yadakKesh.document
  const conflict = doc.verificationStatus !== "confirmed"

  return (
    <Card className={conflict ? "mb-5 border-accent-300" : "mb-5"}>
      <GroupTitle>سند مرجع نرخ‌نامه</GroupTitle>

      {conflict ? (
        <div className="mb-4 rounded-xl border border-accent-300 bg-accent-100 p-4 text-sm leading-7 text-accent-600">
          <div className="mb-1 flex items-center gap-2 font-bold">
            <Badge tone="warn">سال سند قطعی نیست</Badge>
          </div>
          {doc.verificationNote}
        </div>
      ) : null}

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">
            عنوان چاپ‌شده در سند
          </dt>
          <dd className="leading-7 text-slate-700 dark:text-slate-200">
            {doc.printedTitle}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">نام فایل دریافتی</dt>
          <dd className="leading-7 text-slate-700 dark:text-slate-200">
            {doc.sourceFilename}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">سال درون سند</dt>
          <dd className="leading-7 text-slate-700 dark:text-slate-200">
            {doc.documentYear}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">سال در نام فایل</dt>
          <dd className="leading-7 text-slate-700 dark:text-slate-200">
            {doc.filenameYear}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">تاریخ اعتبار</dt>
          <dd className="leading-7 text-slate-700 dark:text-slate-200">
            {doc.printedEffectiveDate}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">تاریخ استخراج</dt>
          <dd className="leading-7 text-slate-700 dark:text-slate-200">
            {doc.researchDate}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-slate-500 dark:text-slate-400">
            ستون مورد استفاده
          </dt>
          <dd className="leading-7 text-slate-700 dark:text-slate-200">{doc.column}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-slate-500 dark:text-slate-400">واحد اعداد</dt>
          <dd className="leading-7 text-slate-700 dark:text-slate-200">{doc.unitNote}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-slate-500 dark:text-slate-400">
            ستون‌هایی که عمداً برای یدک‌کش استفاده نشده‌اند
          </dt>
          <dd>
            <ul className="mt-1 space-y-1">
              {doc.unusedColumns.map((column) => (
                <li
                  key={column}
                  className="text-xs leading-6 text-slate-500 dark:text-slate-400"
                >
                  • {column}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </Card>
  )
}
