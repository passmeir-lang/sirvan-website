"use client"

import { geoCities, projectToMap, type GeoCity } from "@/lib/geo"

const W = 720
const H = 640

/**
 * طرح ساده‌شده مرز ایران (طول/عرض جغرافیایی) — فقط برای نمایش، نه محاسبه.
 */
export const IRAN_OUTLINE: Array<[number, number]> = [
  [44.8, 39.7],
  [46.1, 38.9],
  [47.9, 39.7],
  [48.3, 38.9],
  [48.9, 38.45],
  [49.1, 37.6],
  [50.1, 37.4],
  [51.5, 36.9],
  [53.0, 36.9],
  [53.9, 36.85],
  [54.8, 37.45],
  [55.5, 38.1],
  [56.3, 38.1],
  [57.2, 38.25],
  [58.2, 37.7],
  [59.3, 37.55],
  [60.3, 36.65],
  [61.1, 36.65],
  [61.3, 35.6],
  [60.5, 34.15],
  [60.9, 33.5],
  [60.55, 33.15],
  [60.85, 32.2],
  [60.85, 31.5],
  [61.7, 31.4],
  [61.8, 30.8],
  [60.9, 29.85],
  [61.9, 28.55],
  [62.75, 28.25],
  [63.2, 27.25],
  [62.8, 27.25],
  [61.85, 26.2],
  [61.6, 25.2],
  [59.5, 25.4],
  [57.8, 25.7],
  [57.3, 25.75],
  [56.8, 27.15],
  [56.2, 27.15],
  [55.7, 26.95],
  [54.9, 26.55],
  [53.7, 26.7],
  [52.7, 27.4],
  [51.5, 27.85],
  [50.65, 29.15],
  [49.55, 30.0],
  [48.9, 30.35],
  [48.55, 29.95],
  [48.0, 30.45],
  [47.7, 31.0],
  [47.35, 32.4],
  [46.1, 33.0],
  [45.4, 33.95],
  [45.65, 34.6],
  [45.4, 35.35],
  [46.15, 35.85],
  [45.4, 36.05],
  [44.8, 37.15],
  [44.2, 37.9],
  [44.4, 38.4],
]

const outlinePoints = IRAN_OUTLINE.map(([lon, lat]) => {
  const p = projectToMap(lon, lat, W, H)
  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
}).join(" ")

function cityPoint(city: GeoCity) {
  return projectToMap(city.lon, city.lat, W, H)
}

export type IranMapProps = {
  originId?: string | null
  destId?: string | null
  /** اگر تعریف شود، شهرها قابل کلیک می‌شوند */
  onSelectCity?: (cityId: string) => void
  className?: string
  /** برچسب نام شهرها (پیش‌فرض: فقط شهرهای اصلی) */
  labels?: "all" | "major" | "none"
}

const MAJOR_LABELS = new Set([
  "tehran",
  "karaj",
  "mashhad",
  "isfahan",
  "shiraz",
  "tabriz",
  "ahvaz",
  "rasht",
  "kerman",
  "bandar-abbas",
  "kish",
  "qom",
])

export function IranMap({
  originId,
  destId,
  onSelectCity,
  className,
  labels = "major",
}: IranMapProps) {
  const origin = geoCities.find((c) => c.id === originId) ?? null
  const dest = geoCities.find((c) => c.id === destId) ?? null

  let routePath: string | null = null
  if (origin && dest && origin.id !== dest.id) {
    const a = cityPoint(origin)
    const b = cityPoint(dest)
    // خم ملایم برای حس مسیر جاده‌ای
    const mx = (a.x + b.x) / 2
    const my = (a.y + b.y) / 2
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.max(Math.hypot(dx, dy), 1)
    const bend = Math.min(len * 0.18, 46)
    const cx = mx - (dy / len) * bend
    const cy = my + (dx / len) * bend
    routePath = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      // با شهرهای قابل انتخاب، نقش img فرزندان دکمه‌ای را از درخت دسترس‌پذیری حذف می‌کند
      role={onSelectCity ? "group" : "img"}
      aria-label="نقشه پوشش خدمات حمل خودرو در ایران"
      className={className}
      style={{ direction: "ltr" }}
    >
      <defs>
        <linearGradient id="iran-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E212A" />
          <stop offset="100%" stopColor="#16181D" />
        </linearGradient>
      </defs>

      <polygon
        points={outlinePoints}
        fill="url(#iran-fill)"
        stroke="#3A3F4E"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />

      {routePath ? (
        <>
          <path
            d={routePath}
            fill="none"
            stroke="#F5A623"
            strokeOpacity={0.25}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d={routePath}
            fill="none"
            stroke="#F5A623"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeDasharray="10 8"
            className="animate-route-dash"
          />
        </>
      ) : null}

      {geoCities.map((city) => {
        const p = cityPoint(city)
        const isOrigin = origin?.id === city.id
        const isDest = dest?.id === city.id
        const active = isOrigin || isDest
        const showLabel =
          labels === "all" || active || (labels === "major" && MAJOR_LABELS.has(city.id))
        const dotFill = isOrigin
          ? "#1B8A5A"
          : isDest
            ? "#F5A623"
            : city.hub
              ? "#DD9110"
              : "#3A3F4E"

        return (
          <g
            key={city.id}
            onClick={onSelectCity ? () => onSelectCity(city.id) : undefined}
            role={onSelectCity ? "button" : undefined}
            aria-label={onSelectCity ? `انتخاب ${city.name}` : undefined}
            tabIndex={onSelectCity ? 0 : undefined}
            onKeyDown={
              onSelectCity
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      onSelectCity(city.id)
                    }
                  }
                : undefined
            }
            style={{ cursor: onSelectCity ? "pointer" : "default" }}
          >
            {active ? (
              <circle
                cx={p.x}
                cy={p.y}
                r={12}
                fill={dotFill}
                fillOpacity={0.2}
                className="animate-map-pulse"
              />
            ) : null}
            <circle
              cx={p.x}
              cy={p.y}
              r={active ? 6.5 : city.hub ? 5 : 4}
              fill={dotFill}
              stroke="#0E0F12"
              strokeWidth={1.5}
            />
            {onSelectCity ? <circle cx={p.x} cy={p.y} r={14} fill="transparent" /> : null}
            {showLabel ? (
              <text
                x={p.x}
                y={p.y - 11}
                textAnchor="middle"
                fontSize={active ? 15 : 12.5}
                fontWeight={active ? 700 : 500}
                fill={active ? "#FDF0D9" : "#8B90A0"}
                style={{ pointerEvents: "none" }}
              >
                {city.name}
              </text>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

export default IranMap
