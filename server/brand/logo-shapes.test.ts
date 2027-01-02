import sharp from "sharp"
import { describe, expect, it } from "vitest"
import { buildIconSet } from "@/server/brand/icons"
import { processBrandImage } from "@/server/brand/process-image"
import { overlayDocumentSchema } from "@/server/customiser/validate"
import { defaultOverlayDocument } from "@/server/customiser/document"

const svgLogo = (body: string, width: number, height: number) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`)

const shapes = {
  round: svgLogo('<circle cx="64" cy="64" r="56" fill="#1d4f7a"/>', 128, 128),
  square: svgLogo('<rect x="8" y="8" width="112" height="112" fill="#1d4f7a"/>', 128, 128),
  wide: svgLogo('<rect x="4" y="28" width="248" height="40" rx="6" fill="#1d4f7a"/>', 256, 96),
  tall: svgLogo('<rect x="28" y="4" width="40" height="248" rx="6" fill="#1d4f7a"/>', 96, 256),
  triangle: svgLogo('<polygon points="64,8 120,120 8,120" fill="#1d4f7a"/>', 128, 128),
  irregular: svgLogo('<path d="M20 70 C20 20, 70 10, 90 40 C130 20, 150 80, 110 110 C70 140, 10 120, 20 70 Z" fill="#1d4f7a"/>', 160, 150),
} as const

const opaqueBounds = async (bytes: Buffer) => {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let minX = info.width
  let minY = info.height
  let maxX = 0
  let maxY = 0
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const alpha = data[(y * info.width + x) * 4 + 3]
      if (alpha > 16) {
        minX = Math.min(minX, x)
        minY = Math.min(minY, y)
        maxX = Math.max(maxX, x)
        maxY = Math.max(maxY, y)
      }
    }
  }
  return { width: maxX - minX + 1, height: maxY - minY + 1, minX, minY, maxX, maxY, canvas: info.width }
}

describe("logo shapes", () => {
  for (const [name, source] of Object.entries(shapes)) {
    it(`keeps a ${name} logo uncropped and centres it on a padded favicon`, async () => {
      const processed = await processBrandImage(source, { trimTransparent: true })
      expect(processed.contentType).toBe("image/png")
      const sourceBounds = await opaqueBounds(await sharp(source).png().toBuffer())
      const sourceRatio = sourceBounds.width / sourceBounds.height
      const processedBounds = await opaqueBounds(Buffer.from(processed.bytes))
      const processedRatio = processedBounds.width / processedBounds.height
      expect(Math.abs(sourceRatio - processedRatio)).toBeLessThan(0.15)

      const icons = await buildIconSet({ source: Buffer.from(processed.bytes), background: "transparent" })
      const icon = await opaqueBounds(icons.icon192)
      expect(icon.canvas).toBe(192)
      expect(icon.minX).toBeGreaterThan(4)
      expect(icon.minY).toBeGreaterThan(4)
      expect(icon.maxX).toBeLessThan(188)
      expect(icon.maxY).toBeLessThan(188)
      const iconRatio = icon.width / icon.height
      expect(Math.abs(sourceRatio - iconRatio)).toBeLessThan(0.2)
    })
  }

  it("accepts a transparent favicon background", () => {
    const document = defaultOverlayDocument()
    document.identity.faviconBackground = "transparent"
    expect(overlayDocumentSchema.parse(document).identity.faviconBackground).toBe("transparent")
  })
})
