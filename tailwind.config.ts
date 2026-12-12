import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "var(--color-primary)",
        "primary-deep": "var(--color-primary-deep)",
        "primary-soft": "var(--color-primary-soft)",
        ink: "var(--color-ink)",
        muted: "var(--color-muted)",
        canvas: "var(--color-canvas)",
        surface: "var(--color-surface)",
        "surface-muted": "var(--color-surface-muted)",
        line: "var(--color-line)",
        "sidebar-accent": "var(--color-sidebar-accent)",
        "sidebar-surface": "var(--color-sidebar-surface)",
        "sidebar-border": "var(--color-sidebar-border)",
        "sidebar-ink": "var(--color-sidebar-ink)",
        "sidebar-muted": "var(--color-sidebar-muted)",
        "sidebar-icon": "var(--color-sidebar-icon)",
        danger: "var(--color-danger)",
      },
      fontFamily: {
        primary: ["var(--font-primary)"],
        heading: ["var(--font-heading)"],
        numeric: ["var(--font-numeric)"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
