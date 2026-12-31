import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  claimClinicCase,
  getClinicCase,
  resubmitClinicCase,
  reviewClinicCase,
} from "@/server/services/clinic"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requireSession(request.headers)
    const { id } = await context.params
    return NextResponse.json(await getClinicCase(session.account, id))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const { id } = await context.params
    const body = (await request.json()) as {
      action?: "claim" | "needs_revision" | "accepted" | "resubmit"
      comment?: string
      documentId?: string
      cvId?: string
      note?: string
    }
    if (body.action === "resubmit") {
      return NextResponse.json(
        await resubmitClinicCase({
          account: session.account,
          caseId: id,
          documentId: body.documentId,
          cvId: body.cvId,
          note: body.note,
        }),
      )
    }
    if (!session.permissions.includes("clinic.review")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    if (body.action === "claim") {
      return NextResponse.json(await claimClinicCase(session.account, id))
    }
    if ((body.action === "needs_revision" || body.action === "accepted") && body.comment) {
      return NextResponse.json(
        await reviewClinicCase({
          actor: session.account,
          caseId: id,
          decision: body.action,
          comment: body.comment,
        }),
      )
    }
    return NextResponse.json({ error: "Action is required" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
