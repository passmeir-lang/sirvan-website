"use client"

import { useEffect, useRef, useState } from "react"
import maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"

import {
  MAP_DEFAULT_CENTER,
  MAP_DEFAULT_ZOOM,
  MAP_MAX_BOUNDS,
  MAP_STYLE_URL,
  RTL_TEXT_PLUGIN_URL,
} from "@/lib/map-config"
import { reverseGeocodeName } from "@/lib/geocoding"
import { describePoint, type LocationPoint } from "@/lib/locations"
import type { RouteGeometry } from "@/lib/routing"
import { cn } from "@/lib/utils"

export type RouteMapProps = {
  origin?: LocationPoint | null
  destination?: LocationPoint | null
  geometry?: RouteGeometry | null
  /** حالت انتخاب نقطه — سنجاق وسط نقشه + دکمه تأیید */
  pinMode?: "origin" | "destination" | null
  onDropPin?: (lat: number, lon: number) => void
  /** جابه‌جایی مارکر با درگ — محاسبه لحظه‌ای مجدد */
  onMoveMarker?: (kind: "origin" | "destination", lat: number, lon: number) => void
  /** خروج از حالت انتخاب نقطه — اگر داده شود، دکمه «انصراف» کنار دکمه تأیید نمایش داده می‌شود */
  onCancelPin?: () => void
  /** کلاس ارتفاع ظرف نقشه — پیش‌فرض h-60 sm:h-72 (مناسب کارت‌های فضای کاری روشن) */
  heightClass?: string
  className?: string
}

let rtlPluginLoaded = false
function ensureRtlPlugin() {
  if (rtlPluginLoaded) return
  rtlPluginLoaded = true
  try {
    // شکل‌دهی درست متن فارسی/عربی روی برچسب‌های نقشه
    maplibregl.setRTLTextPlugin(RTL_TEXT_PLUGIN_URL, true)
  } catch {
    // قبلاً ثبت شده — بی‌خطر
  }
}

const MARKER_TEXT = { origin: "مبدأ", destination: "مقصد" } as const

/**
 * مارکر با برچسب متنی — مبدأ و مقصد فقط با رنگ از هم جدا نمی‌شوند
 * (WCAG 1.4.1). مبدأ: دایره سبز + «مبدأ»؛ مقصد: سنجاق نارنجی + «مقصد».
 */
function markerElement(kind: "origin" | "destination", draggable: boolean): HTMLElement {
  const el = document.createElement("div")
  el.className = "sirvan-marker"
  el.setAttribute("role", "img")
  el.setAttribute(
    "aria-label",
    `${MARKER_TEXT[kind]}${draggable ? " — برای جابه‌جایی بکشید" : ""}`,
  )
  const bg = kind === "origin" ? "bg-success-600" : "bg-accent-500"
  const fg = kind === "origin" ? "text-white" : "text-primary-950"
  el.innerHTML = `<span class="flex flex-col items-center" style="transform:translateY(-14px)">
      <span class="rounded-full ${bg} ${fg} px-2 py-0.5 text-[11px] font-black leading-4 shadow-raised ring-2 ring-white">${MARKER_TEXT[kind]}</span>
      <span class="mt-0.5 block h-4 w-4 ${kind === "origin" ? "rounded-full" : "rotate-45 rounded-sm"} border-[3px] border-white ${bg} shadow-raised"></span>
    </span>`
  el.style.cursor = draggable ? "grab" : "default"
  return el
}

/**
 * نقشه تعاملی — MapLibre GL + تایل‌های وکتور OSM (OpenFreeMap / MapTiler).
 * خیابان‌ها و کوچه‌ها در زوم بالا دیده می‌شوند؛ زوم/پن آزاد، مارکرهای قابل درگ و
 * رسم مسیر رانندگی.
 *
 * انتخاب نقطه (pinMode) به سبک اپلیکیشن‌های تاکسی اینترنتی: یک سنجاق ثابت وسط
 * نقشه، کاربر نقشه را زیر آن جابه‌جا می‌کند (یا روی نقطه‌ای می‌زند تا نقشه همان‌جا
 * متمرکز شود) و با دکمه «تأیید» ثبت می‌کند. این روش با صفحه‌کلید هم کار می‌کند
 * (فلش‌ها برای پن، +/− برای زوم، Tab تا دکمه تأیید) و برخلاف «لمس طولانی» با
 * اسکرول صفحه تداخل ندارد.
 */
