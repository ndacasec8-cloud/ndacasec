import { NextResponse } from "next/server"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { removeAvatar } from "@/server/services/avatars"

export const DELETE = async (
  request: Request,
  context: { params: Promise<{ accountId: string }> },
) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("users.manage", request.headers)
    const { accountId } = await context.params
    return NextResponse.json(
      await removeAvatar({
        actor: session.account,
        accountId,
        reason: "Removed by an administrator",
      }),
    )
  } catch (error) {
    return handleRouteError(error)
  }
}
