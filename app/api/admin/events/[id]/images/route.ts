import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { attachEventImage, listEventImages, removeEventImage, reorderEventImages } from "@/server/services/media-images"

export const GET = async (request: Request, context: { params: Promise<{ id: string }> }) => {
  try {
    await requirePermission("content.manage", request.headers)
    const { id } = await context.params
    return NextResponse.json({ rows: await listEventImages(id) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request, context: { params: Promise<{ id: string }> }) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("content.manage", request.headers)
    const { id } = await context.params
    const contentType = request.headers.get("content-type") ?? ""
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as { imageIds?: string[]; removeId?: string }
      if (body.removeId) return NextResponse.json(await removeEventImage(session.account, body.removeId))
      if (body.imageIds) return NextResponse.json({ rows: await reorderEventImages(session.account, id, body.imageIds) })
    }
    const bytes = new Uint8Array(await request.arrayBuffer())
    return NextResponse.json(
      await attachEventImage({
        actor: session.account,
        eventId: id,
        bytes,
        alt: request.headers.get("x-image-alt") ?? undefined,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
