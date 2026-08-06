"use client"

/**
 * ------------------------------------------------------------------
 * ابزارها: آزمایش قیمت (فرمول‌ساز)، داده بازار، تاریخچه تغییرات
 * ------------------------------------------------------------------
 */

import { useEffect, useMemo, useState } from "react"
import {
  conditionLabels,
  sectionIntros,
  timingLabels,
  vehicleLabels,
} from "@/pricing/admin-schema"
import { estimate } from "@/pricing/engine"
import { formatMinutes, formatMoney, formatMultiplierAsPercent } from "@/pricing/format"
import { downloadTextFile, loadChangeLog, loadVersions, restoreVersion } from "@/pricing/store"
import type {
  ChangeLogEntry,
  ConditionId,
  ConfigVersion,
  EstimateRequest,
  PricingConfig,
  TimingId,
  VehicleTypeId,
} from "@/pricing/types"
import { applyRecommendations, buildMarketReport, reportToMarkdown } from "@/market/updater"
import type { SectionProps } from "./shared"
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GroupTitle,
  MoneyInput,
  NumberInput,
  SectionHeader,
  SelectInput,
  Stat,
  Switch,
  Table,
  Td,
  TextInput,
  Th,
} from "./ui"

function faDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    })
  } catch {
    return iso
  }
}

/* ============================================================
   ۱) آزمایش قیمت — هر عدد از کجا آمده
   ============================================================ */

