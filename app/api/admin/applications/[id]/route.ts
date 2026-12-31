import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { getApplicationForViewer } from "@/server/services/applications"
import { pauseListingForOversight, recordCentreNote } from "@/server/services/recruitment"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requirePermission("applications.oversee", request.headers)
    const { id } = await context.params
    return NextResponse.json(await getApplicationForViewer(id, session.account))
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
    const session = await requirePermission("applications.oversee", request.headers)
    const { id } = await context.params
    const body = (await request.json()) as {
      action?: "centre_note" | "pause_listing"
      note?: string
      opportunityId?: string
      reason?: string
    }
    if (body.action === "centre_note" && body.note) {
      return NextResponse.json(
        await recordCentreNote({
          actor: session.account,
          applicationId: id,
          note: body.note,
        }),
      )
    }
    if (body.action === "pause_listing" && body.opportunityId) {
      return NextResponse.json(
        await pauseListingForOversight({
          actor: session.account,
          opportunityId: body.opportunityId,
          reason: body.reason,
        }),
      )
    }
    return NextResponse.json({ error: "Action is required" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
