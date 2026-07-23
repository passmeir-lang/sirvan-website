"use client"

import { useEffect, useRef } from "react"
import maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"

import {
  MAP_DEFAULT_CENTER,
  MAP_DEFAULT_ZOOM,
  MAP_MAX_BOUNDS,
  MAP_STYLE_URL,
  RTL_TEXT_PLUGIN_URL,
} from "@/lib/map-config"
import type { LocationPoint } from "@/lib/locations"
import type { RouteGeometry } from "@/lib/routing"
import { cn } from "@/lib/utils"

export type RouteMapProps = {
  origin?: LocationPoint | null
  destination?: LocationPoint | null
  geometry?: RouteGeometry | null
  /** حالت پین — کلیک/لمس روی نقشه این نقطه را ثبت می‌کند */
  pinMode?: "origin" | "destination" | null
  onDropPin?: (lat: number, lon: number) => void
  /** جابه‌جایی مارکر با درگ — محاسبه لحظه‌ای مجدد */
  onMoveMarker?: (kind: "origin" | "destination", lat: number, lon: number) => void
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

function markerElement(kind: "origin" | "destination"): HTMLElement {
  const el = document.createElement("div")
  el.className = "sirvan-marker"
  el.innerHTML =
    kind === "origin"
      ? `<span class="relative flex h-6 w-6">
           <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-600 opacity-40"></span>
           <span class="relative inline-flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-white bg-success-600 shadow-raised"></span>
         </span>`
      : `<span class="relative flex h-6 w-6">
           <span class="relative inline-flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-white bg-accent-500 shadow-raised"></span>
         </span>`
  el.style.cursor = "grab"
  return el
}

/**
 * نقشه تعاملی واقعی — MapLibre GL + تایل‌های وکتور OSM.
 * تمام خیابان‌ها، کوچه‌ها و محله‌ها قابل مشاهده است؛ زوم/پن/چرخش آزاد،
 * مارکرهای قابل درگ، ثبت پین با لمس/کلیک و لمس طولانی، و رسم مسیر واقعی رانندگی.
 */
export function RouteMap({
  origin,
  destination,
  geometry,
  pinMode,
  onDropPin,
  onMoveMarker,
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
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  pinModeRef.current = pinMode
  onDropPinRef.current = onDropPin
  onMoveMarkerRef.current = onMoveMarker

  /* ────────── ساخت نقشه — فقط یک بار ────────── */
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    ensureRtlPlugin()

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE_URL,
      center: MAP_DEFAULT_CENTER,
      zoom: MAP_DEFAULT_ZOOM,
      maxBounds: MAP_MAX_BOUNDS,
      attributionControl: { compact: true },
    })
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-left")
    map.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        showUserLocation: true,
      }),
      "top-left",
    )

    map.on("load", () => {
      loadedRef.current = true
      // منبع و لایه مسیر — یک بار ساخته می‌شود، بعداً فقط داده عوض می‌شود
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

    // ثبت پین با کلیک/لمس کوتاه در حالت پین
    map.on("click", (e) => {
      if (pinModeRef.current && onDropPinRef.current) {
        onDropPinRef.current(e.lngLat.lat, e.lngLat.lng)
      }
    })
    // لمس طولانی روی موبایل — مانند اپلیکیشن‌های تاکسی اینترنتی
    map.on("touchstart", (e) => {
      if (!pinModeRef.current || !onDropPinRef.current) return
      const { lat, lng } = e.lngLat
      longPressRef.current = setTimeout(() => onDropPinRef.current?.(lat, lng), 550)
    })
    const cancelLongPress = () => {
      if (longPressRef.current) {
        clearTimeout(longPressRef.current)
        longPressRef.current = null
      }
    }
    map.on("touchend", cancelLongPress)
    map.on("touchmove", cancelLongPress)
    map.on("move", cancelLongPress)

    mapRef.current = map
    return () => {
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
      const marker = new maplibregl.Marker({
        element: markerElement(kind),
        draggable: Boolean(onMoveMarkerRef.current),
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
    upsertMarker(originMarkerRef, "origin", origin)
    upsertMarker(destMarkerRef, "destination", destination)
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

  /* ────────── همگام‌سازی با propha ────────── */
  useEffect(() => {
    syncMarkers()
    syncRoute()
    fitToContent(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin, destination, geometry])

  // نشانگر ماوس در حالت پین
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.getCanvas().style.cursor = pinMode ? "crosshair" : ""
  }, [pinMode])

  return (
    <div className={cn("relative", className)}>
      <div
        ref={containerRef}
        className="h-80 w-full overflow-hidden rounded-3xl border border-primary-700 sm:h-96"
        aria-label="نقشه تعاملی انتخاب مسیر"
      />
      {pinMode ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <span className="rounded-full bg-primary-900/90 px-4 py-2 text-xs font-bold text-accent-100 shadow-overlay backdrop-blur">
            {pinMode === "origin"
              ? "روی نقشه بزنید (یا لمس طولانی) تا مبدأ ثبت شود"
              : "روی نقشه بزنید (یا لمس طولانی) تا مقصد ثبت شود"}
          </span>
        </div>
      ) : null}
    </div>
  )
}

export default RouteMap
