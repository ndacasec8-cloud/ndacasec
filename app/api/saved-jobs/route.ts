import { NextResponse } from "next/server"
import { requireGatedAccess, requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  listSavedOpportunities,
  saveOpportunity,
  unsaveOpportunity,
} from "@/server/services/saved-jobs"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("opportunity.read_open", request.headers)
    await requireGatedAccess(request.headers)
    return NextResponse.json({ rows: await listSavedOpportunities(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("opportunity.read_open", request.headers)
    await requireGatedAccess(request.headers)
    const body = (await request.json()) as { opportunityId?: string }
    if (!body.opportunityId) {
      return NextResponse.json({ error: "Opportunity is required" }, { status: 400 })
    }
    return NextResponse.json(await saveOpportunity(session.account, body.opportunityId))
  } catch (error) {
    return handleRouteError(error)
  }
}

export const DELETE = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("opportunity.read_open", request.headers)
    await requireGatedAccess(request.headers)
    const opportunityId = new URL(request.url).searchParams.get("opportunityId")
    if (!opportunityId) {
      return NextResponse.json({ error: "Opportunity is required" }, { status: 400 })
    }
    return NextResponse.json(await unsaveOpportunity(session.account, opportunityId))
  } catch (error) {
    return handleRouteError(error)
  }
}
