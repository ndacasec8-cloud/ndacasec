import { ROLES, STAFF_ROLES, type AccountStatus, type Role } from "@/server/auth/roles"

type Person = { id: string; role: string }
type Target = Person & { status: string; organisationId: string | null }

/** Why the actor may not change this account, or null when the change is allowed. */
export const accountChangeBlock = (input: {
  actor: Person
  target: Target
  activeSystemAdmins: string[]
}): string | null => {
  const { actor, target, activeSystemAdmins } = input
  if (actor.role === "system_admin" && !activeSystemAdmins.includes(actor.id)) {
    return "Your account cannot manage other accounts any more."
  }
  if (target.role === "system_admin" && actor.role !== "system_admin") {
    return "You cannot change this account. Only a system administrator can manage system administrators."
  }
  if (activeSystemAdmins.length === 1 && activeSystemAdmins[0] === target.id) {
    return "This is the last active system administrator, so the account cannot be changed. Give another person that role first."
  }
  if (actor.id === target.id) {
    return "You cannot change your own status or role. Ask another administrator to do it."
  }
  return null
}

const NEXT_STATUSES: Partial<Record<AccountStatus, AccountStatus[]>> = {
  unverified: ["suspended", "deactivated"],
  pending_verification: ["suspended", "deactivated"],
  rejected: ["suspended", "deactivated"],
  active: ["suspended", "deactivated"],
  suspended: ["active", "deactivated"],
  deactivated: ["active"],
}

export const nextAccountStatuses = (status: string): AccountStatus[] =>
  NEXT_STATUSES[status as AccountStatus] ?? []

export const assignableRoles = (actor: Person, target: Target): Role[] => {
  if (target.status !== "active") return []
  return ROLES.filter((role) => {
    if (role === target.role) return false
    if (role === "system_admin") return actor.role === "system_admin"
    if (role === "employer") return target.organisationId !== null
    return !(role === "alumni" && target.role === "student")
  })
}

export const invitableRoles = (actor: Person): Role[] =>
  STAFF_ROLES.filter((role) => role !== "system_admin" || actor.role === "system_admin")
