import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { completeUpload } from "@/server/services/documents"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("document.self", request.headers)
    const body = (await request.json()) as { documentId?: string }
    if (!body.documentId) {
      return NextResponse.json({ error: "Document identifier is required" }, { status: 400 })
    }
    const result = await completeUpload({
      documentId: body.documentId,
      actorAccountId: session.account.id,
      actorUserId: session.userId,
      canReadAny: session.permissions.includes("document.read_any"),
    })
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
