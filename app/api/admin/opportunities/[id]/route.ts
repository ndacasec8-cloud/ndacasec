import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { reviewOpportunity, updateOpportunity, type OpportunityInput } from "@/server/services/opportunities"

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("opportunities.manage", request.headers)
    const { id } = await context.params
    const body = (await request.json()) as OpportunityInput & {
      action?: "update"
      decision?: "approved" | "rejected" | "paused" | "closed"
      reason?: string
    }
    if (body.action === "update" || (body.title && !body.decision)) {
      const updated = await updateOpportunity(session.account, id, body)
      return NextResponse.json(updated)
    }
    if (!body.decision) {
      return NextResponse.json({ error: "Decision is required" }, { status: 400 })
    }
    await reviewOpportunity({
      opportunityId: id,
      decision: body.decision,
      reason: body.reason,
      actor: session.account,
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
