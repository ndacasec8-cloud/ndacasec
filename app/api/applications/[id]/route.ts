import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { getApplicationForViewer, withdrawApplication } from "@/server/services/applications"
import { updateApplicationStatus } from "@/server/services/recruitment"
import type { ApplicationStatus } from "@/server/services/applications"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requireSession(request.headers)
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
    const session = await requireSession(request.headers)
    const { id } = await context.params
    const body = (await request.json()) as {
      action?: "withdraw" | "status"
      status?: ApplicationStatus
      internalNote?: string
      decisionReason?: string
    }
    if (body.action === "withdraw") {
      if (!session.permissions.includes("application.self")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
      return NextResponse.json(await withdrawApplication(session.account, id))
    }
    if (body.action === "status" && body.status) {
      if (
        !session.permissions.includes("application.own_opportunity") &&
        !session.permissions.includes("applications.oversee")
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }
      return NextResponse.json(
        await updateApplicationStatus({
          actor: session.account,
          applicationId: id,
          status: body.status,
          internalNote: body.internalNote,
          decisionReason: body.decisionReason,
        }),
      )
    }
    return NextResponse.json({ error: "Action is required" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
