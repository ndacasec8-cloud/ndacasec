import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { reviewEmployer } from "@/server/services/employers"

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("employers.manage", request.headers)
    const { id } = await context.params
    const body = (await request.json()) as {
      decision?: "approved" | "rejected" | "suspended" | "deactivated"
      reason?: string
    }
    if (!body.decision) {
      return NextResponse.json({ error: "Decision is required" }, { status: 400 })
    }
    await reviewEmployer({
      organisationId: id,
      decision: body.decision,
      reason: body.reason,
      actor: session.account,
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
