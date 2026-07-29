import type { Config } from "tailwindcss"

/**
 * Design tokens — خودروبر سیروان
 * Identity from the existing brand (business card): charcoal black + amber gold.
 * All color pairs used in the UI are WCAG AA verified.
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./content/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          950: "#0A0B0E",
          900: "#0E0F12", // brand surface (card black)
          800: "#16181D",
          700: "#1E212A",
          600: "#2A2E3A",
          500: "#3A3F4E",
        },
        accent: {
          600: "#DD9110", // hover/pressed
          500: "#F5A623", // CTA — exclusive to call actions
          100: "#FDF0D9",
        },
        success: {
          700: "#15734B",
          600: "#1B8A5A", // WhatsApp / availability
          100: "#E4F3EC",
        },
        surface: "#F7F8FA",
        danger: {
          600: "#D93025", // emergency banner only
          100: "#FBE9E7",
        },
        warning: {
          600: "#B45309", // هشدار غیربحرانی — رزرو آینده (عمداً متمایز از کهربای برند)
          100: "#FEF3C7",
        },
      },
      fontFamily: {
        sans: ["Vazirmatn", "Noto Sans Arabic", "Tahoma", "sans-serif"],
        display: ["Estedad", "Vazirmatn", "Noto Sans Arabic", "Tahoma", "sans-serif"],
      },
      boxShadow: {
        // 3-level soft ramp — no harsh borders
        ambient: "0 1px 2px rgba(0,0,0,.05), 0 4px 12px rgba(0,0,0,.04)",
        raised: "0 2px 4px rgba(0,0,0,.06), 0 12px 24px rgba(0,0,0,.08)",
        overlay: "0 4px 8px rgba(0,0,0,.10), 0 20px 48px rgba(0,0,0,.16)",
      },
      fontSize: {
        // میکرولیبل — توکن استاندارد به‌جای مقادیر دلخواه text-[10px]/text-[11px]
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      zIndex: {
        // لایه‌بندی سراسری UI — همیشه از این توکن‌ها استفاده شود
        dropdown: "30", // منوهای بازشو (جست‌وجوی مکان)
        header: "40", // هدر چسبان
        floating: "50", // نوار اقدام شناور موبایل
      },
      maxWidth: {
        page: "75rem", // 1200px grid
        content: "46rem", // long-form reading width
      },
    },
  },
  plugins: [],
}

export default config
