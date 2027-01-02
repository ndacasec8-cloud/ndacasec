import { NextResponse } from "next/server"
import { publishedIcons } from "@/server/brand/published-icons"
import { getPublishedVersion } from "@/server/services/overlay"

export const dynamic = "force-dynamic"
export const revalidate = 0

export const GET = async () => {
  const version = await getPublishedVersion()
  const { icons } = await publishedIcons(version)
  return new NextResponse(new Uint8Array(icons.favicon), {
    headers: {
      "content-type": "image/x-icon",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  })
}
