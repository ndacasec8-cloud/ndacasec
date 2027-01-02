import type { OverlayDocument } from "@/server/customiser/document"

export type HeaderTokens = {
  background: string
  text: string
  activeBackground: string
  activeText: string
  buttonBackground: string
  buttonText: string
}

export const headerTokens = (theme: OverlayDocument["theme"]): HeaderTokens => ({
  background: theme.headerBackground,
  text: theme.headerText,
  activeBackground: theme.headerActiveBackground,
  activeText: theme.headerActiveText,
  buttonBackground: theme.headerButtonBackground,
  buttonText: theme.headerButtonText,
})

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null

export const applyPublishedHeaderFallback = (document: OverlayDocument, raw: unknown): OverlayDocument => {
  const source = record(raw)
  const theme = record(source?.theme) ?? {}
  const identity = record(source?.identity) ?? {}
  const next = structuredClone(document)
  const onHeader = "#FFFFFF"
  if (typeof theme.headerBackground !== "string") next.theme.headerBackground = next.theme.primary
  if (typeof theme.headerText !== "string") next.theme.headerText = onHeader
  if (typeof theme.headerActiveBackground !== "string") next.theme.headerActiveBackground = next.theme.primaryDark
  if (typeof theme.headerActiveText !== "string") next.theme.headerActiveText = onHeader
  if (typeof theme.headerButtonBackground !== "string") next.theme.headerButtonBackground = next.theme.primaryDark
  if (typeof theme.headerButtonText !== "string") next.theme.headerButtonText = onHeader
  if (typeof identity.faviconBackground !== "string") next.identity.faviconBackground = next.theme.primary
  return next
}

export const headerTokenCss = (theme: OverlayDocument["theme"]) => {
  const tokens = headerTokens(theme)
  return `--color-header:${tokens.background};--color-header-text:${tokens.text};--color-header-active:${tokens.activeBackground};--color-header-active-text:${tokens.activeText};--color-header-button:${tokens.buttonBackground};--color-header-button-text:${tokens.buttonText};`
}
