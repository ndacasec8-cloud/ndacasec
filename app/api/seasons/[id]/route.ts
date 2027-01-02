import { NextResponse } from "next/server"
import { requireSession } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  attachOpportunityToSeason,
  closeSeason,
  listSeasonOpportunities,
  seasonReport,
  updateSeason,
} from "@/server/services/seasons"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    const session = await requireSession(request.headers)
    const { id } = await context.params
    if (new URL(request.url).searchParams.get("report") === "1") {
      return NextResponse.json(await seasonReport(session.account, id))
    }
    return NextResponse.json({ rows: await listSeasonOpportunities(id, session.account) })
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
      action?: "close" | "attach" | "update"
      opportunityId?: string
      name?: string
      startsAt?: string
      endsAt?: string
      eligibility?: Record<string, unknown>
      organisationIds?: string[]
    }
    if (body.action === "close") {
      return NextResponse.json(await closeSeason(session.account, id))
    }
    if (body.action === "attach" && body.opportunityId) {
      return NextResponse.json(
        await attachOpportunityToSeason({
          actor: session.account,
          seasonId: id,
          opportunityId: body.opportunityId,
        }),
      )
    }
    if (body.action === "update") {
      if (!body.name || !body.startsAt || !body.endsAt) {
        return NextResponse.json({ error: "Season details are required" }, { status: 400 })
      }
      return NextResponse.json(
        await updateSeason({
          actor: session.account,
          seasonId: id,
          name: body.name,
          startsAt: body.startsAt,
          endsAt: body.endsAt,
          eligibility: body.eligibility,
          organisationIds: body.organisationIds,
        }),
      )
    }
    return NextResponse.json({ error: "Action is required" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
