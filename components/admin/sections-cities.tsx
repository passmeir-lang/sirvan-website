"use client"

/**
 * ------------------------------------------------------------------
 * بخش شهرها — جدول تعرفه دستی
 * ------------------------------------------------------------------
 * جستجو، فیلتر استان، ویرایش گروهی، کپی/چسباندن ردیف، ورود و خروج CSV.
 */

import { useMemo, useRef, useState } from "react"
import { cityColumns, sectionIntros } from "@/pricing/admin-schema"
import {
  applyBulkEdit,
  citiesFromCsv,
  citiesToCsv,
  cityKey,
  cityStats,
  listProvinces,
  searchCities,
} from "@/pricing/cities"
import { formatMoney } from "@/pricing/format"
import { downloadTextFile } from "@/pricing/store"
import type { BulkCityEdit } from "@/pricing/cities"
import type { CityTariff } from "@/pricing/types"
import { confidenceLabels } from "@/pricing/types"
import type { SectionProps } from "./shared"
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  MoneyInput,
  NumberInput,
  SearchBox,
  SectionHeader,
  SelectInput,
  SmartCell,
  Stat,
  Switch,
  Table,
  Td,
  TextArea,
  TextInput,
  Th,
} from "./ui"

const asRecord = (value: object): Record<string, unknown> =>
  value as unknown as Record<string, unknown>

const PAGE_SIZE = 40

