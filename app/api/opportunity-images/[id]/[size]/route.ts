import { NextResponse } from "next/server"
import { handleRouteError } from "@/server/http"
import { readOpportunityImage } from "@/server/services/media-images"

export const GET = async (
  _request: Request,
  context: { params: Promise<{ id: string; size: string }> },
) => {
  try {
    const { id, size } = await context.params
    const parsed = size === "480" ? "480" : size === "1600" ? "1600" : null
    if (!parsed) return new NextResponse(null, { status: 404 })
    const file = await readOpportunityImage(id, parsed)
    if (!file) return new NextResponse(null, { status: 404 })
    return new NextResponse(Buffer.from(file.bytes), {
      headers: {
        "content-type": "image/webp",
        "cache-control": "public, max-age=31536000, immutable",
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
