"use client"

/**
 * ------------------------------------------------------------------
 * بخش «حمل ویژه — قیمت توافقی» پنل مدیریت
 * ------------------------------------------------------------------
 * ون، مینی‌بوس، کامیونت، آمبولانس، بابکت، مینی‌بیل و لیفتراک.
 *
 * تفاوت بنیادین این بخش با بقیهٔ پنل:
 *   اینجا هیچ فیلد قیمتی وجود ندارد و نباید اضافه شود.
 *   این دسته‌ها وارد موتور محاسبه نمی‌شوند؛ برآوردگر فقط فرم استعلام
 *   را نشان می‌دهد و قیمت تلفنی اعلام می‌شود.
 *
 * همهٔ متن‌ها از همین فرم به Cloudflare KV می‌روند و بلافاصله روی سایت اثر دارند.
 */

import { useState } from "react"
import type { SpecialVehicleCategory } from "@/pricing/special-vehicles"
import { checkSpecialVehicles, sortedSpecialVehicles } from "@/pricing/special-vehicles"
import type { SectionProps } from "./shared"
import { rid } from "./shared"
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FieldRow,
  GroupTitle,
  HelpText,
  SectionHeader,
  Stat,
  Switch,
  TextArea,
  TextInput,
  cx,
} from "./ui"

/** نام بخش در تاریخچهٔ تغییرات */
const SECTION = "حمل ویژه"

/** خطوط متن ↔ آرایه — برای ویرایش «اطلاعات لازم» بدون کامپوننت تازه */
const linesToList = (value: string): string[] =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)

function blankCategory(order: number): SpecialVehicleCategory {
  return {
    id: rid("spv"),
    code: "SPV-NEW",
    title: "دستهٔ تازه",
    description: "توضیح کوتاه این دسته را بنویسید.",
    quoteOnly: true,
    enabled: false,
    order,
    requiredInfo: ["مبدأ و مقصد دقیق"],
    equipmentNote: "",
    notes: "",
  }
}

