import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--bg-primary)",
        "background-secondary": "var(--bg-secondary)",
        card: "var(--bg-card)",
        border: "var(--border-color)",
        foreground: "var(--text-primary)",
        "foreground-muted": "var(--text-secondary)",
        accent: {
          DEFAULT: "var(--accent-primary)",
          foreground: "#0B0D12"
        },
        secondary: {
          DEFAULT: "var(--accent-secondary)",
          foreground: "#0B0D12"
        }
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"]
      },
      borderRadius: {
        lg: "0.75rem",
        md: "0.5rem",
        sm: "0.375rem"
      },
      boxShadow: {
        surface: "0 1px 2px rgba(0, 0, 0, 0.25), 0 0 0 1px var(--border-color)",
        elevated: "0 12px 32px rgba(0, 0, 0, 0.35), 0 0 0 1px var(--border-color)"
      }
    }
  },
  plugins: [require("tailwindcss-animate")]
};

export default config;
