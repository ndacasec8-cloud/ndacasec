import { redirect } from "next/navigation"
import { ROLE_HOME, type Role } from "@/server/auth/roles"
import { getPortalSession, type PortalSession } from "@/server/auth/session"

export const requirePageSession = async (): Promise<PortalSession> => {
  const session = await getPortalSession()
  if (!session) {
    redirect("/login")
  }
  return session
}

export const requirePageRole = async (roles: Role[]): Promise<PortalSession> => {
  const session = await requirePageSession()
  if (!roles.includes(session.account.role)) {
    redirect(ROLE_HOME[session.account.role])
  }
  return session
}

export const requirePagePermission = async (
  permission: PortalSession["permissions"][number],
): Promise<PortalSession> => {
  const session = await requirePageSession()
  if (!session.permissions.includes(permission)) {
    redirect(ROLE_HOME[session.account.role])
  }
  return session
}
