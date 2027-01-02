import sharp from "sharp"
import { describe, expect, it } from "vitest"
import { processBrandImage } from "@/server/brand/process-image"

const jpeg = async (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: "#336699" },
  })
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer()

const transparentPng = async () => {
  const logo = await sharp({
    create: { width: 40, height: 20, channels: 4, background: { r: 10, g: 80, b: 70, alpha: 1 } },
  })
    .png()
    .toBuffer()
  return sharp({
    create: { width: 80, height: 60, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: logo, left: 20, top: 20 }])
    .png()
    .toBuffer()
}

describe("brand image processing", () => {
  it("auto-orients, strips metadata, and stores an opaque image as WebP", async () => {
    const processed = await processBrandImage(await jpeg(612, 408))
    expect(processed.contentType).toBe("image/webp")
    expect(processed.height).toBe(512)
    expect(processed.width).toBeLessThan(processed.height)
    const meta = await sharp(processed.bytes).metadata()
    expect(meta.format).toBe("webp")
    expect(meta.orientation).toBeUndefined()
    expect(meta.exif).toBeUndefined()
    expect(processed.warnings.some((warning) => warning.includes("transparent"))).toBe(true)
  })

  it("trims transparent padding and keeps PNG", async () => {
    const processed = await processBrandImage(await transparentPng(), { trimTransparent: true })
    expect(processed.contentType).toBe("image/png")
    expect(processed.width).toBe(40)
    expect(processed.height).toBe(20)
    expect(processed.warnings.some((warning) => warning.includes("very small"))).toBe(true)
  })

  it("does not enlarge a small image", async () => {
    const processed = await processBrandImage(await jpeg(120, 80))
    expect(Math.max(processed.width, processed.height)).toBe(120)
  })
})
