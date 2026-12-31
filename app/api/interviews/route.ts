import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { listOwnInterviews, scheduleInterview } from "@/server/services/recruitment"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    if (session.permissions.includes("application.self")) {
      return NextResponse.json({ rows: await listOwnInterviews(session.account) })
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requireSession(request.headers)
    if (
      !session.permissions.includes("interview.own") &&
      !session.permissions.includes("applications.oversee")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
    const body = (await request.json()) as {
      applicationId?: string
      scheduledAt?: string
      mode?: "in_person" | "virtual" | "phone"
      locationOrLink?: string
      instructions?: string
      durationMinutes?: number
    }
    if (!body.applicationId || !body.scheduledAt || !body.mode || !body.locationOrLink || !body.instructions) {
      return NextResponse.json({ error: "Interview details are required" }, { status: 400 })
    }
    const created = await scheduleInterview({
      actor: session.account,
      applicationId: body.applicationId,
      scheduledAt: body.scheduledAt,
      mode: body.mode,
      locationOrLink: body.locationOrLink,
      instructions: body.instructions,
      durationMinutes: body.durationMinutes,
    })
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
