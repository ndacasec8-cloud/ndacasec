import { readableText } from "@/server/brand/derive"
import { headerTokenCss } from "@/server/brand/tokens"
import type { OverlayDocument } from "@/server/customiser/document"

export const DraftThemeStyle = ({ document }: { document: OverlayDocument }) => {
  const theme = document.theme
  const css = `:root{${headerTokenCss(theme)}--color-primary:${theme.primary};--color-primary-dark:${theme.primaryDark};--color-on-primary:${readableText(theme.primary)};--color-secondary:${theme.heading};--color-navy:${theme.sidebar};--color-sidebar:${theme.sidebar};--color-sidebar-text:${readableText(theme.sidebar)};--color-accent:${theme.accent};--color-background:${theme.background};--color-foreground:${theme.text};--color-heading:${theme.heading};--color-muted:#eef2f1;--color-border:#e5e7eb;--color-destructive:#b42318;--color-ring:${theme.focusRing};--color-card:#FFFFFF;--color-footer:${theme.footer};--color-footer-muted:${theme.footerMuted};--color-footer-heading:${theme.footerHeading};--font-sans:${theme.fontFamily};--font-display:${theme.fontFamily};--radius:${theme.radius};}body{background:var(--color-background);color:var(--color-foreground);font-family:var(--font-sans);}${theme.darkMode ? "html{color-scheme:dark;--color-background:#111827;--color-foreground:#f3f4f6;--color-heading:#f9fafb;--color-card:#1f2937;}body{background:var(--color-background);color:var(--color-foreground);}" : ""}`
  return <style dangerouslySetInnerHTML={{ __html: css }} />
}
