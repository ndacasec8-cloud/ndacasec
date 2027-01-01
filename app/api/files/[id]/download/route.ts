import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { handleRouteError } from "@/server/http"
import { requestDownload } from "@/server/services/documents"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requirePermission("document.self", request.headers)
    const { id } = await context.params
    const result = await requestDownload({
      documentId: id,
      actorAccountId: session.account.id,
      actorUserId: session.userId,
      canReadAny: session.permissions.includes("document.read_any"),
      viewer: session.account,
    })
    return NextResponse.json({
      download: result.download,
      filename: result.filename,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
