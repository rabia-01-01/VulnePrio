import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--vp-bg-canvas)",
        surface: "var(--vp-bg-surface)",
        sidebar: "var(--vp-bg-sidebar)",
        ink: "var(--vp-text-primary)",
        muted: "var(--vp-text-secondary)",
        line: "var(--vp-border)",
        accent: {
          DEFAULT: "#4263EB",
          soft: "var(--vp-soft-blue)",
        },
        severity: {
          critical: "#DC5555",
          high: "#E9943A",
          medium: "#D6A83E",
          low: "#319B78",
          "critical-soft": "var(--vp-soft-red)",
          "high-soft": "var(--vp-soft-orange)",
          "medium-soft": "var(--vp-soft-amber)",
          "low-soft": "var(--vp-soft-green)",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgb(15 23 42 / 0.05)",
        card: "0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
