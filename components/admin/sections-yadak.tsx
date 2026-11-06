"use client"

/**
 * ------------------------------------------------------------------
 * بخش «یدک‌کش» پنل مدیریت
 * ------------------------------------------------------------------
 * این بخش تنها جایی است که قیمت یدک‌کش تغییر می‌کند.
 * هیچ عددی در کد برنامه هاردکد نشده است: همه از همین فرم به
 * Cloudflare KV می‌رود و بلافاصله روی برآوردگر عمومی اثر می‌گذارد.
 *
 * سه قانون طراحی این صفحه:
 *   ۱) قیمت هر خودرو از گروه تعرفه خودش خوانده می‌شود؛ هیچ ضریب نوع خودرویی وجود ندارد.
 *   ۲) درصدهای شرایط ویژه فقط روی «ورودی گروه + هزینه مسیر» سوار می‌شوند.
 *   ۳) گروه پنجم و مدل ناشناخته هرگز عدد خودکار نمی‌گیرند.
 */

import type { FieldSchema } from "@/pricing/admin-schema"
import {
  YADAK_GROUPS,
  sectionIntros,
  yadakAddOnColumns,
  yadakBandColumns,
  yadakModifierColumns,
  yadakSchema,
  yadakSurchargeColumns,
} from "@/pricing/admin-schema"
import { formatMoney } from "@/pricing/format"
import { checkYadakKesh, yadakStartingPrice } from "@/pricing/yadak"
import {
  YadakConditionsCard,
  YadakDocumentCard,
  YadakTariffGroupsCard,
  YadakVehicleCatalogCard,
} from "./sections-yadak-groups"
import type { SectionProps } from "./shared"
import { rid } from "./shared"
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GroupTitle,
  NumberInput,
  SectionHeader,
  SmartCell,
  SmartField,
  Stat,
  Table,
  Td,
  Th,
} from "./ui"

/** نام بخش در تاریخچه تغییرات */
const SECTION = "یدک‌کش"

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

