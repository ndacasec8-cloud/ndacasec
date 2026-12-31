import { NextResponse } from "next/server"
import { isRole } from "@/server/auth/roles"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { inviteStaff } from "@/server/services/invitations"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("users.manage", request.headers)
    const body = (await request.json()) as { email?: string; role?: string }
    if (!body.email || !body.role || !isRole(body.role)) {
      return NextResponse.json({ error: "Email and staff role are required" }, { status: 400 })
    }
    const invitation = await inviteStaff({
      email: body.email,
      role: body.role,
      actor: session.account,
    })
    return NextResponse.json({ invitationId: invitation.invitationId }, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
