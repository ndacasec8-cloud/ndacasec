import { NextResponse } from "next/server"
import { getPublishedVersion, getPublishedDocument } from "@/server/services/overlay"

export const dynamic = "force-dynamic"
export const revalidate = 0

export const GET = async () => {
  const [document, version] = await Promise.all([getPublishedDocument(), getPublishedVersion()])
  const bust = `v=${version}`
  return NextResponse.json(
    {
      name: document.identity.centreName,
      short_name: document.identity.shortName,
      start_url: "/",
      display: "standalone",
      background_color: document.theme.background,
      theme_color: document.theme.headerBackground,
      icons: [
        { src: `/icon-192.png?${bust}`, sizes: "192x192", type: "image/png" },
        { src: `/icon-512.png?${bust}`, sizes: "512x512", type: "image/png" },
      ],
    },
    {
      headers: {
        "content-type": "application/manifest+json",
        "cache-control": "public, max-age=0, must-revalidate",
      },
    },
  )
}
