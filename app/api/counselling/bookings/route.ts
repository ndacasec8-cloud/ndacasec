import { NextResponse } from "next/server"
import { requireGatedAccess, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { bookSlot, listOwnBookings, listStaffBookings } from "@/server/services/counselling"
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
      slotId?: string
      purpose?: string
      details?: string
      guestEmail?: string
      guestName?: string
      website?: string
    }
    if (!body.slotId || !body.purpose) {
      return NextResponse.json({ error: "Slot and purpose are required" }, { status: 400 })
    }
    const guestEnabled = Boolean(await getSetting("guestCounsellingEnabled"))
    if (body.website?.trim()) {
      return NextResponse.json({ ok: true }, { status: 201 })
    }
    if (body.guestEmail && guestEnabled) {
      return NextResponse.json(
        await bookSlot({
          slotId: body.slotId,
          purpose: body.purpose,
          details: body.details,
          guestEmail: body.guestEmail,
          guestName: body.guestName,
        }),
        { status: 201 },
      )
    }
    const session = await requireGatedAccess(request.headers)
    if (!session.permissions.includes("booking.self")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    return NextResponse.json(
      await bookSlot({
        account: session.account,
        slotId: body.slotId,
        purpose: body.purpose,
        details: body.details,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
