import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { storeBrandAsset } from "@/server/services/brand-assets"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("settings.write", request.headers)
    const form = await request.formData()
    const assetId = String(form.get("assetId") ?? "")
    const file = form.get("file")
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose an image to upload" }, { status: 400 })
    }
    const bytes = new Uint8Array(await file.arrayBuffer())
    return NextResponse.json(await storeBrandAsset({ actor: session.account, assetId, bytes }))
  } catch (error) {
    return handleRouteError(error)
  }
}
