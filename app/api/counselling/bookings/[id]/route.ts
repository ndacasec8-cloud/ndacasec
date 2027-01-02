import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  assignBookingCounsellor,
  cancelBooking,
  rescheduleBooking,
  reviewBooking,
} from "@/server/services/counselling"

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    const { id } = await context.params
    const body = (await request.json()) as {
      action?: "approve" | "reject" | "complete" | "cancel" | "reschedule" | "claim"
      meetingLink?: string
      staffNote?: string
      newSlotId?: string
      preferredDate?: string
      preferredTime?: string
      confirmedStartsAt?: string
      confirmedEndsAt?: string
      providerAccountId?: string
      mode?: "in_person" | "online"
      locationOrLink?: string
    }
    if (body.action === "cancel") {
      return NextResponse.json(await cancelBooking(session.account, id))
    }
    if (body.action === "reschedule") {
      return NextResponse.json(
        await rescheduleBooking({
          actor: session.account,
          bookingId: id,
          newSlotId: body.newSlotId,
          preferredDate: body.preferredDate,
          preferredTime: body.preferredTime,
          confirmedStartsAt: body.confirmedStartsAt,
          confirmedEndsAt: body.confirmedEndsAt,
          staffNote: body.staffNote,
        }),
      )
    }
    if (!session.permissions.includes("booking.manage")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    if (body.action === "claim") {
      return NextResponse.json(
        await assignBookingCounsellor({
          actor: session.account,
          bookingId: id,
          providerAccountId: body.providerAccountId,
        }),
      )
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
          confirmedStartsAt: body.confirmedStartsAt,
          confirmedEndsAt: body.confirmedEndsAt,
          mode: body.mode,
          locationOrLink: body.locationOrLink,
        }),
      )
    }
    return NextResponse.json({ error: "Action is required" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
