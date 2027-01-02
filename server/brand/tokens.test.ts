import { describe, expect, it } from "vitest"
import { defaultOverlayDocument } from "@/server/customiser/document"
import { headerTokenCss, headerTokens } from "@/server/brand/tokens"
import { schoolTheme } from "@/school/theme"

describe("header colour tokens", () => {
  it("defaults the header to the current primary colours", () => {
    const theme = defaultOverlayDocument().theme
    expect(headerTokens(theme)).toEqual({
      background: schoolTheme.colors.primary,
      text: schoolTheme.colors.onPrimary,
      activeBackground: schoolTheme.colors.primaryDark,
      activeText: schoolTheme.colors.onPrimary,
      buttonBackground: schoolTheme.colors.primaryDark,
      buttonText: schoolTheme.colors.onPrimary,
    })
  })

  it("maps edited tokens onto header CSS variables", () => {
    const theme = {
      ...defaultOverlayDocument().theme,
      headerBackground: "#112233",
      headerText: "#fefefe",
      headerActiveBackground: "#445566",
      headerActiveText: "#ffffff",
      headerButtonBackground: "#778899",
      headerButtonText: "#101010",
    }
    expect(headerTokenCss(theme)).toContain("--color-header:#112233")
    expect(headerTokenCss(theme)).toContain("--color-header-button:#778899")
    expect(headerTokenCss(theme)).not.toContain("--color-primary:")
  })
})
