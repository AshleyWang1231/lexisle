import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        teal: {
          700: "#1a7a8c",
          800: "#0f5c6e",
          900: "#0b3d4a",
          950: "#062a33",
        },
        sand: {
          50: "#f7f3ea",
          100: "#efe6d4",
        },
        coral: {
          600: "#d65a3a",
          700: "#c44b2e",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "ui-rounded", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
