"use client"

import { useEffect, useRef, useState } from "react"
import { Minus, Plus, Maximize2 } from "lucide-react"

import { geoCities, projectToMap, unprojectFromMap } from "@/lib/geo"
import type { LocationPoint } from "@/lib/locations"
import type { RouteGeometry } from "@/lib/routing"
import { IRAN_OUTLINE } from "./IranMap"

const W = 720
const H = 640
const MIN_VIEW = 56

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
  "kish",
])

type View = { x: number; y: number; w: number; h: number }

const FULL_VIEW: View = { x: 0, y: 0, w: W, h: H }

export type RouteMapProps = {
  origin?: LocationPoint | null
  destination?: LocationPoint | null
  /** مسیر واقعی [lon,lat][] — در صورت نبود، منحنی نمادین رسم می‌شود */
  geometry?: RouteGeometry | null
  /** وقتی فعال باشد، لمس روی نقشه پین می‌اندازد */
  pinMode?: "origin" | "destination" | null
  onDropPin?: (lat: number, lon: number) => void
  className?: string
}

/**
 * نقشه تعاملی مسیر — بزرگنمایی، جابه‌جایی، انداختن پین و نمایش مسیر رانندگی واقعی.
 * کاملاً استاتیک (SVG) — بدون وابستگی به کتابخانه نقشه یا کلید API.
 */
