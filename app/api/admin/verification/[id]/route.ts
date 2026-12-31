import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { reviewCase } from "@/server/services/verification"

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("users.manage", request.headers)
    const { id } = await context.params
    const body = (await request.json()) as { decision?: "approved" | "rejected"; reason?: string }
    if (body.decision !== "approved" && body.decision !== "rejected") {
      return NextResponse.json({ error: "Decision is required" }, { status: 400 })
    }
    await reviewCase({
      caseId: id,
      decision: body.decision,
      reason: body.reason,
      actor: session.account,
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
