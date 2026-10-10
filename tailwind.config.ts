import type { Config } from "tailwindcss"

/**
 * Design tokens — خودروبر سیروان
 * Identity from the existing brand (business card): charcoal black + amber gold.
 * All color pairs used in the UI are WCAG AA verified.
 */
const config: Config = {
  // روشن/تاریک دستی — پنل مدیریت قیمت با کلاس dark روی <html> جابه‌جا می‌شود
  darkMode: "class",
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
          /* ممیزی ۱۴۰۵: دو رنگ «متن کم‌رنگ» که در کد استفاده می‌شد ولی تعریف نشده بود */
          400: "#5C6273", // متن کم‌رنگ روی زمینه روشن — ۶٫۱:۱ روی سفید
          300: "#A7ADBD", // متن کم‌رنگ روی زمینه تیره — ۸:۱ روی #16181D
        },
        accent: {
          /* متن کهربایی روی زمینه روشن — ۵٫۶:۱ روی سفید، ۵:۱ روی accent-100 (WCAG AA).
             ‎#DD9110 (۶۰۰) روی سفید فقط ۲٫۶:۱ است و نباید برای متن روی زمینه روشن به کار رود. */
          700: "#945A00",
          600: "#DD9110", // hover/pressed — فقط پس‌زمینه دکمه یا متن روی زمینه تیره
          500: "#F5A623", // CTA — exclusive to call actions
          300: "#F8C366", // حاشیه هشدار پنل مدیریت
          100: "#FDF0D9",
        },
        success: {
          800: "#0F5C3B",
          700: "#15734B",
          600: "#1B8A5A", // WhatsApp / availability
          100: "#E4F3EC",
        },
        surface: "#F7F8FA",
        danger: {
          700: "#A8231A", // متن خطا روی danger-100 (۶٫۲:۱)
          600: "#D93025", // emergency banner only
          100: "#FBE9E7",
        },
      },
      fontSize: {
        /* ۱۱px — برچسب‌های کوچک؛ قبلاً در ۴۹ جا استفاده شده بود ولی تعریف نشده بود */
        "2xs": ["0.6875rem", { lineHeight: "1.125rem" }],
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
      maxWidth: {
        page: "75rem", // 1200px grid
        content: "46rem", // long-form reading width
      },
    },
  },
  plugins: [],
}

export default config
