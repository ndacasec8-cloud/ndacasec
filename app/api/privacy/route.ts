import { NextResponse } from "next/server"
import { requirePermission, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  fulfilPrivacyRequest,
  listOwnPrivacyRequests,
  listPrivacyQueue,
  submitPrivacyRequest,
} from "@/server/services/privacy"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (session.account.role === "casec_admin") {
      return NextResponse.json({ rows: await listPrivacyQueue(session.account) })
    }
    return NextResponse.json({ rows: await listOwnPrivacyRequests(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const body = (await request.json()) as {
      kind?: "export" | "correction" | "deletion"
      details?: string
      requestId?: string
      decision?: "fulfilled" | "rejected"
      outcome?: string
    }
    if (body.requestId && body.decision) {
      await requirePermission("users.manage", request.headers)
      return NextResponse.json(
        await fulfilPrivacyRequest({
          actor: session.account,
          requestId: body.requestId,
          decision: body.decision,
          outcome: body.outcome,
        }),
      )
    }
    if (!body.kind) {
      return NextResponse.json({ error: "Request kind is required" }, { status: 400 })
    }
    return NextResponse.json(
      await submitPrivacyRequest({
        account: session.account,
        kind: body.kind,
        details: body.details,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
