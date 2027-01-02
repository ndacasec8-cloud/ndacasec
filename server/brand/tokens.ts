import type { OverlayDocument } from "@/server/customiser/document"
import { resolveAutoColours } from "@/server/brand/derive"

export type HeaderTokens = {
  background: string
  text: string
  hoverBackground: string
  hoverText: string
  activeBackground: string
  activeText: string
  buttonBackground: string
  buttonText: string
}

export const headerTokens = (theme: OverlayDocument["theme"]): HeaderTokens => ({
  background: theme.headerBackground,
  text: theme.headerText,
  hoverBackground: theme.headerHoverBackground,
  hoverText: theme.headerHoverText,
  activeBackground: theme.headerActiveBackground,
  activeText: theme.headerActiveText,
  buttonBackground: theme.headerButtonBackground,
  buttonText: theme.headerButtonText,
})

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null

export const applyPublishedHeaderFallback = (document: OverlayDocument, raw: unknown): OverlayDocument => {
  const source = record(raw)
  const identity = record(source?.identity) ?? {}
  const next = resolveAutoColours(document, raw)
  if (typeof identity.faviconBackground !== "string") next.identity.faviconBackground = next.theme.primary
  return next
}

export const headerTokenCss = (theme: OverlayDocument["theme"]) => {
  const tokens = headerTokens(theme)
  return `--color-header:${tokens.background};--color-header-text:${tokens.text};--color-header-hover:${tokens.hoverBackground};--color-header-hover-text:${tokens.hoverText};--color-header-active:${tokens.activeBackground};--color-header-active-text:${tokens.activeText};--color-header-button:${tokens.buttonBackground};--color-header-button-text:${tokens.buttonText};--color-button-hover:${theme.buttonHover};--color-link:${theme.link};--color-banner:${theme.bannerBackground};--color-banner-text:${theme.bannerText};`
}
