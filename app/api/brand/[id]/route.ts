import { NextResponse } from "next/server"
import { handleRouteError } from "@/server/http"
import { isVersionedBrandAsset, readBrandAsset } from "@/server/services/brand-assets"

export const GET = async (
  _request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const { id } = await context.params
    const asset = await readBrandAsset(id)
    if (!asset) {
      return NextResponse.json({ error: "Content not found" }, { status: 404 })
    }
    return new NextResponse(Buffer.from(asset.bytes), {
      headers: {
        "content-type": asset.contentType,
        "cache-control": isVersionedBrandAsset(id)
          ? "public, max-age=31536000, immutable"
          : "public, max-age=60",
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
