import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  addLogEntry,
  completePlacement,
  getSiwesForViewer,
  recordMidpoint,
  reviewSiwesRequest,
  submitEvaluation,
  submitFinalReport,
  submitPlacementDetails,
} from "@/server/services/siwes"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requireSession(request.headers)
    const { id } = await context.params
    return NextResponse.json(await getSiwesForViewer(id, session.account))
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
    const body = (await request.json()) as Record<string, string | number | undefined>
    if (body.action === "review" && (body.decision === "request_approved" || body.decision === "rejected")) {
      return NextResponse.json(
        await reviewSiwesRequest({
          actor: session.account,
          placementId: id,
          decision: body.decision,
          remarks: typeof body.remarks === "string" ? body.remarks : undefined,
        }),
      )
    }
    if (body.action === "placement") {
      return NextResponse.json(
        await submitPlacementDetails({
          account: session.account,
          placementId: id,
          organisationName: String(body.organisationName ?? ""),
          supervisorName: String(body.supervisorName ?? ""),
          startsOn: String(body.startsOn ?? ""),
          endsOn: String(body.endsOn ?? ""),
          organisationId: typeof body.organisationId === "string" ? body.organisationId : undefined,
          evaluatorAccountId:
            typeof body.evaluatorAccountId === "string" ? body.evaluatorAccountId : undefined,
          placementDocumentId:
            typeof body.placementDocumentId === "string" ? body.placementDocumentId : undefined,
        }),
      )
    }
    if (body.action === "log") {
      return NextResponse.json(
        await addLogEntry({
          account: session.account,
          placementId: id,
          entryDate: String(body.entryDate ?? ""),
          activity: String(body.activity ?? ""),
        }),
      )
    }
    if (body.action === "midpoint") {
      return NextResponse.json(
        await recordMidpoint({
          actor: session.account,
          placementId: id,
          comment: String(body.comment ?? ""),
        }),
      )
    }
    if (body.action === "report") {
      return NextResponse.json(
        await submitFinalReport({
          account: session.account,
          placementId: id,
          reportDocumentId: String(body.reportDocumentId ?? ""),
        }),
      )
    }
    if (body.action === "evaluate") {
      return NextResponse.json(
        await submitEvaluation({
          actor: session.account,
          placementId: id,
          comments: String(body.comments ?? ""),
          score: typeof body.score === "number" ? body.score : undefined,
          documentId: typeof body.documentId === "string" ? body.documentId : undefined,
        }),
      )
    }
    if (body.action === "complete" && (body.status === "completed" || body.status === "incomplete")) {
      return NextResponse.json(
        await completePlacement({
          actor: session.account,
          placementId: id,
          status: body.status,
          remarks: typeof body.remarks === "string" ? body.remarks : undefined,
        }),
      )
    }
    return NextResponse.json({ error: "Action is required" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
