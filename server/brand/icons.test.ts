import sharp from "sharp"
import { describe, expect, it } from "vitest"
import { buildIconSet, monogramSvg } from "@/server/brand/icons"
import { chooseFaviconSrc } from "@/server/brand/published-icons"

describe("site icons", () => {
  it("builds a multi-size favicon, square icons, and a padded apple icon", async () => {
    const icons = await buildIconSet({
      source: monogramSvg("AB", "#123456"),
      background: "#123456",
    })
    expect(icons.favicon.readUInt16LE(2)).toBe(1)
    expect(icons.favicon.readUInt16LE(4)).toBe(3)
    expect(icons.favicon.subarray(0, 4).equals(Buffer.from([0, 0, 1, 0]))).toBe(true)
    expect(await sharp(icons.icon192).metadata()).toMatchObject({ width: 192, height: 192, format: "png" })
    expect(await sharp(icons.icon512).metadata()).toMatchObject({ width: 512, height: 512, format: "png" })
    expect(await sharp(icons.apple).metadata()).toMatchObject({ width: 180, height: 180, format: "png" })
  })

  it("uses the logo, a custom favicon, or neither according to the toggle", () => {
    const logo = "/api/brand/logo-abc"
    const favicon = "/api/brand/favicon-xyz"
    expect(chooseFaviconSrc({ logoSrc: logo, faviconSrc: favicon, useLogoAsFavicon: true })).toBe(logo)
    expect(chooseFaviconSrc({ logoSrc: logo, faviconSrc: favicon, useLogoAsFavicon: false })).toBe(favicon)
    expect(chooseFaviconSrc({ logoSrc: logo, faviconSrc: "", useLogoAsFavicon: false })).toBe("")
    expect(chooseFaviconSrc({ logoSrc: "/images/hero-bg.jpg", faviconSrc: "/images/hero-bg.jpg", useLogoAsFavicon: true })).toBe("")
  })
})
