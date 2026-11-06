"use client"

/**
 * ------------------------------------------------------------------
 * ابزارها: آزمایش قیمت (فرمول‌ساز)، داده بازار، تاریخچه تغییرات
 * ------------------------------------------------------------------
 */

import { useEffect, useMemo, useRef, useState } from "react"
import {
  conditionLabels,
  sectionIntros,
  timingLabels,
  vehicleLabels,
} from "@/pricing/admin-schema"
import { estimate } from "@/pricing/engine"
import { usesYadakEngine } from "@/pricing/yadak"
import { formatMinutes, formatMoney, formatMultiplierAsPercent } from "@/pricing/format"
import type { DiffEntry, VersionMeta } from "@/pricing/kv-schema"
import { fetchVersionDetail } from "@/pricing/remote"
import { downloadTextFile } from "@/pricing/store"
import type {
  ConditionId,
  EstimateRequest,
  TimingId,
  VehicleTypeId,
} from "@/pricing/types"
import {
  applyRecommendations,
  buildMarketReport,
  reportToMarkdown,
} from "@/market/updater"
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
    tripScope: "intercity",
    originCity: "تهران",
    destinationCity: "قم",
    vehicle: "sedan",
    condition: "running",
    timing: "immediate",
    vehicleValue: 800_000_000,
    night: false,
    holiday: false,
    heavyTraffic: false,
    badWeather: false,
    mountainRoad: false,
    selectedAddOns: [],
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

  /*
   * موتور اختصاصی یدک‌کش فقط وقتی فعال می‌شود که سرویس انتخابی همان
   * سرویسی باشد که در بخش «یدک‌کش» تعیین شده است. پس مالک می‌تواند
   * همین‌جا بسنجد که افزودنی دقیقاً یک بار و بدون ضرب شدن اضافه می‌شود.
   */
  const usesYadak = usesYadakEngine(serviceId, config.yadakKesh, req.tripScope)
  const yadakAddOns = config.yadakKesh.addOns.filter((addOn) => addOn.enabled)
  const selectedAddOns = req.selectedAddOns ?? []

  const toggleAddOn = (id: string) => {
    set({
      selectedAddOns: selectedAddOns.includes(id)
        ? selectedAddOns.filter((addOnId) => addOnId !== id)
        : [...selectedAddOns, id],
    })
  }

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

            {usesYadak ? (
              <Labeled label="مدل خودرو (گروه نرخ‌نامه)">
                <SelectInput
                  value={req.vehicleModelId ?? ""}
                  onChange={(v) => set({ vehicleModelId: v || null })}
                  options={[
                    { value: "", label: "— انتخاب نشده —" },
                    ...config.yadakKesh.vehicles
                      .filter((v) => v.enabled)
                      .map((v) => ({
                        value: v.id,
                        label: `${v.brand} ${v.model} — گروه ${v.tariffGroup ?? "؟"}`,
                      })),
                  ]}
                />
              </Labeled>
            ) : null}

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
                /* «داخل شهر» در شبیه‌ساز = داخل تهران تا سقف ۵ میلیونی هم دیده شود */
                onChange={(v) =>
                  set({ intercity: v, tripScope: v ? "intercity" : "tehran-local" })
                }
                labelOn="بین‌شهری"
                labelOff="داخل تهران"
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
                checked={Boolean(req.badWeather)}
                onChange={(v) => set({ badWeather: v })}
                labelOn="برف و باران"
                labelOff="هوای عادی"
              />
              <Switch
                checked={Boolean(req.mountainRoad)}
                onChange={(v) => set({ mountainRoad: v })}
                labelOn="جاده کوهستانی"
                labelOff="جاده عادی"
              />
              {usesYadak
                ? yadakAddOns.map((addOn) => (
                    <Switch
                      key={addOn.id}
                      checked={selectedAddOns.includes(addOn.id)}
                      onChange={() => toggleAddOn(addOn.id)}
                      labelOn={addOn.title}
                      labelOff={`بدون ${addOn.title}`}
                    />
                  ))
                : null}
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
                  label="قیمت مورد انتظار"
                  value={formatMoney(result.expectedPrice)}
                  hint={
                    result.usedYadakEngine
                      ? "موتور اختصاصی یدک‌کش — بدون هیچ ضریب ضربی"
                      : undefined
                  }
                />
                <Stat
                  label="بازه اعلامی به مشتری"
                  value={`${formatMoney(result.minEstimatedPrice)} تا ${formatMoney(result.maxEstimatedPrice)}`}
                  hint={`±${result.rangeBasis.effectivePercent}٪ — بخش متغیر: ${formatMoney(result.rangeBasis.variableAmount)} از ${formatMoney(result.total)}`}
                />
                <Stat
                  label="منبع قیمت"
                  value={result.pricingSourceLabel}
                  hint={
                    result.matchedCity
                      ? `ردیف جدول: ${result.matchedCity.city}`
                      : undefined
                  }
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
                            w.level === "error"
                              ? "bad"
                              : w.level === "warning"
                                ? "warn"
                                : "info"
                          }
                        >
                          {w.level === "error"
                            ? "خطا"
                            : w.level === "warning"
                              ? "هشدار"
                              : "نکته"}
                        </Badge>
                        <span className="text-slate-700 dark:text-slate-200">
                          {w.message}
                        </span>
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
                  {result.minChargeApplied ? (
                    <Badge tone="warn">کف قیمت اعمال شد</Badge>
                  ) : null}
                  {result.maxPriceApplied ? (
                    <Badge tone="warn">سقف قیمت اعمال شد</Badge>
                  ) : null}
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
                          <div className="mt-0.5 max-w-[16rem] text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                            {layer.explain}
                          </div>
                        </Td>
                        <Td className="text-xs text-slate-500 dark:text-slate-400">
                          {layer.sourceValue}
                        </Td>
                        <Td>
                          {layer.factor === 1 ? (
                            <span className="text-slate-500 dark:text-slate-400">—</span>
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
                        <Td className="text-xs text-accent-700">{layer.editableField}</Td>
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
        <p className="text-sm leading-8 text-slate-700 dark:text-slate-200">
          {report.headline}
        </p>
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
                  <Td className="font-semibold text-accent-700">
                    {formatMoney(rec.suggestedValue)}
                  </Td>
                  <Td>
                    {rec.deltaPercent > 0 ? "+" : ""}
                    {Math.round(rec.deltaPercent)}٪
                  </Td>
                  <Td className="max-w-[22rem] text-xs leading-6 text-slate-500 dark:text-slate-400">
                    {rec.rationale}
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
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
              <Button
                onClick={() => setApproved(new Set())}
                disabled={approved.size === 0}
              >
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
   ۳) تاریخچه تغییرات و بازگرداندن نسخه — همه روی سرور
   ============================================================
   تاریخچه دیگر در مرورگر نگهداری نمی‌شود. هر ذخیره یک نسخه روی
   Cloudflare KV می‌سازد و از هر دستگاهی قابل دیدن و بازگرداندن است.
   ============================================================ */

export type ChangelogProps = {
  query: string
  history: VersionMeta[]
  loading: boolean
  /** نسخه‌ی فعالِ فعلی — برای نشان‌دادن «همین الان روی سایت» */
  currentRevision: number
  onRefresh: () => void
  onRestore: (revision: number) => void | Promise<void>
}

export function ChangelogSection({
  query,
  history,
  loading,
  currentRevision,
  onRefresh,
  onRestore,
}: ChangelogProps) {
  const [openRevision, setOpenRevision] = useState<number | null>(null)
  const [diff, setDiff] = useState<DiffEntry[] | null>(null)
  const [diffLoading, setDiffLoading] = useState(false)
  const [diffError, setDiffError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // تازه‌سازی یک‌باره هنگام باز شدن این بخش (بدون وابستگی به هویت تابع)
  const refreshRef = useRef(onRefresh)
  refreshRef.current = onRefresh
  useEffect(() => {
    refreshRef.current()
  }, [])

  const q = query.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      q
        ? history.filter(
            (v) =>
              v.summary.toLowerCase().includes(q) ||
              v.section.toLowerCase().includes(q) ||
              v.by.toLowerCase().includes(q) ||
              String(v.revision).includes(q),
          )
        : history,
    [history, q],
  )

  async function openDiff(revision: number) {
    if (openRevision === revision) {
      setOpenRevision(null)
      return
    }
    setOpenRevision(revision)
    setDiff(null)
    setDiffError(null)
    setDiffLoading(true)
    const result = await fetchVersionDetail(revision)
    setDiffLoading(false)
    if (result.ok) setDiff(result.value.diff)
    else setDiffError(result.error.message)
  }

  async function handleRestore(revision: number) {
    const sure = window.confirm(
      `نسخه‌ی ${revision} دوباره روی سایت بنشیند؟ نسخه‌ی فعلی پاک نمی‌شود و در تاریخچه می‌ماند.`,
    )
    if (!sure) return
    setBusy(true)
    await onRestore(revision)
    setBusy(false)
  }

  return (
    <div>
      <SectionHeader
        title="تاریخچه تغییرات"
        intro={sectionIntros.changelog}
        action={
          <Button onClick={() => onRefresh()} disabled={loading}>
            {loading ? "در حال خواندن…" : "تازه‌سازی"}
          </Button>
        }
      />

      <Card padded={false}>
        <div className="p-5 pb-3">
          <GroupTitle>نسخه‌های ذخیره‌شده روی سرور</GroupTitle>
          <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
            هر بار که ذخیره می‌کنید یک نسخه‌ی کامل نگه داشته می‌شود (تا ۱۰۰ نسخه‌ی آخر).
            روی «جزئیات» بزنید تا دقیقاً ببینید چه چیزی عوض شده است.
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="p-5 pt-0">
            <EmptyState
              text={
                loading
                  ? "در حال خواندن تاریخچه…"
                  : history.length === 0
                    ? "هنوز نسخه‌ای ذخیره نشده است."
                    : "نتیجه‌ای برای این جستجو نبود."
              }
            />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>نسخه</Th>
                <Th>زمان</Th>
                <Th>کاربر</Th>
                <Th>بخش</Th>
                <Th>توضیح</Th>
                <Th>تغییرات</Th>
                <Th>عملیات</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => (
                <>
                  <tr key={v.id}>
                    <Td className="whitespace-nowrap text-xs font-semibold">
                      {v.revision}
                      {v.revision === currentRevision ? (
                        <span className="ms-1">
                          <Badge tone="good">فعال</Badge>
                        </span>
                      ) : null}
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                      {faDateTime(v.at)}
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                      {v.by}
                    </Td>
                    <Td>
                      <Badge tone="info">{v.section}</Badge>
                    </Td>
                    <Td className="text-sm text-primary-900 dark:text-white">
                      {v.summary}
                    </Td>
                    <Td className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                      {v.diffCount} مورد
                    </Td>
                    <Td>
                      <div className="flex gap-1.5">
                        <Button onClick={() => void openDiff(v.revision)}>
                          {openRevision === v.revision ? "بستن" : "جزئیات"}
                        </Button>
                        <Button
                          tone="accent"
                          disabled={busy || v.revision === currentRevision}
                          onClick={() => void handleRestore(v.revision)}
                        >
                          بازگرداندن
                        </Button>
                      </div>
                    </Td>
                  </tr>

                  {openRevision === v.revision ? (
                    <tr key={`${v.id}-diff`}>
                      <Td className="bg-surface/60 dark:bg-primary-950/40">
                        <div className="p-1 text-xs leading-6">
                          {diffLoading ? (
                            "در حال خواندن جزئیات…"
                          ) : diffError ? (
                            <span className="text-danger-600">{diffError}</span>
                          ) : diff && diff.length > 0 ? (
                            <ul className="space-y-1">
                              {diff.map((entry, i) => (
                                <li key={i} className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-primary-900 dark:text-white">
                                    {entry.label}
                                  </span>
                                  <span className="text-slate-500 dark:text-slate-400">{entry.before}</span>
                                  <span aria-hidden>←</span>
                                  <span className="font-semibold text-success-700">
                                    {entry.after}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            "جزئیاتی ثبت نشده است."
                          )}
                        </div>
                      </Td>
                    </tr>
                  ) : null}
                </>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  )
}
