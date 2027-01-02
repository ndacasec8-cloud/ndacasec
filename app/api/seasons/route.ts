import { NextResponse } from "next/server"
import { requirePermission, requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { createSeason, listAdminSeasons, listOpenSeasons } from "@/server/services/seasons"
import { isCentreAdmin } from "@/server/auth/roles"

export const GET = async (request: Request) => {
  try {
    const session = await requireSession(request.headers)
    const rows = isCentreAdmin(session.account.role)
      ? await listAdminSeasons(session.account)
      : await listOpenSeasons(session.account)
    return NextResponse.json({ rows })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("opportunities.manage", request.headers)
    const body = (await request.json()) as {
      name?: string
      startsAt?: string
      endsAt?: string
      eligibility?: Record<string, unknown>
      organisationIds?: string[]
    }
    if (!body.name || !body.startsAt || !body.endsAt) {
      return NextResponse.json({ error: "Season details are required" }, { status: 400 })
    }
    return NextResponse.json(
      await createSeason({
        actor: session.account,
        name: body.name,
        startsAt: body.startsAt,
        endsAt: body.endsAt,
        eligibility: body.eligibility,
        organisationIds: body.organisationIds,
      }),
      { status: 201 },
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
