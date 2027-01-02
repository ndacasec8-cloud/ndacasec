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

const squarePng = async (source: Buffer, size: number, background?: string) => {
  const image = sharp(source, { failOn: "none" }).rotate().resize(size, size, {
    fit: "contain",
    background: background ?? { r: 0, g: 0, b: 0, alpha: 0 },
  })
  return image.png().toBuffer()
}

const paddedPng = async (source: Buffer, size: number, background: string) => {
  const inner = Math.round(size * 0.72)
  const pad = Math.round((size - inner) / 2)
  const logo = await sharp(source, { failOn: "none" })
    .rotate()
    .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
  return sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([{ input: logo, top: pad, left: pad }])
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
  background: string
}): Promise<IconSet> => {
  const [png16, png32, png48, icon192, icon512, apple] = await Promise.all([
    squarePng(input.source, 16),
    squarePng(input.source, 32),
    squarePng(input.source, 48),
    squarePng(input.source, 192),
    squarePng(input.source, 512),
    paddedPng(input.source, 180, input.background),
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
