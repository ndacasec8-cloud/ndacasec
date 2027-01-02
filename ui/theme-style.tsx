import { readableText } from "@/server/brand/derive"
import { headerTokenCss } from "@/server/brand/tokens"
import { getLiveTheme, getPublishedDocument } from "@/server/services/overlay"

export const ThemeStyle = async () => {
  const theme = await getLiveTheme()
  const document = await getPublishedDocument()
  const css = `:root{${headerTokenCss(document.theme)}--color-primary:${theme.colors.primary};--color-primary-dark:${theme.colors.primaryDark};--color-on-primary:${theme.colors.onPrimary};--color-secondary:${theme.colors.secondary};--color-navy:${theme.colors.navy};--color-sidebar:${theme.colors.navy};--color-sidebar-text:${readableText(theme.colors.navy)};--color-accent:${theme.colors.accent};--color-background:${theme.colors.background};--color-foreground:${theme.colors.foreground};--color-heading:${theme.colors.heading};--color-muted:${theme.colors.muted};--color-border:${theme.colors.border};--color-destructive:${theme.colors.destructive};--color-ring:${theme.colors.ring};--color-card:${theme.colors.card};--color-footer:${theme.colors.footer};--color-footer-muted:${theme.colors.footerMuted};--color-footer-heading:${theme.colors.footerHeading};--font-sans:${theme.fonts.sans};--font-display:${theme.fonts.display};--radius:${theme.radius};}body{background:var(--color-background);color:var(--color-foreground);font-family:var(--font-sans);}${theme.darkMode ? "html{color-scheme:dark;}" : ""}${theme.customCss}`
  return <style dangerouslySetInnerHTML={{ __html: css }} />
}