export function CitiesSection({ config, update, query }: SectionProps) {
  const [localQuery, setLocalQuery] = useState("")
  const [province, setProvince] = useState("")
  const [onlyReview, setOnlyReview] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(0)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState("")
  const [importNote, setImportNote] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const cities = config.cities
  const stats = useMemo(() => cityStats(cities), [cities])
  const provinces = useMemo(() => listProvinces(cities), [cities])

  const effectiveQuery = (localQuery || query).trim()

  const filtered = useMemo(() => {
    let rows = effectiveQuery ? searchCities(cities, effectiveQuery) : cities
    if (province) rows = rows.filter((c) => c.province === province)
    if (onlyReview) rows = rows.filter((c) => c.confidence !== "high")
    return rows
  }, [cities, effectiveQuery, province, onlyReview])

  const maxPage = Math.max(0, Math.ceil(filtered.length / PAGE_SIZE) - 1)
  const safePage = Math.min(page, maxPage)
  const pageRows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  const allOnPageSelected =
    pageRows.length > 0 && pageRows.every((c) => selected.has(cityKey(c)))

  function toggleRow(city: CityTariff) {
    const key = cityKey(city)
    const next = new Set(selected)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setSelected(next)
  }

  function togglePage() {
    const next = new Set(selected)
    if (allOnPageSelected) pageRows.forEach((c) => next.delete(cityKey(c)))
    else pageRows.forEach((c) => next.add(cityKey(c)))
    setSelected(next)
  }

  function exportCsv() {
    downloadTextFile(
      `sirvan-cities-${new Date().toISOString().slice(0, 10)}.csv`,
      citiesToCsv(filtered.length ? filtered : cities),
      "text/csv;charset=utf-8",
    )
  }

  function importCsvText(text: string) {
    const result = citiesFromCsv(text, cities)
    update(
      (d) => {
        d.cities = result.cities
      },
      `ورود CSV شهرها — ${result.added} جدید، ${result.updated} به‌روز`,
      "شهرها",
    )
    setImportNote(
      `${result.added} شهر جدید اضافه شد، ${result.updated} شهر به‌روز شد، ${result.skipped} ردیف رد شد.` +
        (result.errors.length ? ` خطاها: ${result.errors.slice(0, 3).join(" ، ")}` : ""),
    )
  }

  async function copySelected() {
    const rows = cities.filter((c) => selected.has(cityKey(c)))
    if (!rows.length) return
    try {
      await navigator.clipboard.writeText(citiesToCsv(rows))
      setImportNote(`${rows.length} ردیف در حافظه کپی شد. می‌توانید در اکسل بچسبانید.`)
    } catch {
      setImportNote("مرورگر اجازه کپی نداد. از دکمه خروجی CSV استفاده کنید.")
    }
  }

  return (
    <div>
      <SectionHeader
        title="شهرها و جدول تعرفه"
        intro={sectionIntros.cities}
        action={
          <Button
            tone="accent"
            onClick={() =>
              update(
                (d) => {
                  d.cities.unshift({
                    city: "شهر جدید",
                    province: province || "نامشخص",
                    basePrice: 10_000_000,
                    zone: "intercity",
                    enabled: true,
                    confidence: "low",
                    sourceImage: "ورود دستی",
                    lastUpdated: new Date().toISOString().slice(0, 10),
                    coefficient: 1,
                    remoteCoefficient: 1,
                    mountainCoefficient: 1,
                    islandCoefficient: 1,
                  })
                },
                "افزودن شهر جدید",
                "شهرها",
              )
            }
          >
            + شهر جدید
          </Button>
        }
      />

      {/* آمار */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="کل شهرها" value={String(stats.total)} />
        <Stat
          label="فعال"
          value={String(stats.enabled)}
          hint={`${stats.provinces} استان`}
        />
        <Stat
          label="استان تهران / بین‌شهری"
          value={`${stats.tehranProvince} / ${stats.intercity}`}
        />
        <Stat
          label="نیازمند بازبینی"
          value={String(stats.needsReview)}
          hint="از روی عکس تعرفه مطمئن خوانده نشده"
        />
      </div>

      {/* نوار ابزار */}
      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox
            value={localQuery}
            onChange={(v) => {
              setLocalQuery(v)
              setPage(0)
            }}
            placeholder="جستجوی شهر یا استان…"
          />

          <div className="min-w-[11rem]">
            <SelectInput
              value={province}
              onChange={(v) => {
                setProvince(v)
                setPage(0)
              }}
              options={[
                { value: "", label: "همه استان‌ها" },
                ...provinces.map((p) => ({ value: p, label: p })),
              ]}
            />
          </div>

          <Switch
            checked={onlyReview}
            onChange={(v) => {
              setOnlyReview(v)
              setPage(0)
            }}
            labelOn="فقط نیازمند بازبینی"
            labelOff="همه ردیف‌ها"
          />

          <Button onClick={() => setBulkOpen(true)} disabled={selected.size === 0}>
            ویرایش گروهی ({selected.size})
          </Button>
          <Button onClick={copySelected} disabled={selected.size === 0}>
            کپی ردیف‌ها
          </Button>
          <Button onClick={() => setPasteOpen(true)}>چسباندن ردیف</Button>
          <Button onClick={exportCsv}>خروجی CSV</Button>
          <Button onClick={() => fileRef.current?.click()}>ورود CSV</Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const reader = new FileReader()
              reader.onload = () => importCsvText(String(reader.result ?? ""))
              reader.readAsText(file, "utf-8")
              e.target.value = ""
            }}
          />
        </div>

        {importNote ? (
          <p className="mt-3 rounded-xl bg-accent-100 px-3 py-2 text-xs leading-6 text-accent-700">
            {importNote}
          </p>
        ) : null}
      </Card>

      {/* جدول */}
      {filtered.length === 0 ? (
        <EmptyState text="شهری با این فیلتر پیدا نشد." />
      ) : (
        <Card padded={false}>
          <Table>
            <thead>
              <tr>
                <Th>
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={togglePage}
                    aria-label="انتخاب همه‌ی این صفحه"
                  />
                </Th>
                {cityColumns.map((c) => (
                  <Th key={c.key}>
                    <div>{c.label}</div>
                    <div className="mt-0.5 max-w-[13rem] whitespace-normal text-[11px] font-normal leading-5 text-slate-500 dark:text-slate-400">
                      {c.help}
                    </div>
                  </Th>
                ))}
                <Th>اطمینان</Th>
                <Th>حذف</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((city) => {
                const index = cities.indexOf(city)
                const key = cityKey(city)
                return (
                  <tr key={key}>
                    <Td>
                      <input
                        type="checkbox"
                        checked={selected.has(key)}
                        onChange={() => toggleRow(city)}
                        aria-label={`انتخاب ${city.city}`}
                      />
                    </Td>

                    {cityColumns.map((c) => (
                      <Td key={c.key} className="min-w-[9rem]">
                        {c.key === "priceMax" ? (
                          <MoneyInput
                            value={city.priceMax ?? 0}
                            onChange={(v) =>
                              update(
                                (d) => {
                                  d.cities[index].priceMax = v > 0 ? v : undefined
                                },
                                `تغییر سقف بازه «${city.city}»`,
                                "شهرها",
                              )
                            }
                          />
                        ) : (
                          <SmartCell
                            field={c}
                            value={
                              asRecord(city)[c.key] ?? (c.type === "multiplier" ? 1 : "")
                            }
                            onChange={(v) =>
                              update(
                                (d) => {
                                  asRecord(d.cities[index])[c.key] = v
                                },
                                `تغییر «${c.label}» شهر «${city.city}»`,
                                "شهرها",
                              )
                            }
                          />
                        )}
                      </Td>
                    ))}

                    <Td>
                      <Badge
                        tone={
                          city.confidence === "high"
                            ? "good"
                            : city.confidence === "medium"
                              ? "warn"
                              : "bad"
                        }
                      >
                        {confidenceLabels[city.confidence]}
                      </Badge>
                      <div className="mt-1 max-w-[11rem] text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                        {city.sourceImage}
                      </div>
                    </Td>

                    <Td>
                      <Button
                        tone="danger"
                        onClick={() =>
                          update(
                            (d) => {
                              d.cities.splice(index, 1)
                            },
                            `حذف شهر «${city.city}»`,
                            "شهرها",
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

          {/* صفحه‌بندی */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              نمایش {pageRows.length} ردیف از {filtered.length} — صفحه {safePage + 1} از{" "}
              {maxPage + 1}
            </span>
            <div className="flex gap-2">
              <Button
                onClick={() => setPage(Math.max(0, safePage - 1))}
                disabled={safePage === 0}
              >
                صفحه قبل
              </Button>
              <Button
                onClick={() => setPage(Math.min(maxPage, safePage + 1))}
                disabled={safePage >= maxPage}
              >
                صفحه بعد
              </Button>
            </div>
          </div>
        </Card>
      )}

      <BulkEditModal
        open={bulkOpen}
        count={selected.size}
        onClose={() => setBulkOpen(false)}
        onApply={(edit) => {
          update(
            (d) => {
              d.cities = applyBulkEdit(d.cities, selected, edit)
            },
            `ویرایش گروهی ${selected.size} شهر`,
            "شهرها",
          )
          setBulkOpen(false)
          setSelected(new Set())
        }}
      />

      <Modal
        open={pasteOpen}
        title="چسباندن ردیف‌ها از اکسل"
        onClose={() => setPasteOpen(false)}
        footer={
          <>
            <Button onClick={() => setPasteOpen(false)}>انصراف</Button>
            <Button
              tone="accent"
              onClick={() => {
                importCsvText(pasteText)
                setPasteText("")
                setPasteOpen(false)
              }}
            >
              افزودن به جدول
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
          محتوای کپی‌شده از اکسل را اینجا بچسبانید. سطر اول باید عنوان ستون‌ها باشد —
          همان‌طور که در خروجی CSV می‌بینید. شهرهای موجود به‌روز می‌شوند و شهرهای تازه
          اضافه می‌شوند. هیچ شهری حذف نمی‌شود.
        </p>
        <TextArea value={pasteText} onChange={setPasteText} rows={10} />
      </Modal>
    </div>
  )
}

/* ============================================================
   پنجره‌ی ویرایش گروهی
   ============================================================ */

function BulkEditModal({
  open,
  count,
  onClose,
  onApply,
}: {
  open: boolean
  count: number
  onClose: () => void
  onApply: (edit: BulkCityEdit) => void
}) {
  const [adjustPercent, setAdjustPercent] = useState(0)
  const [setPrice, setSetPrice] = useState(0)
  const [coefficient, setCoefficient] = useState(0)
  const [provinceName, setProvinceName] = useState("")
  const [enabled, setEnabled] = useState<"" | "on" | "off">("")

  function apply() {
    const edit: BulkCityEdit = {}
    if (adjustPercent !== 0) edit.adjustPercent = adjustPercent
    if (setPrice > 0) edit.setBasePrice = setPrice
    if (coefficient > 0) edit.setCoefficient = coefficient
    if (provinceName.trim()) edit.setProvince = provinceName.trim()
    if (enabled === "on") edit.setEnabled = true
    if (enabled === "off") edit.setEnabled = false
    onApply(edit)
  }

  return (
    <Modal
      open={open}
      title={`ویرایش گروهی ${count} شهر`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>انصراف</Button>
          <Button tone="accent" onClick={apply}>
            اعمال روی {count} شهر
          </Button>
        </>
      }
    >
      <p className="mb-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
        فقط فیلدهایی که پر کنید تغییر می‌کنند؛ بقیه دست‌نخورده می‌مانند.
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-primary-900 dark:text-white">
            تغییر درصدی قیمت
          </span>
          <NumberInput value={adjustPercent} step={1} onChange={setAdjustPercent} />
          <span className="mt-1.5 block text-xs leading-6 text-slate-500 dark:text-slate-400">
            مثلاً ۱۰ یعنی ۱۰ درصد گران‌تر، و ۱۰- یعنی ۱۰ درصد ارزان‌تر. صفر یعنی بدون
            تغییر.
          </span>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-primary-900 dark:text-white">
            تعیین قیمت ثابت
          </span>
          <MoneyInput value={setPrice} onChange={setSetPrice} />
          <span className="mt-1.5 block text-xs leading-6 text-slate-500 dark:text-slate-400">
            همه‌ی شهرهای انتخاب‌شده دقیقاً این قیمت را می‌گیرند. صفر یعنی بدون تغییر.
          </span>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-primary-900 dark:text-white">
            تعیین ضریب پیش‌فرض
          </span>
          <NumberInput value={coefficient} step={0.05} onChange={setCoefficient} />
          <span className="mt-1.5 block text-xs leading-6 text-slate-500 dark:text-slate-400">
            صفر یعنی دست نزن. ۱ یعنی بدون تغییر قیمت.
          </span>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-primary-900 dark:text-white">
            تغییر استان
          </span>
          <TextInput value={provinceName} onChange={setProvinceName} />
          <span className="mt-1.5 block text-xs leading-6 text-slate-500 dark:text-slate-400">
            خالی بگذارید تا استان تغییر نکند.
          </span>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-primary-900 dark:text-white">
            فعال یا غیرفعال کردن
          </span>
          <SelectInput
            value={enabled}
            onChange={(v) => setEnabled(v as "" | "on" | "off")}
            options={[
              { value: "", label: "بدون تغییر" },
              { value: "on", label: "همه فعال شوند" },
              { value: "off", label: "همه غیرفعال شوند" },
            ]}
          />
        </label>
      </div>

      <p className="mt-4 text-xs leading-6 text-slate-500 dark:text-slate-400">
        نمونه: اگر ۱۰ درصد افزایش بدهید، شهری که {formatMoney(20_000_000)} بوده می‌شود{" "}
        {formatMoney(22_000_000)}.
      </p>
    </Modal>
  )
}
