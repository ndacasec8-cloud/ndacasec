import sharp from "sharp"

export type IconSet = {
  favicon: Buffer
  icon192: Buffer
  icon512: Buffer
  apple: Buffer
}

const escapeXml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")

export const monogramSvg = (shortName: string, background: string, foreground = "#FFFFFF") => {
  const letters = escapeXml(shortName.trim().slice(0, 4) || "CP")
  const size = letters.length > 3 ? 140 : letters.length > 2 ? 180 : 220
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
      <rect width="512" height="512" fill="${background}"/>
      <text x="256" y="256" text-anchor="middle" dominant-baseline="central" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="700" fill="${foreground}">${letters}</text>
    </svg>`,
  )
}

const canvasBackground = (background?: string) =>
  !background || background === "transparent" ? { r: 0, g: 0, b: 0, alpha: 0 } : background

const paddedPng = async (source: Buffer, size: number, background?: string, inset = 0.12) => {
  const pad = Math.max(1, Math.round(size * inset))
  const inner = Math.max(1, size - pad * 2)
  const logo = await sharp(source, { failOn: "none" })
    .rotate()
    .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
  const placed = await sharp(logo).metadata()
  const width = placed.width ?? inner
  const height = placed.height ?? inner
  return sharp({
    create: { width: size, height: size, channels: 4, background: canvasBackground(background) },
  })
    .composite([{ input: logo, top: Math.round((size - height) / 2), left: Math.round((size - width) / 2) }])
    .png()
    .toBuffer()
}

const pngToIco = (images: { size: number; png: Buffer }[]) => {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  const entries: Buffer[] = []
  let offset = 6 + images.length * 16
  for (const image of images) {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(image.size >= 256 ? 0 : image.size, 0)
    entry.writeUInt8(image.size >= 256 ? 0 : image.size, 1)
    entry.writeUInt8(0, 2)
    entry.writeUInt8(0, 3)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(image.png.length, 8)
    entry.writeUInt32LE(offset, 12)
    entries.push(entry)
    offset += image.png.length
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.png)])
}

export const buildIconSet = async (input: {
  source: Buffer
  background?: string
}): Promise<IconSet> => {
  const background = input.background
  const [png16, png32, png48, icon192, icon512, apple] = await Promise.all([
    paddedPng(input.source, 16, background, 0.08),
    paddedPng(input.source, 32, background, 0.1),
    paddedPng(input.source, 48, background, 0.1),
    paddedPng(input.source, 192, background, 0.12),
    paddedPng(input.source, 512, background, 0.12),
    paddedPng(input.source, 180, background, 0.14),
  ])
  return {
    favicon: pngToIco([
      { size: 16, png: png16 },
      { size: 32, png: png32 },
      { size: 48, png: png48 },
    ]),
    icon192,
    icon512,
    apple,
  }
}
