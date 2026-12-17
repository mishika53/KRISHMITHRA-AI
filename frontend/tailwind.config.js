/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          50: "#f0fdf4",
          100: "#dcfce7",
          200: "#bbf7d0",
          600: "#16a34a",
          700: "#15803d",
          800: "#166534",
          900: "#14532d",
        },
        harvest: {
          400: "#facc15",
          500: "#eab308",
          600: "#ca8a04",
        },
        soil: {
          bg: "#f8faf7",
          ink: "#1f2937",
          muted: "#4b5563",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "Noto Sans Gurmukhi",
          "Noto Sans Devanagari",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