export function RouteMap({
  origin,
  destination,
  geometry,
  pinMode,
  onDropPin,
  onMoveMarker,
  onCancelPin,
  heightClass = "h-60 sm:h-72",
  className,
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const loadedRef = useRef(false)
  const originMarkerRef = useRef<maplibregl.Marker | null>(null)
  const destMarkerRef = useRef<maplibregl.Marker | null>(null)
  const pinModeRef = useRef(pinMode)
  const onDropPinRef = useRef(onDropPin)
  const onMoveMarkerRef = useRef(onMoveMarker)
  const [centerLabel, setCenterLabel] = useState<string | null>(null)
  const [mapError, setMapError] = useState(false)

  pinModeRef.current = pinMode
  onDropPinRef.current = onDropPin
  onMoveMarkerRef.current = onMoveMarker

  /* ────────── ساخت نقشه — فقط یک بار ────────── */
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    ensureRtlPlugin()

    let map: maplibregl.Map
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: MAP_STYLE_URL,
        center: MAP_DEFAULT_CENTER,
        zoom: MAP_DEFAULT_ZOOM,
        maxBounds: MAP_MAX_BOUNDS,
        attributionControl: { compact: true },
        cooperativeGestures: false,
      })
    } catch {
      // WebGL در دسترس نیست — فرم بدون نقشه هم کار می‌کند
      setMapError(true)
      return
    }
    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: false }),
      "top-left",
    )
    map.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        showUserLocation: true,
      }),
      "top-left",
    )
    map.on("error", () => {
      /* خطای تایل منفرد را نادیده می‌گیریم؛ نقشه به کار ادامه می‌دهد */
    })

    map.on("load", () => {
      loadedRef.current = true
      map.addSource("route", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      })
      map.addLayer({
        id: "route-casing",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#0E0F12", "line-width": 8, "line-opacity": 0.35 },
      })
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#F5A623", "line-width": 4.5 },
      })
      map.addLayer({
        id: "route-line-fallback",
        type: "line",
        source: "route",
        layout: { "line-cap": "round" },
        paint: {
          "line-color": "#F5A623",
          "line-width": 3,
          "line-dasharray": [1.5, 2],
          "line-opacity": 0,
        },
      })
      syncRoute()
      syncMarkers()
      fitToContent(false)
    })

    // در حالت انتخاب نقطه، لمس/کلیک نقشه را روی همان نقطه متمرکز می‌کند (ثبت با دکمه تأیید)
    map.on("click", (e) => {
      if (!pinModeRef.current) return
      map.easeTo({
        center: e.lngLat,
        zoom: Math.max(map.getZoom(), 15),
        duration: 400,
      })
    })

    // ظرف نقشه ممکن است پنهان/نمایان شود یا اندازه‌اش تغییر کند (موبایل/دسکتاپ)؛
    // بدون resize بوم WebGL اندازه قبلی را نگه می‌دارد و تایل‌ها بریده می‌شوند
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => map.resize())
        : null
    ro?.observe(containerRef.current)

    mapRef.current = map
    return () => {
      ro?.disconnect()
      loadedRef.current = false
      originMarkerRef.current = null
      destMarkerRef.current = null
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ────────── مارکرها ────────── */
  function upsertMarker(
    ref: { current: maplibregl.Marker | null },
    kind: "origin" | "destination",
    point: LocationPoint | null | undefined,
  ) {
    const map = mapRef.current
    if (!map) return
    if (!point) {
      ref.current?.remove()
      ref.current = null
      return
    }
    if (!ref.current) {
      const draggable = Boolean(onMoveMarkerRef.current)
      const marker = new maplibregl.Marker({
        element: markerElement(kind, draggable),
        draggable,
        anchor: "bottom",
      })
        .setLngLat([point.lon, point.lat])
        .addTo(map)
      marker.on("dragend", () => {
        const p = marker.getLngLat()
        onMoveMarkerRef.current?.(kind, p.lat, p.lng)
      })
      ref.current = marker
    } else {
      ref.current.setLngLat([point.lon, point.lat])
    }
  }

  function syncMarkers() {
    // مارکر نقطه‌ای که در حال انتخاب است پنهان می‌شود تا با سنجاق وسط اشتباه نشود
    upsertMarker(
      originMarkerRef,
      "origin",
      pinModeRef.current === "origin" ? null : origin,
    )
    upsertMarker(
      destMarkerRef,
      "destination",
      pinModeRef.current === "destination" ? null : destination,
    )
  }
  /* ────────── مسیر ────────── */
  function syncRoute() {
    const map = mapRef.current
    if (!map || !loadedRef.current) return
    const source = map.getSource("route") as maplibregl.GeoJSONSource | undefined
    if (!source) return

    const hasReal = Boolean(geometry && geometry.length > 1)
    const coords: RouteGeometry = hasReal
      ? geometry!
      : origin && destination
        ? [
            [origin.lon, origin.lat],
            [destination.lon, destination.lat],
          ]
        : []

    source.setData(
      coords.length > 1
        ? {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: coords },
          }
        : { type: "FeatureCollection", features: [] },
    )
    // مسیر واقعی ← خط پیوسته؛ برآورد آفلاین ← خط‌چین نمادین
    map.setPaintProperty("route-line", "line-opacity", hasReal ? 1 : 0)
    map.setPaintProperty("route-casing", "line-opacity", hasReal ? 0.35 : 0)
    map.setPaintProperty("route-line-fallback", "line-opacity", hasReal ? 0 : 0.8)
  }

  function fitToContent(animate: boolean) {
    const map = mapRef.current
    if (!map) return
    const pts: Array<[number, number]> = []
    if (origin) pts.push([origin.lon, origin.lat])
    if (destination) pts.push([destination.lon, destination.lat])
    if (geometry) for (const c of geometry) pts.push(c)
    if (pts.length === 0) return
    if (pts.length === 1) {
      map.easeTo({ center: pts[0], zoom: 13.5, duration: animate ? 700 : 0 })
      return
    }
    let minLon = Infinity
    let minLat = Infinity
    let maxLon = -Infinity
    let maxLat = -Infinity
    for (const [lon, lat] of pts) {
      minLon = Math.min(minLon, lon)
      minLat = Math.min(minLat, lat)
      maxLon = Math.max(maxLon, lon)
      maxLat = Math.max(maxLat, lat)
    }
    map.fitBounds(
      [
        [minLon, minLat],
        [maxLon, maxLat],
      ],
      { padding: 56, duration: animate ? 700 : 0, maxZoom: 15 },
    )
  }

  /* ────────── همگام‌سازی با propها ────────── */
  useEffect(() => {
    syncMarkers()
    syncRoute()
    if (!pinModeRef.current) fitToContent(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin, destination, geometry])

  /* ورود به حالت انتخاب نقطه: نقشه روی نقطه فعلی (یا مبدأ) و در زوم خیابان */
  useEffect(() => {
    const map = mapRef.current
    syncMarkers()
    if (!map) return
    if (!pinMode) {
      setCenterLabel(null)
      return
    }
    const current = pinMode === "origin" ? origin : destination
    const anchor = current ?? origin ?? null
    if (anchor) {
      map.easeTo({
        center: [anchor.lon, anchor.lat],
        zoom: Math.max(map.getZoom(), 15),
        duration: 500,
      })
    } else if (map.getZoom() < 12) {
      map.easeTo({ zoom: 12, duration: 500 })
    }

    // نام تقریبی نقطه زیر سنجاق — با تأخیر پس از توقف حرکت نقشه
    let timer: ReturnType<typeof setTimeout> | null = null
    let alive = true
    const onMoveEnd = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        const c = map.getCenter()
        setCenterLabel(describePoint(c.lat, c.lng).name)
        void reverseGeocodeName(c.lat, c.lng).then((name) => {
          if (!alive || !name) return
          const now = map.getCenter()
          if (Math.abs(now.lat - c.lat) < 1e-5 && Math.abs(now.lng - c.lng) < 1e-5) {
            setCenterLabel(name)
          }
        })
      }, 500)
    }
    map.on("moveend", onMoveEnd)
    onMoveEnd()
    return () => {
      alive = false
      if (timer) clearTimeout(timer)
      map.off("moveend", onMoveEnd)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinMode])

  function confirmCenter() {
    const map = mapRef.current
    if (!map || !onDropPinRef.current) return
    const c = map.getCenter()
    onDropPinRef.current(c.lat, c.lng)
  }

  const pinText = pinMode ? MARKER_TEXT[pinMode] : ""

  return (
    // Height lives on the wrapper: MapLibre adds its own classes to the container, so the
    // container's className must stay static or a re-render would strip them (e.g. pin mode).
    <div className={cn("relative", heightClass, className)}>
      <div
        ref={containerRef}
        className="h-full w-full overflow-hidden rounded-2xl border border-primary-900/15 bg-surface"
        role="region"
        aria-label={
          pinMode
            ? `نقشه انتخاب ${pinText}. نقشه را با کشیدن یا کلیدهای جهت جابه‌جا کنید و سپس دکمه تأیید را بزنید.`
            : "نقشه مسیر مبدأ و مقصد"
        }
      />
      {mapError ? (
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-surface p-6 text-center text-xs font-bold leading-6 text-primary-500">
          نمایش نقشه روی این مرورگر ممکن نشد. از جست‌وجوی نشانی یا «موقعیت من» استفاده
          کنید.
        </div>
      ) : null}

      {pinMode && !mapError ? (
        <>
          {/* سنجاق ثابت وسط نقشه — نوک سنجاق دقیقاً روی مرکز است */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-full flex-col items-center"
            aria-hidden="true"
          >
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-black shadow-raised ring-2 ring-white ${
                pinMode === "origin"
                  ? "bg-success-600 text-white"
                  : "bg-accent-500 text-primary-950"
              }`}
            >
              {pinText}
            </span>
            <svg width="28" height="36" viewBox="0 0 28 36" className="drop-shadow">
              <path
                d="M14 35C14 35 26 21.5 26 13A12 12 0 0 0 2 13C2 21.5 14 35 14 35Z"
                fill={pinMode === "origin" ? "#1B8A5A" : "#F5A623"}
                stroke="#fff"
                strokeWidth="2.5"
              />
              <circle cx="14" cy="13" r="4.5" fill="#fff" />
            </svg>
          </div>

          <div className="absolute inset-x-3 bottom-3 z-10 flex flex-col items-stretch gap-2 sm:inset-x-auto sm:left-1/2 sm:w-96 sm:-translate-x-1/2">
            <p
              className="rounded-2xl bg-[#141417]/90 px-4 py-2 text-center text-xs font-bold leading-5 text-white shadow-overlay backdrop-blur"
              aria-live="polite"
            >
              {centerLabel ?? "نقشه را جابه‌جا کنید تا سنجاق روی محل دقیق قرار گیرد"}
            </p>
            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={confirmCenter}
                className="min-h-12 flex-1 rounded-2xl bg-accent-500 px-4 text-sm font-black text-[#0A0A0C] shadow-raised transition hover:bg-accent-600 active:scale-[0.98]"
              >
                تأیید این نقطه به‌عنوان {pinText}
              </button>
              {onCancelPin ? (
                <button
                  type="button"
                  onClick={onCancelPin}
                  aria-label={`انصراف از انتخاب ${pinText}`}
                  className="min-h-12 rounded-2xl border border-white/15 bg-[#141417]/90 px-4 text-xs font-bold text-white shadow-raised backdrop-blur transition hover:bg-[#1E212A]"
                >
                  انصراف
                </button>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

export default RouteMap
