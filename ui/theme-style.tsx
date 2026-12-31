import { getLiveTheme } from "@/server/services/overlay"

export const ThemeStyle = async () => {
  const theme = await getLiveTheme()
  const css = `:root{--color-primary:${theme.colors.primary};--color-on-primary:${theme.colors.onPrimary};--color-secondary:${theme.colors.secondary};--color-accent:${theme.colors.accent};--color-background:${theme.colors.background};--color-foreground:${theme.colors.foreground};--color-muted:${theme.colors.muted};--color-border:${theme.colors.border};--color-destructive:${theme.colors.destructive};--color-ring:${theme.colors.ring};--color-card:${theme.colors.card};--font-sans:${theme.fonts.sans};--font-display:${theme.fonts.display};--radius:${theme.radius};}${theme.darkMode ? "html{color-scheme:dark;}" : ""}${theme.customCss}`
  return <style dangerouslySetInnerHTML={{ __html: css }} />
}