export function SpecialVehiclesSection({ config, update, query }: SectionProps) {
  const [openId, setOpenId] = useState<string | null>(null)

  const rules = config.specialVehicles
  const all = sortedSpecialVehicles(rules)
  const issues = checkSpecialVehicles(rules)

  const q = query.trim().toLowerCase()
  const filtered = q
    ? all.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q),
      )
    : all

  const activeCount = all.filter((c) => c.enabled).length

  /** تغییر یک دسته */
  const patch = (
    id: string,
    mutate: (draft: SpecialVehicleCategory) => void,
    summary: string,
  ) => {
    update(
      (draft) => {
        const target = draft.specialVehicles.categories.find((c) => c.id === id)
        if (target) mutate(target)
      },
      summary,
      SECTION,
    )
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="حمل ویژه و ماشین‌آلات — قیمت توافقی"
        intro="ون، مینی‌بوس، کامیونت، آمبولانس، بابکت، مینی‌بیل و لیفتراک. برای این دسته‌ها هیچ قیمتی در سایت محاسبه نمی‌شود؛ مشتری فقط فرم استعلام می‌بیند و قیمت را شما تلفنی اعلام می‌کنید."
        action={
          <Button
            tone="accent"
            onClick={() =>
              update(
                (draft) => {
                  const order = (draft.specialVehicles.categories.length + 1) * 10
                  draft.specialVehicles.categories.push(blankCategory(order))
                },
                "افزودن دستهٔ حمل ویژه",
                SECTION,
              )
            }
          >
            + دستهٔ تازه
          </Button>
        }
      />

      {/* کارت وضعیت — مهم‌ترین دو جمله‌ای که مدیر باید ببیند */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="محاسبهٔ خودکار"
          value="غیرفعال"
          hint="موتور قیمت برای این دسته‌ها هیچ عددی تولید نمی‌کند."
        />
        <Stat
          label="نوع قیمت"
          value="توافقی"
          hint="قیمت پس از بررسی کارشناس اعلام می‌شود."
        />
        <Stat
          label="دسته‌های فعال"
          value={`${activeCount} از ${all.length}`}
          hint="فقط دسته‌های فعال در برآوردگر دیده می‌شوند."
        />
      </div>

      {issues.length > 0 ? (
        <Card>
          <GroupTitle>هشدارها</GroupTitle>
          <ul className="space-y-2 text-sm text-danger-600">
            {issues.map((issue) => (
              <li key={issue}>• {issue}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      {/* تنظیمات عمومی بخش */}
      <Card>
        <GroupTitle>متن‌های مشترک</GroupTitle>
        <div className="space-y-4">
          <FieldRow
            label="نمایش بخش حمل ویژه در سایت"
            help="این کلید چه کاری می‌کند؟ کل بخش را روشن یا خاموش می‌کند. روی چه چیزی اثر می‌گذارد؟ اگر خاموش شود، گزینهٔ «حمل ویژه» در برآوردگر و موتور مقایسه دیده نمی‌شود."
          >
            <Switch
              checked={rules.enabled}
              onChange={(v) =>
                update(
                  (draft) => {
                    draft.specialVehicles.enabled = v
                  },
                  v
                    ? "روشن کردن بخش حمل ویژه"
                    : "خاموش کردن بخش حمل ویژه",
                  SECTION,
                )
              }
            />
          </FieldRow>

          <FieldRow
            label="پیام «نیازمند استعلام»"
            help="این متن چه کاری می‌کند؟ دقیقاً جای عدد قیمت به مشتری نشان داده می‌شود. روی چه چیزی اثر می‌گذارد؟ برداشت مشتری از اینکه چرا قیمت آنلاین نمی‌بیند."
          >
            <TextArea
              rows={3}
              value={rules.quoteMessage}
              onChange={(v) =>
                update(
                  (draft) => {
                    draft.specialVehicles.quoteMessage = v
                  },
                  "ویرایش پیام استعلام",
                  SECTION,
                )
              }
            />
          </FieldRow>

          <FieldRow
            label="توضیح درخواست تماس"
            help="این متن چه کاری می‌کند؟ زیر دکمه‌های تماس دیده می‌شود. روی چه چیزی اثر می‌گذارد؟ نرخ ثبت درخواست تماس در ساعاتی که مشتری نمی‌تواند تماس بگیرد."
          >
            <TextArea
              rows={2}
              value={rules.callbackNote}
              onChange={(v) =>
                update(
                  (draft) => {
                    draft.specialVehicles.callbackNote = v
                  },
                  "ویرایش توضیح درخواست تماس",
                  SECTION,
                )
              }
            />
          </FieldRow>

          <div className="grid gap-4 sm:grid-cols-2">
            <FieldRow
              label="متن دکمهٔ تماس"
              help="این متن چه کاری می‌کند؟ روی دکمهٔ تماس نوشته می‌شود. روی چه چیزی اثر می‌گذارد؟ نرخ کلیک تماس در فرم استعلام."
            >
              <TextInput
                value={rules.contactCta}
                onChange={(v) =>
                  update(
                    (draft) => {
                      draft.specialVehicles.contactCta = v
                    },
                    "ویرایش متن دکمهٔ تماس",
                    SECTION,
                  )
                }
              />
            </FieldRow>

            <FieldRow
              label="متن دکمهٔ واتساپ"
              help="این متن چه کاری می‌کند؟ روی دکمهٔ واتساپ نوشته می‌شود. روی چه چیزی اثر می‌گذارد؟ تعداد استعلام‌هایی که با مشخصات کامل می‌رسند."
            >
              <TextInput
                value={rules.whatsappCta}
                onChange={(v) =>
                  update(
                    (draft) => {
                      draft.specialVehicles.whatsappCta = v
                    },
                    "ویرایش متن دکمهٔ واتساپ",
                    SECTION,
                  )
                }
              />
            </FieldRow>
          </div>
        </div>
      </Card>

      {/* دسته‌ها */}
      {filtered.length === 0 ? (
        <EmptyState text="دسته‌ای با این عبارت پیدا نشد." />
      ) : (
        <div className="space-y-3">
          {filtered.map((category) => {
            const open = openId === category.id
            return (
              <Card key={category.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : category.id)}
                  className="flex w-full items-center justify-between gap-3 text-start"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-primary-900 dark:text-white">
                      {category.title}
                    </span>
                    <Badge tone="info">توافقی</Badge>
                    <Badge tone={category.enabled ? "good" : "neutral"}>
                      {category.enabled
                        ? "فعال"
                        : "غیرفعال"}
                    </Badge>
                    <span className="ltr-numbers text-xs text-slate-400">{category.code}</span>
                  </span>
                  <span className={cx("text-slate-400 transition", open && "rotate-180")}>
                    ▾
                  </span>
                </button>

                {open ? (
                  <div className="mt-5 space-y-4 border-t border-slate-200 pt-5 dark:border-primary-600">
                    <FieldRow
                      label="نمایش در سایت"
                      help="این کلید چه کاری می‌کند؟ این دسته را در فرم برآورد نشان می‌دهد یا پنهان می‌کند. روی چه چیزی اثر می‌گذارد؟ فقط دیده‌شدن؛ هیچ قیمتی تغییر نمی‌کند."
                    >
                      <Switch
                        checked={category.enabled}
                        onChange={(v) =>
                          patch(
                            category.id,
                            (d) => {
                              d.enabled = v
                            },
                            `${v ? "فعال" : "غیرفعال"} کردن دستهٔ ${category.title}`,
                          )
                        }
                      />
                    </FieldRow>

                    <FieldRow
                      label="نام قابل نمایش"
                      help="این متن چه کاری می‌کند؟ نامی که مشتری در فهرست می‌بیند. روی چه چیزی اثر می‌گذارد؟ فهم مشتری و متن پیام واتساپ."
                    >
                      <TextInput
                        value={category.title}
                        onChange={(v) =>
                          patch(
                            category.id,
                            (d) => {
                              d.title = v
                            },
                            `ویرایش نام دستهٔ ${category.title}`,
                          )
                        }
                      />
                    </FieldRow>

                    <FieldRow
                      label="توضیح کوتاه"
                      help="این متن چه کاری می‌کند؟ زیر نام دسته در فرم نشان داده می‌شود. روی چه چیزی اثر می‌گذارد؟ اینکه مشتری دستهٔ درست را انتخاب کند."
                    >
                      <TextArea
                        rows={2}
                        value={category.description}
                        onChange={(v) =>
                          patch(
                            category.id,
                            (d) => {
                              d.description = v
                            },
                            `ویرایش توضیح ${category.title}`,
                          )
                        }
                      />
                    </FieldRow>

                    <FieldRow
                      label="اطلاعات لازم برای استعلام (هر خط یک مورد)"
                      help="این فهرست چه کاری می‌کند؟ همین موارد به مشتری نشان داده و در متن واتساپ قرار می‌گیرد. روی چه چیزی اثر می‌گذارد؟ تعداد تماس‌های تکراری برای گرفتن مشخصات."
                    >
                      <TextArea
                        rows={4}
                        value={category.requiredInfo.join("\n")}
                        onChange={(v) =>
                          patch(
                            category.id,
                            (d) => {
                              d.requiredInfo = linesToList(v)
                            },
                            `ویرایش اطلاعات لازم ${category.title}`,
                          )
                        }
                      />
                    </FieldRow>

                    <FieldRow
                      label="یادداشت تجهیزات (قابل نمایش به مشتری)"
                      help="این متن چه کاری می‌کند؟ توضیح می‌دهد چرا این دسته تجهیز خاص می‌خواهد. روی چه چیزی اثر می‌گذارد؟ اعتماد مشتری و کاهش چانه‌زنی قیمت."
                    >
                      <TextArea
                        rows={2}
                        value={category.equipmentNote}
                        onChange={(v) =>
                          patch(
                            category.id,
                            (d) => {
                              d.equipmentNote = v
                            },
                            `ویرایش یادداشت تجهیزات ${category.title}`,
                          )
                        }
                      />
                    </FieldRow>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FieldRow
                        label="کد داخلی دسته"
                        help="این کد چه کاری می‌کند؟ برای هماهنگی دفتری و پیگیری درخواست. روی چه چیزی اثر می‌گذارد؟ فقط متن پیام استعلام؛ مشتری آن را در سایت نمی‌بیند."
                      >
                        <TextInput
                          dir="ltr"
                          value={category.code}
                          onChange={(v) =>
                            patch(
                              category.id,
                              (d) => {
                                d.code = v
                              },
                              `ویرایش کد داخلی ${category.title}`,
                            )
                          }
                        />
                      </FieldRow>

                      <FieldRow
                        label="یادداشت داخلی مدیر"
                        help="این متن چه کاری می‌کند؟ یادداشت شما برای اپراتور. روی چه چیزی اثر می‌گذارد؟ هیچ‌چیز در سایت؛ فقط در همین پنل دیده می‌شود."
                      >
                        <TextInput
                          value={category.notes ?? ""}
                          onChange={(v) =>
                            patch(
                              category.id,
                              (d) => {
                                d.notes = v
                              },
                              `ویرایش یادداشت داخلی ${category.title}`,
                            )
                          }
                        />
                      </FieldRow>
                    </div>

                    <div className="rounded-xl border border-dashed border-slate-300 p-4 dark:border-primary-600">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="warn">
                          محاسبهٔ خودکار: غیرفعال
                        </Badge>
                        <Badge tone="info">نوع قیمت: توافقی</Badge>
                      </div>
                      <HelpText>
                        این دسته عمداً هیچ فیلد قیمتی ندارد. اگر روزی خواستید برای یکی از این
                        دسته‌ها نرخ ثابت تعریف کنید، باید در بخش «سرویس‌ها» یک سرویس واقعی
                        بسازید — نه اینجا. این جدایی جلوی اعلام قیمت غلط را می‌گیرد.
                      </HelpText>
                    </div>

                    <div className="flex justify-end">
                      <Button
                        tone="danger"
                        onClick={() =>
                          update(
                            (draft) => {
                              draft.specialVehicles.categories =
                                draft.specialVehicles.categories.filter(
                                  (c) => c.id !== category.id,
                                )
                            },
                            `حذف دستهٔ ${category.title}`,
                            SECTION,
                          )
                        }
                      >
                        حذف دسته
                      </Button>
                    </div>
                  </div>
                ) : null}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
