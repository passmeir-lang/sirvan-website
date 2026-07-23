/**
 * پیکربندی نقشه — MapLibre GL + تایل‌های وکتور
 *
 * پیش‌فرض: OpenFreeMap (رایگان، بدون کلید، بدون محدودیت استفاده تجاری) —
 * داده OpenStreetMap با نام‌های فارسی برای ایران.
 *
 * اگر کلید MapTiler دارید (پلن رایگان کافی است)، آن را در Cloudflare Pages
 * به‌عنوان متغیر محیطی NEXT_PUBLIC_MAPTILER_KEY تعریف کنید تا به‌صورت خودکار
 * از تایل‌های MapTiler استفاده شود. هیچ تغییر کد دیگری لازم نیست.
 */

const maptilerKey = process.env.NEXT_PUBLIC_MAPTILER_KEY

/** آدرس استایل وکتور نقشه */
export const MAP_STYLE_URL: string = maptilerKey
  ? `https://api.maptiler.com/maps/streets-v2/style.json?key=${maptilerKey}`
  : "https://tiles.openfreemap.org/styles/liberty"

/** مرکز پیش‌فرض — تهران */
export const MAP_DEFAULT_CENTER: [number, number] = [51.389, 35.6892]
export const MAP_DEFAULT_ZOOM = 10.5

/** محدوده حرکت آزاد نقشه — ایران و حاشیه آن */
export const MAP_MAX_BOUNDS: [[number, number], [number, number]] = [
  [42.0, 23.5],
  [66.5, 41.5],
]

/** افزونه متن راست‌به‌چپ — برای نمایش درست برچسب‌های فارسی روی نقشه */
export const RTL_TEXT_PLUGIN_URL =
  "https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js"