export function PlaygroundSection({ config }: SectionProps) {
  const [req, setReq] = useState<EstimateRequest>({
    serviceId: "kafi",
    distanceKm: 120,
    intercity: true,
    originCity: "تهران",
    destinationCity: "قم",
    vehicle: "sedan",
    condition: "running",
    timing: "immediate",
    vehicleValue: 800_000_000,
    night: false,
    holiday: false,
    heavyTraffic: false,
    parking: false,
    loading: true,
    cityEntry: false,
    waitingMinutes: 0,
    extraStops: 0,
    manualAdjustment: 0,
  })

  const set = (patch: Partial<EstimateRequest>) => setReq((r) => ({ ...r, ...patch }))

  const serviceId = config.services.some((s) => s.id === req.serviceId)
    ? req.serviceId
    : (config.services[0]?.id ?? "")

  const result = useMemo(
    () => estimate(config, { ...req, serviceId }),
    [config, req, serviceId],
  )

  return (
    <div>
      <SectionHeader title="آزمایش قیمت" intro={sectionIntros.playground} />

      <div className="grid gap-5 xl:grid-cols-[22rem_1fr]">
        {/* فرم ورودی */}
        <Card>
          <GroupTitle>مشخصات سفارش فرضی</GroupTitle>

          <div className="space-y-4">
            <Labeled label="سرویس">
              <SelectInput
                value={serviceId}
                onChange={(v) => set({ serviceId: v })}
                options={config.services.map((s) => ({ value: s.id, label: s.title }))}
              />
            </Labeled>

            <Labeled label="مسافت (کیلومتر)">
              <NumberInput
                value={req.distanceKm}
                min={0}
                onChange={(v) => set({ distanceKm: v })}
              />
            </Labeled>

            <Labeled label="شهر مبدأ">
              <TextInput
                value={req.originCity ?? ""}
                onChange={(v) => set({ originCity: v })}
              />
            </Labeled>

            <Labeled label="شهر مقصد">
              <TextInput
                value={req.destinationCity ?? ""}
                onChange={(v) => set({ destinationCity: v })}
              />
            </Labeled>

            <Labeled label="نوع خودرو">
              <SelectInput
                value={req.vehicle ?? "sedan"}
                onChange={(v) => set({ vehicle: v as VehicleTypeId })}
                options={Object.entries(vehicleLabels).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Labeled>

            <Labeled label="وضعیت خودرو">
              <SelectInput
                value={req.condition ?? "running"}
                onChange={(v) => set({ condition: v as ConditionId })}
                options={Object.entries(conditionLabels).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Labeled>

            <Labeled label="زمان‌بندی">
              <SelectInput
                value={req.timing ?? "immediate"}
                onChange={(v) => set({ timing: v as TimingId })}
                options={Object.entries(timingLabels).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Labeled>

            <Labeled label="ارزش خودرو (مبنای بیمه)">
              <MoneyInput
                value={req.vehicleValue ?? 0}
                onChange={(v) => set({ vehicleValue: v })}
              />
            </Labeled>

            <div className="grid grid-cols-2 gap-2">
              <Switch
                checked={req.intercity}
                onChange={(v) => set({ intercity: v })}
                labelOn="بین‌شهری"
                labelOff="داخل شهر"
              />
              <Switch
                checked={Boolean(req.night)}
                onChange={(v) => set({ night: v })}
                labelOn="شب‌کاری"
                labelOff="روز"
              />
              <Switch
                checked={Boolean(req.holiday)}
                onChange={(v) => set({ holiday: v })}
                labelOn="تعطیل"
                labelOff="روز عادی"
              />
              <Switch
                checked={Boolean(req.heavyTraffic)}
                onChange={(v) => set({ heavyTraffic: v })}
                labelOn="ترافیک سنگین"
                labelOff="ترافیک عادی"
              />
              <Switch
                checked={Boolean(req.parking)}
                onChange={(v) => set({ parking: v })}
                labelOn="پارکینگ"
                labelOff="بدون پارکینگ"
              />
              <Switch
                checked={Boolean(req.loading)}
                onChange={(v) => set({ loading: v })}
                labelOn="بارگیری"
                labelOff="بدون بارگیری"
              />
              <Switch
                checked={Boolean(req.cityEntry)}
                onChange={(v) => set({ cityEntry: v })}
                labelOn="ورودیه تهران"
                labelOff="بدون ورودیه"
              />
            </div>

            <Labeled label="دقیقه معطلی">
              <NumberInput
                value={req.waitingMinutes ?? 0}
                min={0}
                onChange={(v) => set({ waitingMinutes: v })}
              />
            </Labeled>

            <Labeled label="توقف اضافه">
              <NumberInput
                value={req.extraStops ?? 0}
                min={0}
                onChange={(v) => set({ extraStops: v })}
              />
            </Labeled>

            <Labeled label="تعدیل دستی (مثبت یا منفی)">
              <MoneyInput
                value={req.manualAdjustment ?? 0}
                onChange={(v) => set({ manualAdjustment: v })}
              />
            </Labeled>
          </div>
        </Card>

        {/* نتیجه */}
        <div>
          {!result ? (
            <EmptyState text="برای این ترکیب قیمتی محاسبه نشد. سرویس دیگری انتخاب کنید." />
          ) : (
            <>
              <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="مبلغ نهایی" value={formatMoney(result.total)} />
                <Stat
                  label="بازه اعلامی به مشتری"
                  value={`${formatMoney(result.priceLow)} تا ${formatMoney(result.priceHigh)}`}
                />
                <Stat
                  label="منبع قیمت"
                  value={result.pricingSourceLabel}
                  hint={result.matchedCity ? `ردیف جدول: ${result.matchedCity.city}` : undefined}
                />
                <Stat
                  label="زمان سفر / رسیدن"
                  value={`${formatMinutes(result.travelMinutes)} / ${formatMinutes(result.etaMinutes)}`}
                />
              </div>

              {result.warnings.length > 0 ? (
                <Card className="mb-4">
                  <GroupTitle>هشدارها</GroupTitle>
                  <ul className="space-y-2">
                    {result.warnings.map((w, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm leading-7">
                        <Badge
                          tone={
                            w.level === "error" ? "bad" : w.level === "warning" ? "warn" : "info"
                          }
                        >
                          {w.level === "error" ? "خطا" : w.level === "warning" ? "هشدار" : "نکته"}
                        </Badge>
                        <span className="text-slate-700 dark:text-slate-200">{w.message}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ) : null}

              <Card className="mb-4">
                <GroupTitle>فرمول</GroupTitle>
                <p className="mb-3 rounded-xl bg-surface p-3 text-sm leading-8 text-primary-900 dark:bg-primary-800 dark:text-slate-100">
                  {result.formula}
                </p>
                <p className="rounded-xl bg-surface p-3 text-sm leading-8 text-primary-900 dark:bg-primary-800 dark:text-slate-100">
                  {result.formulaWithNumbers}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {result.minChargeApplied ? <Badge tone="warn">کف قیمت اعمال شد</Badge> : null}
                  {result.maxPriceApplied ? <Badge tone="warn">سقف قیمت اعمال شد</Badge> : null}
                  {result.distanceEngineTotal ? (
                    <Badge tone="info">
                      معادل کیلومتری: {formatMoney(result.distanceEngineTotal)}
                    </Badge>
                  ) : null}
                  <Badge>
                    حاصل‌ضرب ضرایب: {formatMultiplierAsPercent(result.totalCoefficient)}
                  </Badge>
                </div>
              </Card>

              <Card padded={false} className="mb-4">
                <div className="p-5 pb-3">
                  <GroupTitle>لایه‌های قیمت — هر عدد از کجا آمده</GroupTitle>
                </div>
                <Table>
                  <thead>
                    <tr>
                      <Th>لایه</Th>
                      <Th>منبع عدد</Th>
                      <Th>ضریب</Th>
                      <Th>اثر روی مبلغ</Th>
                      <Th>جمع تا اینجا</Th>
                      <Th>کجا قابل تغییر است</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.layers.map((layer) => (
                      <tr key={layer.id}>
                        <Td>
                          <div className="font-semibold text-primary-900 dark:text-white">
                            {layer.label}
                          </div>
                          <div className="mt-0.5 max-w-[16rem] text-[11px] leading-5 text-slate-400">
                            {layer.explain}
                          </div>
                        </Td>
                        <Td className="text-xs text-slate-500 dark:text-slate-400">
                          {layer.sourceValue}
                        </Td>
                        <Td>
                          {layer.factor === 1 ? (
                            <span className="text-slate-400">—</span>
                          ) : (
                            <Badge tone={layer.factor > 1 ? "warn" : "good"}>
                              {formatMultiplierAsPercent(layer.factor)}
                            </Badge>
                          )}
                        </Td>
                        <Td
                          className={
                            layer.amount < 0
                              ? "font-semibold text-success-700"
                              : "font-semibold text-primary-900 dark:text-white"
                          }
                        >
                          {formatMoney(layer.amount)}
                        </Td>
                        <Td className="text-slate-600 dark:text-slate-300">
                          {formatMoney(layer.runningTotal)}
                        </Td>
                        <Td className="text-xs text-accent-600">{layer.editableField}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card>

              <Card>
                <GroupTitle>توضیح برای مدیر</GroupTitle>
                <ol className="list-inside list-decimal space-y-1.5 text-sm leading-8 text-slate-700 dark:text-slate-200">
                  {result.explanation.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ol>
                <div className="mt-4">
                  <Button
                    onClick={() =>
                      downloadTextFile(
                        `sirvan-estimate-${Date.now()}.txt`,
                        [
                          result.serviceTitle,
                          result.formulaWithNumbers,
                          "",
                          ...result.explanation,
                        ].join("\n"),
                        "text/plain;charset=utf-8",
                      )
                    }
                  >
                    دانلود این محاسبه
                  </Button>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-primary-900 dark:text-white">
        {label}
      </span>
      {children}
    </label>
  )
}

/* ============================================================
   ۲) داده بازار — پیشنهادهایی که مدیر باید تأیید کند
   ============================================================ */

export function MarketSection({ config, update }: SectionProps) {
  const report = useMemo(() => buildMarketReport(config), [config])
  const [approved, setApproved] = useState<Set<string>>(new Set())

  function toggle(id: string) {
    const next = new Set(approved)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setApproved(next)
  }

  return (
    <div>
      <SectionHeader
        title="داده بازار"
        intro={sectionIntros.market}
        action={
          <Button
            onClick={() =>
              downloadTextFile(
                `sirvan-market-report-${new Date().toISOString().slice(0, 10)}.md`,
                reportToMarkdown(report),
                "text/markdown;charset=utf-8",
              )
            }
          >
            دانلود گزارش
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="هم‌تراز با بازار" value={String(report.alignedCount)} />
        <Stat label="اختلاف جزئی" value={String(report.minorCount)} />
        <Stat label="اختلاف جدی" value={String(report.majorCount)} />
        <Stat label="تاریخ گزارش" value={faDateTime(report.generatedAt)} />
      </div>

      <Card className="mb-4">
        <p className="text-sm leading-8 text-slate-700 dark:text-slate-200">{report.headline}</p>
        <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">
          هیچ عددی خودکار تغییر نمی‌کند. فقط مواردی که تیک بزنید و دکمه‌ی اعمال را بزنید
          اعمال می‌شوند — و همان لحظه در تاریخچه ثبت می‌شوند تا بتوانید برگردانید.
        </p>
      </Card>

      {report.recommendations.length === 0 ? (
        <EmptyState text="پیشنهادی وجود ندارد — قیمت‌های شما با بازار هم‌خوانی دارد." />
      ) : (
        <Card padded={false}>
          <Table>
            <thead>
              <tr>
                <Th>تأیید</Th>
                <Th>مورد</Th>
                <Th>مقدار فعلی شما</Th>
                <Th>پیشنهاد بازار</Th>
                <Th>اختلاف</Th>
                <Th>دلیل</Th>
              </tr>
            </thead>
            <tbody>
              {report.recommendations.map((rec) => (
                <tr key={rec.id}>
                  <Td>
                    <input
                      type="checkbox"
                      checked={approved.has(rec.id)}
                      onChange={() => toggle(rec.id)}
                      aria-label={`تأیید ${rec.label}`}
                    />
                  </Td>
                  <Td>
                    <div className="font-semibold text-primary-900 dark:text-white">
                      {rec.label}
                    </div>
                    <Badge
                      tone={
                        rec.severity === "major"
                          ? "bad"
                          : rec.severity === "minor"
                            ? "warn"
                            : "good"
                      }
                    >
                      {rec.severity === "major"
                        ? "اختلاف جدی"
                        : rec.severity === "minor"
                          ? "اختلاف جزئی"
                          : "هم‌تراز"}
                    </Badge>
                  </Td>
                  <Td>{formatMoney(rec.currentValue)}</Td>
                  <Td className="font-semibold text-accent-600">
                    {formatMoney(rec.suggestedValue)}
                  </Td>
                  <Td>
                    {rec.deltaPercent > 0 ? "+" : ""}
                    {Math.round(rec.deltaPercent)}٪
                  </Td>
                  <Td className="max-w-[22rem] text-xs leading-6 text-slate-500 dark:text-slate-400">
                    {rec.rationale}
                    <div className="mt-1 text-[11px] text-slate-400">
                      {rec.companies} شرکت — {rec.sampleSize} مشاهده
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {approved.size} مورد انتخاب شده
            </span>
            <div className="flex gap-2">
              <Button onClick={() => setApproved(new Set())} disabled={approved.size === 0}>
                پاک کردن انتخاب
              </Button>
              <Button
                tone="accent"
                disabled={approved.size === 0}
                onClick={() => {
                  const ids = Array.from(approved)
                  update(
                    (d) => {
                      const next = applyRecommendations(d, report, ids)
                      d.general = next.general
                      d.services = next.services
                    },
                    `اعمال ${ids.length} پیشنهاد بازار`,
                    "داده بازار",
                  )
                  setApproved(new Set())
                }}
              >
                اعمال موارد تأییدشده
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}

/* ============================================================
   ۳) تاریخچه تغییرات و نسخه‌ها
   ============================================================ */

export type ChangelogProps = {
  query: string
  /** هر بار که چیزی ذخیره شد این عدد عوض می‌شود تا لیست تازه خوانده شود */
  refreshKey: number
  onRestore: (config: PricingConfig) => void
}

export function ChangelogSection({ query, refreshKey, onRestore }: ChangelogProps) {
  const [versions, setVersions] = useState<ConfigVersion[]>([])
  const [log, setLog] = useState<ChangeLogEntry[]>([])

  useEffect(() => {
    setVersions(loadVersions())
    setLog(loadChangeLog())
  }, [refreshKey])

  const q = query.trim().toLowerCase()
  const filteredLog = q
    ? log.filter(
        (e) =>
          e.summary.toLowerCase().includes(q) || e.section.toLowerCase().includes(q),
      )
    : log

  return (
    <div>
      <SectionHeader title="تاریخچه تغییرات" intro={sectionIntros.changelog} />

      <div className="grid gap-5 xl:grid-cols-2">
        <Card padded={false}>
          <div className="p-5 pb-3">
            <GroupTitle>نسخه‌های قابل بازگرداندن</GroupTitle>
            <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
              هر بار که چیزی را تغییر می‌دهید، یک عکس کامل از تنظیمات قبلی نگه داشته می‌شود.
            </p>
          </div>

          {versions.length === 0 ? (
            <div className="p-5 pt-0">
              <EmptyState text="هنوز نسخه‌ای ذخیره نشده است." />
            </div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>زمان</Th>
                  <Th>توضیح</Th>
                  <Th>بازگرداندن</Th>
                </tr>
              </thead>
              <tbody>
                {versions.map((v) => (
                  <tr key={v.id}>
                    <Td className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                      {faDateTime(v.at)}
                    </Td>
                    <Td className="text-sm text-primary-900 dark:text-white">{v.label}</Td>
                    <Td>
                      <Button
                        onClick={() => {
                          const restored = restoreVersion(v.id)
                          if (restored) onRestore(restored)
                        }}
                      >
                        بازگرداندن
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card padded={false}>
          <div className="p-5 pb-3">
            <GroupTitle>دفترچه تغییرات</GroupTitle>
            <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
              جزئیات هر تغییر به ترتیب زمانی — تازه‌ترین در بالا.
            </p>
          </div>

          {filteredLog.length === 0 ? (
            <div className="p-5 pt-0">
              <EmptyState text="تغییری ثبت نشده است." />
            </div>
          ) : (
            <ul className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto dark:divide-primary-700">
              {filteredLog.map((entry) => (
                <li key={entry.id} className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="info">{entry.section}</Badge>
                    <span className="text-sm font-semibold text-primary-900 dark:text-white">
                      {entry.summary}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">{faDateTime(entry.at)}</div>
                  {entry.before || entry.after ? (
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {entry.before ?? "—"} ← {entry.after ?? "—"}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
