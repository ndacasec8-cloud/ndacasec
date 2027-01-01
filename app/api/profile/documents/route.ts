import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { isProfileDocumentKind } from "@/server/services/document-packs"
import { attachProfileDocument, removeProfileDocument } from "@/server/services/profiles"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("profile.self", request.headers)
    const body = (await request.json()) as { documentId?: string; kind?: string }
    if (!body.documentId || !body.kind || !isProfileDocumentKind(body.kind)) {
      return NextResponse.json({ error: "Document identifier and kind are required" }, { status: 400 })
    }
    return NextResponse.json(
      await attachProfileDocument({
        account: session.account,
        documentId: body.documentId,
        kind: body.kind,
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}

export const DELETE = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("profile.self", request.headers)
    const documentId = new URL(request.url).searchParams.get("documentId")
    if (!documentId) {
      return NextResponse.json({ error: "Document identifier is required" }, { status: 400 })
    }
    await removeProfileDocument(session.account, documentId)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