/** سقف پله مسافت — می‌تواند «به بالا» باشد */
function OpenEndedKmCell({
  value,
  onChange,
  fallback,
}: {
  value: number | null
  onChange: (v: number | null) => void
  fallback: number
}) {
  if (value === null || value === undefined) {
    return (
      <div className="flex items-center gap-2">
        <Badge tone="info">به بالا</Badge>
        <Button onClick={() => onChange(fallback)} title="تعیین سقف مشخص">
          سقف بگذار
        </Button>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2">
      <NumberInput value={value} onChange={(v) => onChange(v)} />
      <Button onClick={() => onChange(null)} title="بدون سقف — تا بی‌نهایت">
        ∞
      </Button>
    </div>
  )
}

export function YadakSection({ config, update, query }: SectionProps) {
  const rules = config.yadakKesh
  const currency = config.general.currency
  const issues = checkYadakKesh(rules)

  const q = query.trim().toLowerCase()
  const matches = (f: FieldSchema) =>
    !q || f.label.toLowerCase().includes(q) || f.help.toLowerCase().includes(q)

  const groups = YADAK_GROUPS.map((group) => ({
    group,
    fields: yadakSchema.filter((f) => f.group === group && matches(f)),
  })).filter((g) => g.fields.length > 0)

  /* ── اعداد خلاصه برای مالک ── */
  const activeModifierPercent = rules.modifiers
    .filter((m) => m.applies)
    .reduce((sum, m) => sum + m.percent, 0)
  const cappedModifierPercent = Math.min(
    activeModifierPercent,
    rules.maxCombinedModifierPercent,
  )
  /*
   * پیش‌تر اینجا «بیشترین اضافه‌بهای نوع خودرو» محاسبه می‌شد. این
   * جدول بازنشسته و صفر شده است، چون نرخ‌نامه تفاوت خودرو را در
   * گروه تعرفه می‌بیند، نه در افزودنی جداگانه. نمایش عدد صفر
   * فقط مالک را گمراه می‌کرد؛ پس به جایش وضعیت واقعی نرخ‌نامه.
   */
  const formulaGroups = rules.groups.filter(
    (g) => g.enabled && g.pricingMode === "formula",
  ).length
  const quoteGroups = rules.groups.filter(
    (g) => g.enabled && g.pricingMode === "quote",
  ).length
  const mappedVehicles = rules.vehicles.filter(
    (v) => v.enabled && v.tariffGroup != null && !v.needsReview,
  ).length
  const reviewVehicles = rules.vehicles.filter(
    (v) => v.enabled && (v.needsReview || v.tariffGroup == null),
  ).length
  const inspection = rules.addOns.find((a) => a.id === "expert-inspection")

  return (
    <div>
      <SectionHeader title="یدک‌کش (نیسان جرثقیل)" intro={sectionIntros.yadak} />

      {/* ─── ۱) وضعیت فعلی و هشدارها ─── */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="کمترین قیمت ممکن"
          value={formatMoney(yadakStartingPrice(rules), currency)}
          hint="همین عدد در صفحات سرویس به عنوان «از … تومان» دیده می‌شود"
        />
        <Stat
          label="گروه‌های تعرفه نرخ‌نامه"
          value={`${formulaGroups} گروه فرمولی + ${quoteGroups} توافقی`}
          hint={`${mappedVehicles} مدل نقشه‌برداری‌شده، ${reviewVehicles} مدل نیازمند بررسی`}
        />
        <Stat
          label="جمع درصد شرایط مجاز"
          value={`${activeModifierPercent}٪`}
          hint={
            activeModifierPercent > rules.maxCombinedModifierPercent
              ? `در بدترین حالت به ${cappedModifierPercent}٪ محدود می‌شود`
              : "جمع درصدها زیر سقف است"
          }
        />
        <Stat
          label="کارشناسی خودرو"
          value={inspection ? formatMoney(inspection.amount, currency) : "تعریف نشده"}
          hint="افزودنی اختیاری و مستقل — نه هزینه حمل"
        />
      </div>

      {issues.length > 0 ? (
        <Card className="mb-5 border-accent-300">
          <GroupTitle>نکاتی که باید ببینید</GroupTitle>
          <ul className="space-y-2">
            {issues.map((issue) => (
              <li key={issue} className="flex items-start gap-2 text-sm leading-7">
                <Badge tone="warn">بررسی</Badge>
                <span className="text-slate-700 dark:text-slate-200">{issue}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {/* ─── ۲) سند مرجع، گروه‌ها، کاتالوگ خودرو و شرایط ویژه ─── */}
      <YadakDocumentCard config={config} update={update} query={query} />
      <YadakTariffGroupsCard config={config} update={update} query={query} />
      <YadakVehicleCatalogCard config={config} update={update} query={query} />
      <YadakConditionsCard config={config} update={update} query={query} />

      {/* ─── ۳) فرمول زنده ─── */}
      <Card className="mb-5">
        <GroupTitle>قیمت یدک‌کش چطور ساخته می‌شود؟</GroupTitle>
        <p className="text-sm leading-8 text-slate-600 dark:text-slate-300">
          ۱) مشتری برند و مدل خودرو را انتخاب می‌کند ← ۲) سامانه گروه تعرفه را از کاتالوگ
          بالا پیدا می‌کند ← ۳) ورودی همان گروه + (مسافت واقعی مسیر × نرخ کیلومتری همان
          گروه) ← ۴) درصد شرایط ویژه فقط روی همین دو ← ۵) خدمات عملیاتی مانند پارکینگ و
          انتظار − تخفیف رزرو ← ۶) در آخر افزودنی‌های اختیاری مانند کارشناسی خودرو فقط یک
          بار اضافه می‌شوند.
        </p>
        <p className="mt-3 text-sm leading-8 text-slate-600 dark:text-slate-300">
          چرا این ترتیب مهم است؟ چون هیچ درصدی روی کارشناسی و خدمات عملیاتی سوار نمی‌شود و
          هیچ ضریب نوع خودرویی روی ورودی گروه سوار نمی‌شود. هر مبلغ در فاکتور مشتری به یک
          ردیف مشخص نرخ‌نامه قابل ردگیری است.
        </p>
      </Card>

      {/* ─── ۳) فیلدهای عددی گروه‌بندی‌شده ─── */}
      {groups.length === 0 ? <EmptyState text="تنطیمی با این جستجو پیدا نشد." /> : null}
      {groups.map(({ group, fields }) => (
        <Card key={group} className="mb-5">
          <GroupTitle>{group}</GroupTitle>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {fields.map((f) => (
              <SmartField
                key={f.key}
                field={f}
                value={asRecord(rules)[f.key]}
                onChange={(v) =>
                  update(
                    (d) => {
                      asRecord(d.yadakKesh)[f.key] = v
                    },
                    `تغییر «${f.label}» در یدک‌کش`,
                    SECTION,
                  )
                }
              />
            ))}
          </div>
        </Card>
      ))}

      {/* ─── ۴) اضافه‌بهای نوع خودرو ─── */}
      <SectionHeader
        title="اضافه‌بهای نوع خودرو"
        intro="این اعداد مبلغ ثابت‌اند، نه ضریب. خودروی لوکس فقط همین مبلغ را به فاکتور اضافه می‌کند — چه مسیر ۵ کیلومتر باشد و چه ۱۰۰ کیلومتر. ردیف‌ها ثابت‌اند چون شناسه آن‌ها باید با فهرست خودروهای فرم برآورد یکی باشد."
      />
      <Card padded={false} className="mb-5">
        <Table>
          <thead>
            <tr>
              <Th>شناسه</Th>
              {yadakSurchargeColumns.map((c) => (
                <ColumnHead key={c.key} field={c} />
              ))}
              <Th>وضعیت سقف</Th>
            </tr>
          </thead>
          <tbody>
            {rules.vehicleSurcharges.map((row, i) => (
              <tr key={row.id}>
                <Td>
                  <code className="text-xs text-slate-500">{row.id}</code>
                </Td>
                {yadakSurchargeColumns.map((c) => (
                  <Td key={c.key} className="min-w-[10rem]">
                    <SmartCell
                      field={c}
                      value={asRecord(row)[c.key]}
                      onChange={(v) =>
                        update(
                          (d) => {
                            asRecord(d.yadakKesh.vehicleSurcharges[i])[c.key] = v
                          },
                          `تغییر «${c.label}» خودروی «${row.label}» در یدک‌کش`,
                          SECTION,
                        )
                      }
                    />
                  </Td>
                ))}
                <Td>
                  {row.amount > rules.maxVehicleSurcharge ? (
                    <Badge tone="bad">بالاتر از سقف — محدود می‌شود</Badge>
                  ) : (
                    <Badge tone="good">زیر سقف</Badge>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      {/* ─── ۵) اضافه‌بهای وضعیت خودرو ─── */}
      <SectionHeader
        title="اضافه‌بهای وضعیت خودرو"
        intro="سختی واقعی عملیات را قیمت‌گذاری می‌کند: خودروی بدون چرخ یا قفل‌شده به دالی و مهار بیشتری نیاز دارد. این مبلغ‌ها هم ثابت و سقف‌دارند."
      />
      <Card padded={false} className="mb-5">
        <Table>
          <thead>
            <tr>
              <Th>شناسه</Th>
              {yadakSurchargeColumns.map((c) => (
                <ColumnHead key={c.key} field={c} />
              ))}
              <Th>وضعیت سقف</Th>
            </tr>
          </thead>
          <tbody>
            {rules.conditionSurcharges.map((row, i) => (
              <tr key={row.id}>
                <Td>
                  <code className="text-xs text-slate-500">{row.id}</code>
                </Td>
                {yadakSurchargeColumns.map((c) => (
                  <Td key={c.key} className="min-w-[10rem]">
                    <SmartCell
                      field={c}
                      value={asRecord(row)[c.key]}
                      onChange={(v) =>
                        update(
                          (d) => {
                            asRecord(d.yadakKesh.conditionSurcharges[i])[c.key] = v
                          },
                          `تغییر «${c.label}» وضعیت «${row.label}» در یدک‌کش`,
                          SECTION,
                        )
                      }
                    />
                  </Td>
                ))}
                <Td>
                  {row.amount > rules.maxConditionSurcharge ? (
                    <Badge tone="bad">بالاتر از سقف — محدود می‌شود</Badge>
                  ) : (
                    <Badge tone="good">زیر سقف</Badge>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      {/* ─── ۶) درصدهای شرایط خاص ─── */}
      <SectionHeader
        title="درصدهای شرایط خاص"
        intro="این درصدها فقط روی «ورودی + هزینه مسیر» حساب می‌شوند، با هم جمع می‌شوند و هرگز در هم ضرب نمی‌شوند. اگر جمعشان از سقف عبور کند، موتور خودش محدودش می‌کند."
      />
      <Card padded={false} className="mb-5">
        <Table>
          <thead>
            <tr>
              <Th>شناسه</Th>
              {yadakModifierColumns.map((c) => (
                <ColumnHead key={c.key} field={c} />
              ))}
            </tr>
          </thead>
          <tbody>
            {rules.modifiers.map((row, i) => (
              <tr key={row.id}>
                <Td>
                  <code className="text-xs text-slate-500">{row.id}</code>
                </Td>
                {yadakModifierColumns.map((c) => (
                  <Td key={c.key} className="min-w-[10rem]">
                    <SmartCell
                      field={c}
                      value={asRecord(row)[c.key]}
                      onChange={(v) =>
                        update(
                          (d) => {
                            asRecord(d.yadakKesh.modifiers[i])[c.key] = v
                          },
                          `تغییر «${c.label}» شرط «${row.label}» در یدک‌کش`,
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
      </Card>

      {/* ─── ۷) پله‌های مسافت ─── */}
      <SectionHeader
        title="پله‌های مسافت یدک‌کش (اختیاری)"
        intro="اگر این جدول خالی باشد — که مطابق برگه تعرفه وضعیت درست همین است — نرخ یکنواخت هر کیلومتر اعمال می‌شود و قیمت کاملاً خطی می‌ماند. پله فقط وقتی بسازید که بخواهید مسیرهای بلند ارزان‌تر شوند."
        action={
          <Button
            tone="accent"
            onClick={() =>
              update(
                (d) => {
                  const bands = d.yadakKesh.distanceBands
                  const last = bands[bands.length - 1]
                  const from = last ? (last.toKm ?? last.fromKm + 20) : 0
                  bands.push({
                    fromKm: from,
                    toKm: null,
                    perKm: d.yadakKesh.perKm,
                    label: "پله جدید",
                    enabled: true,
                  })
                },
                "افزودن پله مسافت یدک‌کش",
                SECTION,
              )
            }
          >
            + افزودن پله
          </Button>
        }
      />
      <Card padded={false} className="mb-5">
        {rules.distanceBands.length === 0 ? (
          <div className="p-5">
            <EmptyState text="هیچ پله‌ای تعریف نشده — نرخ یکنواخت هر کیلومتر اعمال می‌شود." />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                {yadakBandColumns.map((c) => (
                  <ColumnHead key={c.key} field={c} />
                ))}
                <Th>حذف</Th>
              </tr>
            </thead>
            <tbody>
              {rules.distanceBands.map((band, i) => (
                <tr key={`${band.label}-${i}`}>
                  {yadakBandColumns.map((c) => (
                    <Td key={c.key} className="min-w-[10rem]">
                      {c.key === "toKm" ? (
                        <OpenEndedKmCell
                          fallback={band.fromKm + 20}
                          value={band.toKm}
                          onChange={(v) =>
                            update(
                              (d) => {
                                d.yadakKesh.distanceBands[i].toKm = v
                              },
                              `تغییر سقف پله «${band.label}» در یدک‌کش`,
                              SECTION,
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
                                asRecord(d.yadakKesh.distanceBands[i])[c.key] = v
                              },
                              `تغییر «${c.label}» پله «${band.label}» در یدک‌کش`,
                              SECTION,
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
                            d.yadakKesh.distanceBands.splice(i, 1)
                          },
                          `حذف پله «${band.label}» در یدک‌کش`,
                          SECTION,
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
        )}
      </Card>

      {/* ─── ۸) افزودنی‌های اختیاری ─── */}
      <SectionHeader
        title="افزودنی‌های اختیاری (کارشناسی خودرو و …)"
        intro="این مبالغ خدمات جداگانه‌اند، نه بخشی از هزینه حمل. در فاکتور در ردیف جداگانه نمایش داده می‌شوند، دقیقاً یک بار اضافه می‌شوند و هیچ درصد یا ضریبی رویشان اعمال نمی‌شود."
        action={
          <Button
            tone="accent"
            onClick={() =>
              update(
                (d) => {
                  d.yadakKesh.addOns.push({
                    id: rid("addon"),
                    title: "خدمت جدید",
                    description: "توضیح این خدمت را برای مشتری بنویسید.",
                    amount: 0,
                    defaultSelected: false,
                    enabled: true,
                    source: "سیاست داخلی شرکت",
                    confidence: "low",
                  })
                },
                "افزودن خدمت اختیاری یدک‌کش",
                SECTION,
              )
            }
          >
            + افزودن خدمت
          </Button>
        }
      />
      <Card padded={false}>
        <Table>
          <thead>
            <tr>
              <Th>شناسه</Th>
              {yadakAddOnColumns.map((c) => (
                <ColumnHead key={c.key} field={c} />
              ))}
              <Th>حذف</Th>
            </tr>
          </thead>
          <tbody>
            {rules.addOns.map((row, i) => (
              <tr key={row.id}>
                <Td>
                  <code className="text-xs text-slate-500">{row.id}</code>
                </Td>
                {yadakAddOnColumns.map((c) => (
                  <Td key={c.key} className="min-w-[10rem]">
                    <SmartCell
                      field={c}
                      value={asRecord(row)[c.key]}
                      onChange={(v) =>
                        update(
                          (d) => {
                            asRecord(d.yadakKesh.addOns[i])[c.key] = v
                          },
                          `تغییر «${c.label}» خدمت «${row.title}» در یدک‌کش`,
                          SECTION,
                        )
                      }
                    />
                  </Td>
                ))}
                <Td>
                  <Button
                    tone="danger"
                    onClick={() =>
                      update(
                        (d) => {
                          d.yadakKesh.addOns.splice(i, 1)
                        },
                        `حذف خدمت «${row.title}» در یدک‌کش`,
                        SECTION,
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
        یادآوری: مبلغ کارشناسی خودرو همین جا ویرایش می‌شود و در کد برنامه جایی نوشته نشده
        است. پس از ذخیره، مقدار جدید بلافاصله در برآوردگر عمومی دیده می‌شود.
      </p>
    </div>
  )
}
