import { NextResponse } from "next/server"
import { requireGatedAccess, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  listOwnBookings,
  listStaffBookings,
  requestCounsellingBooking,
} from "@/server/services/counselling"
import { getSetting } from "@/server/services/settings"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (session.permissions.includes("booking.manage")) {
      return NextResponse.json({ rows: await listStaffBookings(session.account) })
    }
    if (session.permissions.includes("booking.self")) {
      return NextResponse.json({ rows: await listOwnBookings(session.account) })
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as {
      purpose?: string
      details?: string
      preferredDate?: string
      preferredTime?: string
      guestEmail?: string
      guestName?: string
      requesterAccountId?: string
      providerAccountId?: string
      website?: string
      slotId?: string
    }
    if (!body.purpose || !body.preferredDate || !body.preferredTime) {
      return NextResponse.json(
        { error: "Purpose, preferred date, and preferred time are required" },
        { status: 400 },
      )
    }
    if (body.website?.trim()) {
      return NextResponse.json({ ok: true }, { status: 201 })
    }
    const guestEnabled = Boolean(await getSetting("guestCounsellingEnabled"))
    if (body.guestEmail && guestEnabled) {
      return NextResponse.json(
        await requestCounsellingBooking({
          purpose: body.purpose,
          details: body.details,
          preferredDate: body.preferredDate,
          preferredTime: body.preferredTime,
          guestEmail: body.guestEmail,
          guestName: body.guestName,
        }),
        { status: 201 },
      )
    }
    const session = await requireGatedAccess(request.headers)
    const canSelf = session.permissions.includes("booking.self")
    const canManage = session.permissions.includes("booking.manage")
    if (!canSelf && !canManage) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    return NextResponse.json(
      await requestCounsellingBooking({
        actor: session.account,
        purpose: body.purpose,
        details: body.details,
        preferredDate: body.preferredDate,
        preferredTime: body.preferredTime,
        requesterAccountId: body.requesterAccountId,
        providerAccountId: body.providerAccountId,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
