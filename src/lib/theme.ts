// Mirrors the CSS variables in src/app/globals.css for contexts that can't use
// them (email clients).
export const theme = {
  background: "#12141f",
  surface: "#1c1f2d",
  surfaceAlt: "#252939",
  primary: "#ffb224",
  primarySoft: "#3a2e14",
  onPrimary: "#14161f",
  accent: "#d63af9",
  accentSoft: "#3a1b4a",
  textPrimary: "#ffffff",
  textSecondary: "#a9adc1",
  textMuted: "#6e7390",
  border: "#2a2e40",
  borderStrong: "#3a3f55",
  rootLetters: "#ff6b70",
  fontSans: "'DM Sans', Helvetica, Arial, sans-serif",
  fontDisplay: "'Barlow Condensed', 'Arial Narrow', Arial, sans-serif",
  fontArabic: "'KFGQPC HAFS Uthmanic Script', 'Geeza Pro', 'Noto Naskh Arabic', serif",
} as const;
