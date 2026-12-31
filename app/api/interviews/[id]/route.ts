import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { cancelInterview, rescheduleInterview } from "@/server/services/recruitment"

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    if (
      !session.permissions.includes("interview.own") &&
      !session.permissions.includes("applications.oversee")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    const { id } = await context.params
    const body = (await request.json()) as {
      action?: "reschedule" | "cancel"
      scheduledAt?: string
      locationOrLink?: string
      instructions?: string
    }
    if (body.action === "cancel") {
      return NextResponse.json(await cancelInterview(session.account, id))
    }
    if (body.action === "reschedule" && body.scheduledAt) {
      return NextResponse.json(
        await rescheduleInterview({
          actor: session.account,
          interviewId: id,
          scheduledAt: body.scheduledAt,
          locationOrLink: body.locationOrLink,
          instructions: body.instructions,
        }),
      )
    }
    return NextResponse.json({ error: "Action is required" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
