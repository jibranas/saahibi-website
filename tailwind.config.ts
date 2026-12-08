import typography from "@tailwindcss/typography";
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
        primary: "var(--primary)",
        "primary-soft": "var(--primary-soft)",
        accent: "var(--accent)",
        "accent-soft": "var(--accent-soft)",
        "text-primary": "var(--text-primary)",
        "text-secondary": "var(--text-secondary)",
        "text-muted": "var(--text-muted)",
        "on-primary": "var(--on-primary)",
        border: "var(--border)",
        "border-strong": "var(--border-strong)",
        surface: "var(--surface)",
        "surface-alt": "var(--surface-alt)",
        "root-letters": "var(--root-letters)",
        particle: "var(--particle)",
        danger: "var(--danger)",
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-barlow-condensed)", "Arial Narrow", "sans-serif"],
        arabic: ["var(--font-quran)", "Geeza Pro", "Noto Naskh Arabic", "serif"],
      },
      typography: {
        saahibi: {
          css: {
            "--tw-prose-body": "var(--text-secondary)",
            "--tw-prose-headings": "var(--text-primary)",
            "--tw-prose-lead": "var(--text-secondary)",
            "--tw-prose-links": "var(--primary)",
            "--tw-prose-bold": "var(--text-primary)",
            "--tw-prose-counters": "var(--text-muted)",
            "--tw-prose-bullets": "var(--primary)",
            "--tw-prose-hr": "var(--border)",
            "--tw-prose-quotes": "var(--text-primary)",
            "--tw-prose-quote-borders": "var(--accent)",
            "--tw-prose-captions": "var(--text-muted)",
            "--tw-prose-code": "var(--text-primary)",
            "--tw-prose-pre-code": "var(--text-primary)",
            "--tw-prose-pre-bg": "var(--surface)",
            "--tw-prose-th-borders": "var(--border-strong)",
            "--tw-prose-td-borders": "var(--border)",
            "h1, h2, h3": {
              fontFamily: "var(--font-barlow-condensed), Arial Narrow, sans-serif",
              fontWeight: "800",
              textTransform: "uppercase",
              letterSpacing: "0.02em",
              lineHeight: "1.1",
            },
            a: {
              textDecorationColor: "var(--primary-soft)",
              textUnderlineOffset: "3px",
              "&:hover": { textDecorationColor: "var(--primary)" },
            },
            blockquote: { fontStyle: "normal" },
          },
        },
      },
    },
  },
  plugins: [typography],
} satisfies Config;
