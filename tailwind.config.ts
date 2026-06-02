import type { Config } from "tailwindcss";

/**
 * Dark-theme design tokens for the Shubham Ahuja portfolio.
 * Font CSS variables (--font-display etc.) are injected by next/font in app/layout.tsx.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0a0a0b",
        "ink-2": "#101012",
        bone: "#efebe2",
        "bone-dim": "#a7a39a",
        steel: "#6a6a70",
        accent: "#E53935", // laser crimson
        "accent-2": "#e8a33d", // saffron
        laser: "#E53935", // single disciplined micro-accent
        line: "rgba(239,235,226,.12)",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        tech: ["var(--font-tech)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
        script: ["var(--font-script)", "cursive"],
      },
      maxWidth: { wrap: "1320px" },
    },
  },
  plugins: [],
};
export default config;
