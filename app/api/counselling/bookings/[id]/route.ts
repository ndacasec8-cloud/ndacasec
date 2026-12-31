import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { cancelBooking, rescheduleBooking, reviewBooking } from "@/server/services/counselling"

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const { id } = await context.params
    const body = (await request.json()) as {
      action?: "approve" | "reject" | "complete" | "cancel" | "reschedule"
      meetingLink?: string
      staffNote?: string
      newSlotId?: string
    }
    if (body.action === "cancel") {
      return NextResponse.json(await cancelBooking(session.account, id))
    }
    if (body.action === "reschedule" && body.newSlotId) {
      return NextResponse.json(
        await rescheduleBooking({
          actor: session.account,
          bookingId: id,
          newSlotId: body.newSlotId,
        }),
      )
    }
    if (!session.permissions.includes("booking.manage")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    if (body.action === "approve" || body.action === "reject" || body.action === "complete") {
      return NextResponse.json(
        await reviewBooking({
          actor: session.account,
          bookingId: id,
          decision:
            body.action === "approve"
              ? "approved"
              : body.action === "reject"
                ? "rejected"
                : "completed",
          meetingLink: body.meetingLink,
          staffNote: body.staffNote,
        }),
      )
    }
    return NextResponse.json({ error: "Action is required" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
