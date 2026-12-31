import { eq } from "drizzle-orm"
import { headers } from "next/headers"
import { auth } from "@/server/auth/auth"
import { listPermissionsForRole } from "@/server/services/accounts"
import { getAccountByUserId, type PortalAccount } from "@/server/services/accounts"
import type { Permission } from "@/server/auth/permissions"
import { getDb } from "@/server/db/client"
import { sessions } from "@/server/db/schema"
import { getSetting } from "@/server/services/settings"

export type PortalSession = {
  userId: string
  sessionId: string
  account: PortalAccount
  permissions: Permission[]
}

export class AuthError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

const resolveHeaders = async (requestHeaders?: Headers): Promise<Headers> =>
  requestHeaders ?? (await headers())

export const getPortalSession = async (
  requestHeaders?: Headers,
): Promise<PortalSession | null> => {
  const session = await auth.api.getSession({ headers: await resolveHeaders(requestHeaders) })
  if (!session) {
    return null
  }
  const account = await getAccountByUserId(session.user.id)
  if (!account) {
    return null
  }
  if (
    account.status !== "active" &&
    account.status !== "pending_verification" &&
    account.status !== "rejected"
  ) {
    return null
  }
  if (!session.user.emailVerified) {
    return null
  }

  const db = getDb()
  const [row] = await db.select().from(sessions).where(eq(sessions.id, session.session.id))
  if (!row) {
    return null
  }
  const idleMinutes = Number(await getSetting("sessionIdleMinutes"))
  const idleMs = idleMinutes * 60_000
  if (Date.now() - row.lastSeenAt.getTime() > idleMs) {
    await db.delete(sessions).where(eq(sessions.id, row.id))
    return null
  }
  const absoluteHours = Number(await getSetting("sessionAbsoluteHours"))
  if (Date.now() - row.createdAt.getTime() > absoluteHours * 3_600_000) {
    await db.delete(sessions).where(eq(sessions.id, row.id))
    return null
  }
  await db
    .update(sessions)
    .set({ lastSeenAt: new Date(), updatedAt: new Date() })
    .where(eq(sessions.id, row.id))

  const permissions = await listPermissionsForRole(account.role)
  return {
    userId: session.user.id,
    sessionId: session.session.id,
    account,
    permissions,
  }
}

export const requireSession = async (requestHeaders?: Headers): Promise<PortalSession> => {
  const session = await getPortalSession(requestHeaders)
  if (!session) {
    throw new AuthError("Authentication required", 401)
  }
  return session
}

export const requirePermission = async (
  permission: Permission,
  requestHeaders?: Headers,
): Promise<PortalSession> => {
  const session = await requireSession(requestHeaders)
  if (!session.permissions.includes(permission)) {
    throw new AuthError("Forbidden", 403)
  }
  return session
}

export const requireGatedAccess = async (requestHeaders?: Headers): Promise<PortalSession> => {
  const session = await requireSession(requestHeaders)
  if (session.account.status !== "active") {
    throw new AuthError("Account verification is required", 403)
  }
  return session
}

export const requireRole = async (
  roles: PortalAccount["role"][],
  requestHeaders?: Headers,
): Promise<PortalSession> => {
  const session = await requireSession(requestHeaders)
  if (!roles.includes(session.account.role)) {
    throw new AuthError("Forbidden", 403)
  }
  return session
}
