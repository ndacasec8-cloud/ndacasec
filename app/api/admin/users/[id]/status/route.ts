import { NextResponse } from "next/server"
import type { AccountStatus } from "@/server/auth/roles"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { setAccountStatus } from "@/server/services/account-admin"

export const PATCH = async (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("users.manage", request.headers)
    const { id } = await context.params
    const body = (await request.json()) as { status?: AccountStatus; reason?: string }
    if (!body.status) {
      return NextResponse.json({ error: "Status is required" }, { status: 400 })
    }
    await setAccountStatus({
      accountId: id,
      status: body.status,
      reason: body.reason,
      actor: session.account,
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
