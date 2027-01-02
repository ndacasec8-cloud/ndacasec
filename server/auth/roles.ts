export const ROLES = [
  "student",
  "alumni",
  "employer",
  "counsellor",
  "casec_admin",
  "system_admin",
] as const

export type Role = (typeof ROLES)[number]

export const ACCOUNT_STATUSES = [
  "unverified",
  "pending_verification",
  "active",
  "rejected",
  "suspended",
  "deactivated",
  "retired",
] as const

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number]

export const isRole = (value: string): value is Role =>
  (ROLES as readonly string[]).includes(value)

export const ROLE_HOME: Record<Role, string> = {
  student: "/student",
  alumni: "/alumni",
  employer: "/employer",
  counsellor: "/counsellor",
  casec_admin: "/admin",
  system_admin: "/system",
}

export const STAFF_ROLES: Role[] = ["counsellor", "casec_admin", "system_admin"]

export const isCentreAdmin = (role: Role) => role === "casec_admin" || role === "system_admin"
