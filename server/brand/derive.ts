import type { OverlayDocument } from "@/server/customiser/document"
import { contrastRatio } from "@/server/customiser/validate"

export const COLOUR_AUTO_KEYS = [
  "primaryDark",
  "headerBackground",
  "headerText",
  "headerHoverBackground",
  "headerHoverText",
  "headerActiveBackground",
  "headerActiveText",
  "headerButtonBackground",
  "headerButtonText",
  "buttonHover",
  "focusRing",
  "link",
  "bannerBackground",
  "bannerText",
  "footerHeading",
] as const

export type ColourAutoKey = (typeof COLOUR_AUTO_KEYS)[number]
export type ColourAuto = Record<ColourAutoKey, boolean>

export const defaultColourAuto = (): ColourAuto =>
  Object.fromEntries(COLOUR_AUTO_KEYS.map((key) => [key, true])) as ColourAuto

const DARK_TEXT = "#1F2937"

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const parseHex = (hex: string) => {
  const clean = hex.replace("#", "")
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  }
}

const toHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, "0")).join("")}`

const rgbToHsl = (hex: string) => {
  const { r, g, b } = parseHex(hex)
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  let h = 0
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6
    else if (max === gn) h = (bn - rn) / delta + 2
    else h = (rn - gn) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }
  const l = (max + min) / 2
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1))
  return { h, s: s * 100, l: l * 100 }
}

const hslToHex = (h: number, s: number, l: number) => {
  const sat = clamp(s, 0, 100) / 100
  const light = clamp(l, 0, 100) / 100
  const chroma = (1 - Math.abs(2 * light - 1)) * sat
  const hp = h / 60
  const x = chroma * (1 - Math.abs((hp % 2) - 1))
  let r = 0
  let g = 0
  let b = 0
  if (hp >= 0 && hp < 1) [r, g, b] = [chroma, x, 0]
  else if (hp < 2) [r, g, b] = [x, chroma, 0]
  else if (hp < 3) [r, g, b] = [0, chroma, x]
  else if (hp < 4) [r, g, b] = [0, x, chroma]
  else if (hp < 5) [r, g, b] = [x, 0, chroma]
  else [r, g, b] = [chroma, 0, x]
  const m = light - chroma / 2
  return toHex((r + m) * 255, (g + m) * 255, (b + m) * 255)
}

/** Darken by dropping HSL lightness by `points` percentage points. Hue stays the same. */
export const darkenHex = (hex: string, points: number): string => {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return hex
  const hsl = rgbToHsl(hex)
  return hslToHex(hsl.h, hsl.s, hsl.l - points)
}

const mixHex = (from: string, toward: string, amount: number) => {
  const start = parseHex(from)
  const end = parseHex(toward)
  return toHex(
    start.r + (end.r - start.r) * amount,
    start.g + (end.g - start.g) * amount,
    start.b + (end.b - start.b) * amount,
  )
}

/** Footer headings stay lighter than the footer text when that still meets WCAG AA. */
export const footerHeadingColour = (footer: string, footerText: string) => {
  const pole = contrastRatio("#FFFFFF", footer) >= contrastRatio(DARK_TEXT, footer) ? "#FFFFFF" : DARK_TEXT
  if (/^#[0-9A-Fa-f]{6}$/.test(footerText) && contrastRatio(footerText, footer) >= 4.5) {
    const lifted = mixHex(footerText, pole, 0.45)
    return contrastRatio(lifted, footer) >= 4.5 ? lifted : footerText
  }
  return readableText(footer)
}

export const readableText = (background: string): string => {
  const white = contrastRatio("#FFFFFF", background)
  const dark = contrastRatio(DARK_TEXT, background)
  if (white >= 4.5 && white >= dark) return "#FFFFFF"
  if (dark >= 4.5) return DARK_TEXT
  return white >= dark ? "#FFFFFF" : DARK_TEXT
}

/** Keep the hue, and darken only as far as needed for white or dark text to reach WCAG AA. */
export const surfaceForText = (background: string) => {
  let next = background
  for (let step = 0; step < 24; step += 1) {
    const text = readableText(next)
    if (contrastRatio(text, next) >= 4.5) return { background: next, text }
    next = darkenHex(next, 2)
  }
  return { background: next, text: readableText(next) }
}

const modesFrom = (document: OverlayDocument, raw: unknown): ColourAuto => {
  const modes = defaultColourAuto()
  const rawTheme = record(record(raw)?.theme)
  const rawAuto = record(rawTheme?.colourAuto)
  // Overlays published before Auto switches have no colourAuto map.
  // Treat every dependent colour as Auto until an editor saves a mode after this release.
  if (raw !== undefined && !rawAuto) return modes
  const source = rawAuto ?? document.theme.colourAuto ?? {}
  for (const key of COLOUR_AUTO_KEYS) {
    if (typeof source[key] === "boolean") modes[key] = source[key]
  }
  return modes
}

export const resolveAutoColours = (document: OverlayDocument, raw?: unknown): OverlayDocument => {
  const next = structuredClone(document)
  const theme = next.theme
  const auto = modesFrom(next, raw)
  theme.colourAuto = auto

  if (auto.primaryDark) theme.primaryDark = darkenHex(theme.primary, 18)
  if (auto.headerBackground) {
    const surface = surfaceForText(theme.primary)
    theme.headerBackground = surface.background
    if (auto.headerText) theme.headerText = surface.text
  } else if (auto.headerText) {
    theme.headerText = readableText(theme.headerBackground)
  }
  if (auto.headerHoverBackground) {
    // Underline token for hover (no fill on menu items).
    theme.headerHoverBackground = darkenHex(theme.headerBackground, 18)
    if (auto.headerHoverText) theme.headerHoverText = readableText(theme.headerBackground)
  } else if (auto.headerHoverText) {
    theme.headerHoverText = readableText(theme.headerBackground)
  }
  if (auto.headerActiveBackground) {
    // Underline token for the active menu item (no fill).
    theme.headerActiveBackground = theme.primary
    if (auto.headerActiveText) theme.headerActiveText = readableText(theme.headerBackground)
  } else if (auto.headerActiveText) {
    theme.headerActiveText = readableText(theme.headerBackground)
  }
  if (auto.headerButtonBackground) {
    const surface = surfaceForText(theme.primaryDark)
    theme.headerButtonBackground = surface.background
    if (auto.headerButtonText) theme.headerButtonText = surface.text
  } else if (auto.headerButtonText) {
    theme.headerButtonText = readableText(theme.headerButtonBackground)
  }
  if (auto.buttonHover) theme.buttonHover = surfaceForText(darkenHex(theme.primary, 8)).background
  if (auto.focusRing) theme.focusRing = theme.primary
  if (auto.link) {
    theme.link =
      contrastRatio(theme.primary, theme.background) >= 4.5
        ? theme.primary
        : contrastRatio(theme.primaryDark, theme.background) >= 4.5
          ? theme.primaryDark
          : theme.navy
  }
  if (auto.bannerBackground) {
    const surface = surfaceForText(theme.primary)
    theme.bannerBackground = surface.background
    if (auto.bannerText) theme.bannerText = surface.text
  } else if (auto.bannerText) {
    theme.bannerText = readableText(theme.bannerBackground)
  }
  if (auto.footerHeading) theme.footerHeading = footerHeadingColour(theme.footer, theme.footerMuted)
  return next
}
