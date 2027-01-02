import { NextResponse } from "next/server"
import { requirePermission, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { listOpenSlots, listStaffSlots, publishSlot } from "@/server/services/counselling"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (session.permissions.includes("booking.manage")) {
      return NextResponse.json({ rows: await listStaffSlots(session.account) })
    }
    if (session.permissions.includes("booking.self")) {
      return NextResponse.json({ rows: await listOpenSlots() })
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("booking.manage", request.headers)
    const body = (await request.json()) as {
      startsAt?: string
      endsAt?: string
      mode?: string
      locationOrLink?: string
    }
    if (!body.startsAt || !body.endsAt) {
      return NextResponse.json({ error: "Slot times are required" }, { status: 400 })
    }
    return NextResponse.json(
      await publishSlot({
        actor: session.account,
        startsAt: body.startsAt,
        endsAt: body.endsAt,
        mode: body.mode === "online" || body.mode === "in_person" ? body.mode : undefined,
        locationOrLink: body.locationOrLink,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
