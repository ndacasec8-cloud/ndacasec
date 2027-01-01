import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { requestDownload, storeUploadContent } from "@/server/services/documents"

export const PUT = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("document.self", request.headers)
    const { id } = await context.params
    const bytes = new Uint8Array(await request.arrayBuffer())
    const result = await storeUploadContent({
      documentId: id,
      actorAccountId: session.account.id,
      bytes,
    })
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requirePermission("document.self", request.headers)
    const { id } = await context.params
    const file = await requestDownload({
      documentId: id,
      actorAccountId: session.account.id,
      actorUserId: session.userId,
      canReadAny: session.permissions.includes("document.read_any"),
      viewer: session.account,
    })
    return new NextResponse(Buffer.from(file.bytes), {
      headers: {
        "content-type": file.contentType,
        "content-disposition": `attachment; filename="${file.filename}"`,
        "cache-control": "private, no-store",
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