export function RouteMap({
  origin,
  destination,
  geometry,
  pinMode,
  onDropPin,
  className,
}: RouteMapProps) {
  const [view, setView] = useState<View>(FULL_VIEW)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const drag = useRef<{
    startX: number
    startY: number
    viewX: number
    viewY: number
    moved: boolean
    active: boolean
  }>({ startX: 0, startY: 0, viewX: 0, viewY: 0, moved: false, active: false })

  const o = origin ? projectToMap(origin.lon, origin.lat, W, H) : null
  const d = destination ? projectToMap(destination.lon, destination.lat, W, H) : null

  // برازش خودکار نما روی مبدأ/مقصد
  useEffect(() => {
    const pts: Array<{ x: number; y: number }> = []
    if (origin) pts.push(projectToMap(origin.lon, origin.lat, W, H))
    if (destination) pts.push(projectToMap(destination.lon, destination.lat, W, H))
    if (pts.length === 0) {
      setView(FULL_VIEW)
      return
    }
    const xs = pts.map((p) => p.x)
    const ys = pts.map((p) => p.y)
    const minX = Math.min(...xs)
    const maxX = Math.max(...xs)
    const minY = Math.min(...ys)
    const maxY = Math.max(...ys)
    const span = Math.max(maxX - minX, ((maxY - minY) * W) / H, 90) * 2.1
    const w = Math.min(Math.max(span, MIN_VIEW), W)
    const h = (w * H) / W
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    setView({
      x: Math.min(Math.max(cx - w / 2, -w * 0.15), W - w * 0.85),
      y: Math.min(Math.max(cy - h / 2, -h * 0.15), H - h * 0.85),
      w,
      h,
    })
  }, [origin, destination])

  function zoom(factor: number) {
    setView((v) => {
      const w = Math.min(Math.max(v.w * factor, MIN_VIEW), W)
      const h = (w * H) / W
      const cx = v.x + v.w / 2
      const cy = v.y + v.h / 2
      return { x: cx - w / 2, y: cy - h / 2, w, h }
    })
  }

  function clientToMap(clientX: number, clientY: number): { x: number; y: number } {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: view.x + ((clientX - rect.left) / rect.width) * view.w,
      y: view.y + ((clientY - rect.top) / rect.height) * view.h,
    }
  }

  const s = view.w / W // مقیاس — اندازه عناصر روی صفحه ثابت می‌ماند

  const outlinePoints = IRAN_OUTLINE.map(([lon, lat]) => {
    const p = projectToMap(lon, lat, W, H)
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
  }).join(" ")

  const routePoints =
    geometry && geometry.length > 1
      ? geometry
          .map(([lon, lat]) => {
            const p = projectToMap(lon, lat, W, H)
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
          })
          .join(" ")
      : null

  const curvePath =
    !routePoints && o && d
      ? `M ${o.x} ${o.y} Q ${(o.x + d.x) / 2} ${Math.min(o.y, d.y) - 40 * s} ${d.x} ${d.y}`
      : null

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-primary-700 bg-primary-900 ${className ?? ""}`}
    >
      <svg
        ref={svgRef}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        className="block h-auto w-full select-none"
        style={{ touchAction: "none", cursor: pinMode ? "crosshair" : "grab" }}
        role="img"
        aria-label="نقشه مسیر حمل خودرو"
        onPointerDown={(e) => {
          drag.current = {
            startX: e.clientX,
            startY: e.clientY,
            viewX: view.x,
            viewY: view.y,
            moved: false,
            active: true,
          }
          ;(
            e.currentTarget as Element & { setPointerCapture?: (id: number) => void }
          ).setPointerCapture?.((e as unknown as { pointerId: number }).pointerId)
        }}
        onPointerMove={(e) => {
          if (!drag.current.active) return
          const rect = svgRef.current?.getBoundingClientRect()
          if (!rect) return
          const dx = e.clientX - drag.current.startX
          const dy = e.clientY - drag.current.startY
          if (Math.abs(dx) + Math.abs(dy) > 6) drag.current.moved = true
          if (drag.current.moved) {
            setView((v) => ({
              ...v,
              x: drag.current.viewX - (dx / rect.width) * v.w,
              y: drag.current.viewY - (dy / rect.height) * v.h,
            }))
          }
        }}
        onPointerUp={(e) => {
          const wasTap = drag.current.active && !drag.current.moved
          drag.current.active = false
          if (wasTap && pinMode && onDropPin) {
            const m = clientToMap(e.clientX, e.clientY)
            const geo = unprojectFromMap(m.x, m.y, W, H)
            onDropPin(geo.lat, geo.lon)
          }
        }}
        onWheel={(e) => {
          e.preventDefault()
          zoom(e.deltaY > 0 ? 1.25 : 0.8)
        }}
        onDoubleClick={() => zoom(0.6)}
      >
        <defs>
          <linearGradient id="route-iran-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E212A" />
            <stop offset="100%" stopColor="#16181D" />
          </linearGradient>
        </defs>

        <polygon
          points={outlinePoints}
          fill="url(#route-iran-fill)"
          stroke="#2A2E3A"
          strokeWidth={2 * s}
        />

        {/* شهرها */}
        {geoCities.map((c) => {
          const p = projectToMap(c.lon, c.lat, W, H)
          const isMajor = MAJOR_LABELS.has(c.id)
          return (
            <g key={c.id}>
              <circle
                cx={p.x}
                cy={p.y}
                r={(c.hub ? 5 : 3.4) * s}
                fill={c.hub ? "#DD9110" : "#3A3F4E"}
                stroke="#0E0F12"
                strokeWidth={1.2 * s}
              />
              {isMajor ? (
                <text
                  x={p.x}
                  y={p.y - 9 * s}
                  textAnchor="middle"
                  fontSize={13 * s}
                  fontWeight={700}
                  fill="#8B90A0"
                >
                  {c.name}
                </text>
              ) : null}
            </g>
          )
        })}

        {/* مسیر */}
        {routePoints ? (
          <polyline
            points={routePoints}
            fill="none"
            stroke="#F5A623"
            strokeWidth={3.5 * s}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${10 * s} ${7 * s}`}
            className="animate-route-dash"
          />
        ) : curvePath ? (
          <path
            d={curvePath}
            fill="none"
            stroke="#F5A623"
            strokeWidth={3.5 * s}
            strokeLinecap="round"
            strokeDasharray={`${10 * s} ${7 * s}`}
            className="animate-route-dash"
          />
        ) : null}

        {/* مبدأ */}
        {o ? (
          <g>
            <circle
              cx={o.x}
              cy={o.y}
              r={14 * s}
              fill="#1B8A5A"
              opacity={0.25}
              className="animate-map-pulse"
            />
            <circle
              cx={o.x}
              cy={o.y}
              r={7 * s}
              fill="#1B8A5A"
              stroke="#E4F3EC"
              strokeWidth={2.2 * s}
            />
            {origin ? (
              <text
                x={o.x}
                y={o.y - 14 * s}
                textAnchor="middle"
                fontSize={13.5 * s}
                fontWeight={800}
                fill="#E4F3EC"
              >
                {origin.name}
              </text>
            ) : null}
          </g>
        ) : null}

        {/* مقصد */}
        {d ? (
          <g>
            <circle
              cx={d.x}
              cy={d.y}
              r={14 * s}
              fill="#F5A623"
              opacity={0.25}
              className="animate-map-pulse"
            />
            <circle
              cx={d.x}
              cy={d.y}
              r={7 * s}
              fill="#F5A623"
              stroke="#FDF0D9"
              strokeWidth={2.2 * s}
            />
            {destination ? (
              <text
                x={d.x}
                y={d.y - 14 * s}
                textAnchor="middle"
                fontSize={13.5 * s}
                fontWeight={800}
                fill="#FDF0D9"
              >
                {destination.name}
              </text>
            ) : null}
          </g>
        ) : null}
      </svg>

      {/* کنترل بزرگنمایی */}
      <div className="absolute left-3 top-3 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => zoom(0.7)}
          aria-label="بزرگنمایی"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-primary-800/80 text-surface backdrop-blur transition hover:bg-primary-700 active:scale-95"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => zoom(1.45)}
          aria-label="کوچکنمایی"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-primary-800/80 text-surface backdrop-blur transition hover:bg-primary-700 active:scale-95"
        >
          <Minus className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setView(FULL_VIEW)}
          aria-label="نمای کامل نقشه"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-primary-800/80 text-surface backdrop-blur transition hover:bg-primary-700 active:scale-95"
        >
          <Maximize2 className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {pinMode ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <span className="rounded-full border border-accent-500/40 bg-primary-900/85 px-4 py-1.5 text-xs font-bold text-accent-100 backdrop-blur">
            {pinMode === "origin"
              ? "روی نقشه بزنید تا مبدأ ثبت شود"
              : "روی نقشه بزنید تا مقصد ثبت شود"}
          </span>
        </div>
      ) : null}
    </div>
  )
}

export default RouteMap
