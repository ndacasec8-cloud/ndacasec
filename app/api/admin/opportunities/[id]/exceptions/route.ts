import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { grantDeadlineException, listDeadlineExceptions } from "@/server/services/applications"

export const GET = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    await requirePermission("applications.oversee", request.headers)
    const { id } = await context.params
    return NextResponse.json({ rows: await listDeadlineExceptions(id) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const POST = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("applications.oversee", request.headers)
    const { id } = await context.params
    const body = (await request.json()) as {
      applicantAccountId?: string
      applicantEmail?: string
      expiresAt?: string
      reason?: string
    }
    if (!body.expiresAt || !body.reason) {
      return NextResponse.json({ error: "Expiry and reason are required" }, { status: 400 })
    }
    const created = await grantDeadlineException({
      actor: session.account,
      opportunityId: id,
      applicantAccountId: body.applicantAccountId,
      applicantEmail: body.applicantEmail,
      expiresAt: body.expiresAt,
      reason: body.reason,
    })
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
