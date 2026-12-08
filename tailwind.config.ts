import type { Config } from "tailwindcss";

// Design tokens. See DESIGN.md for why these and not the Tailwind defaults.
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    borderRadius: { none: "0", DEFAULT: "2px", full: "9999px" },
    extend: {
      colors: {
        paper: "#F2EFE8",
        sheet: "#FBFAF7",
        ink: { DEFAULT: "#151412", soft: "#3B3934", mute: "#6E6A62", faint: "#A8A39A" },
        rule: "#D9D4C9",
        signal: { DEFAULT: "#D23A1F", dark: "#A82C15" },
        go: "#1E6A3B",
        hold: "#9A6A12",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        sans: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
        serif: ["var(--font-serif)", "serif"],
      },
      fontSize: {
        label: ["0.6875rem", { lineHeight: "1rem", letterSpacing: "0.08em" }],
      },
    },
  },
  plugins: [],
} satisfies Config;
