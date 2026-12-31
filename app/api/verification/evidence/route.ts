import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { attachEvidence } from "@/server/services/verification"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const body = (await request.json()) as { documentId?: string }
    if (!body.documentId) {
      return NextResponse.json({ error: "Document identifier is required" }, { status: 400 })
    }
    await attachEvidence(session.account, body.documentId)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
