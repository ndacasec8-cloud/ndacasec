import { NextResponse } from "next/server"
import { isPermission, type Permission } from "@/server/auth/permissions"
import { isRole } from "@/server/auth/roles"
import { requirePermission } from "@/server/auth/session"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import { assignAccountRole } from "@/server/services/account-admin"
import { listPermissionsForRole, replaceRolePermissions } from "@/server/services/accounts"

export const GET = async (request: Request) => {
  try {
    await requirePermission("roles.manage", request.headers)
    const role = new URL(request.url).searchParams.get("role") ?? ""
    if (!isRole(role)) {
      return NextResponse.json({ error: "Role is required" }, { status: 400 })
    }
    return NextResponse.json({ role, permissions: await listPermissionsForRole(role) })
  } catch (error) {
    return handleRouteError(error)
  }
}

export const PATCH = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const session = await requirePermission("roles.manage", request.headers)
    const body = (await request.json()) as {
      accountId?: string
      role?: string
      reason?: string
      permissions?: string[]
    }
    if (body.accountId && body.role) {
      if (!isRole(body.role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 })
      }
      const account = await assignAccountRole({
        accountId: body.accountId,
        role: body.role,
        reason: body.reason,
        actor: session.account,
      })
      return NextResponse.json({ account })
    }
    if (body.role && body.permissions) {
      if (!isRole(body.role) || body.permissions.some((item) => !isPermission(item))) {
        return NextResponse.json({ error: "Invalid role permissions" }, { status: 400 })
      }
      await replaceRolePermissions({
        role: body.role,
        permissions: body.permissions as Permission[],
        actorAccountId: session.account.id,
        actorUserId: session.userId,
      })
      return NextResponse.json({ ok: true })
    }
    return NextResponse.json({ error: "Role change payload is incomplete" }, { status: 400 })
  } catch (error) {
    return handleRouteError(error)
  }
}
