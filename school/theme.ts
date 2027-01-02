export const schoolTheme = {
  colors: {
    primary: "#287D9A",
    primaryDark: "#1F6279",
    onPrimary: "#FFFFFF",
    secondary: "#192F49",
    navy: "#192F49",
    accent: "#287D9A",
    background: "#F4F6F8",
    foreground: "#334155",
    heading: "#192F49",
    muted: "#E7EEF2",
    border: "#D5DEE6",
    destructive: "#b42318",
    ring: "#287D9A",
    card: "#FFFFFF",
    footer: "#192F49",
    footerMuted: "#D5DEE6",
  },
  fonts: {
    sans: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
    display: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
  },
  radius: "0.5rem",
} as const

/** Colours published before the institutional palette. A stored value that still matches one of these moves to the new default. */
export const previousSchoolTheme = {
  primary: "#097969",
  primaryDark: "#065f52",
  navy: "#1a2e4a",
  background: "#f5f5f5",
  foreground: "#555555",
  footer: "#0f172a",
} as const

const replacements = new Map<string, string>([
  [previousSchoolTheme.primary, schoolTheme.colors.primary],
  [previousSchoolTheme.primaryDark, schoolTheme.colors.primaryDark],
  [previousSchoolTheme.navy, schoolTheme.colors.navy],
  [previousSchoolTheme.background, schoolTheme.colors.background],
  [previousSchoolTheme.foreground, schoolTheme.colors.foreground],
  [previousSchoolTheme.footer, schoolTheme.colors.footer],
])

export const adoptInstitutionalColour = (value: string) => replacements.get(value.toLowerCase()) ?? value
