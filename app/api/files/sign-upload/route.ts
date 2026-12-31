import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { requestUpload } from "@/server/services/documents"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("document.self", request.headers)
    const body = (await request.json()) as {
      filename?: string
      contentType?: string
      byteSize?: number
      purpose?: string
    }
    if (!body.filename || !body.contentType || !body.byteSize || !body.purpose) {
      return NextResponse.json({ error: "Upload details are incomplete" }, { status: 400 })
    }
    const grant = await requestUpload({
      ownerAccountId: session.account.id,
      actorUserId: session.userId,
      filename: body.filename,
      contentType: body.contentType,
      byteSize: body.byteSize,
      purpose: body.purpose,
    })
    return NextResponse.json(grant)
  } catch (error) {
    return handleRouteError(error)
  }
}
