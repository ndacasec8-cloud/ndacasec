import { schoolConfig } from "@/school/school.config"
import { buildIconSet, monogramSvg, type IconSet } from "@/server/brand/icons"
import { getPublishedDocument } from "@/server/services/overlay"
import { readBrandAsset } from "@/server/services/brand-assets"

const brandId = (src: string) => {
  const match = src.match(/^\/api\/brand\/([A-Za-z0-9-]+)$/)
  return match?.[1] ?? null
}

export const isCustomBrandSrc = (src: string) =>
  Boolean(src) && src !== schoolConfig.logoSrc && !src.endsWith("/images/hero-bg.jpg")

export const chooseFaviconSrc = (identity: {
  logoSrc: string
  faviconSrc: string
  useLogoAsFavicon: boolean
}) => {
  if (identity.useLogoAsFavicon && isCustomBrandSrc(identity.logoSrc)) return identity.logoSrc
  if (isCustomBrandSrc(identity.faviconSrc)) return identity.faviconSrc
  return ""
}

export const publishedIconSource = async () => {
  const document = await getPublishedDocument()
  const chosen = chooseFaviconSrc(document.identity)
  const id = chosen ? brandId(chosen) : null
  const asset = id ? await readBrandAsset(id) : null
  const background = document.identity.faviconBackground || document.theme.primary
  const source = asset ? Buffer.from(asset.bytes) : monogramSvg(document.identity.shortName, background)
  return {
    document,
    source,
    background,
  }
}

let cached: { key: string; icons: IconSet } | null = null

export const publishedIcons = async (version: number) => {
  const { document, source, background } = await publishedIconSource()
  const key = `${version}:${document.identity.logoSrc}:${document.identity.faviconSrc}:${document.identity.useLogoAsFavicon}:${background}:${document.identity.shortName}`
  if (cached?.key === key) return { document, icons: cached.icons }
  const icons = await buildIconSet({ source, background })
  cached = { key, icons }
  return { document, icons }
}
