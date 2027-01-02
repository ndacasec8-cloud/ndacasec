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

export const headerTokenCss = (theme: OverlayDocument["theme"]) => {
  const tokens = headerTokens(theme)
  return `--color-header:${tokens.background};--color-header-text:${tokens.text};--color-header-active:${tokens.activeBackground};--color-header-active-text:${tokens.activeText};--color-header-button:${tokens.buttonBackground};--color-header-button-text:${tokens.buttonText};`
}
