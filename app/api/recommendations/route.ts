import { NextResponse } from "next/server"
import { requireGatedAccess, requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { dismissRecommendation, listRecommendations } from "@/server/services/recommendations"

export const GET = async (request: Request) => {
  try {
    const session = await requirePermission("opportunity.read_open", request.headers)
    await requireGatedAccess(request.headers)
    return NextResponse.json({ rows: await listRecommendations(session.account) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("opportunity.read_open", request.headers)
    await requireGatedAccess(request.headers)
    const body = (await request.json()) as { opportunityId?: string; action?: "dismiss" }
    if (body.action !== "dismiss" || !body.opportunityId) {
      return NextResponse.json({ error: "Dismissal details are required" }, { status: 400 })
    }
    return NextResponse.json(await dismissRecommendation(session.account, body.opportunityId))
  } catch (error) {
    return handleRouteError(error)
  }
}
