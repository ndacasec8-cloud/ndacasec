import sharp from "sharp"

export type ProcessedBrandImage = {
  bytes: Uint8Array
  contentType: "image/png" | "image/webp"
  width: number
  height: number
  warnings: string[]
}

const LONG_SIDE = 512

export const processBrandImage = async (
  input: Uint8Array,
  options: { trimTransparent?: boolean } = {},
): Promise<ProcessedBrandImage> => {
  const source = sharp(input, { failOn: "none" }).rotate()
  const before = await source.metadata()
  if (!before.width || !before.height) throw new Error("Brand images must be JPEG, PNG, or WebP")

  let pipeline = sharp(input, { failOn: "none" }).rotate()
  if (options.trimTransparent && before.hasAlpha) {
    pipeline = pipeline.trim({ threshold: 8 })
  }
  pipeline = pipeline.resize({
    width: LONG_SIDE,
    height: LONG_SIDE,
    fit: "inside",
    withoutEnlargement: true,
  })

  const transparent = Boolean(before.hasAlpha)
  const encoded = transparent
    ? await pipeline.png({ compressionLevel: 9 }).toBuffer({ resolveWithObject: true })
    : await pipeline.webp({ quality: 90 }).toBuffer({ resolveWithObject: true })

  const warnings: string[] = []
  const longSide = Math.max(encoded.info.width, encoded.info.height)
  if (longSide < 64) {
    warnings.push("This image is very small and may look blurred in the header.")
  }
  if (!transparent) {
    warnings.push("This image has no transparent background, so it may show a solid box behind the logo.")
  }
  return {
    bytes: new Uint8Array(encoded.data),
    contentType: transparent ? "image/png" : "image/webp",
    width: encoded.info.width,
    height: encoded.info.height,
    warnings,
  }
}
