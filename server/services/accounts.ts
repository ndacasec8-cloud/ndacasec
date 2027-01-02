import { hashPassword } from "better-auth/crypto"
import { eq } from "drizzle-orm"
import { DEFAULT_ROLE_PERMISSIONS, type Permission } from "@/server/auth/permissions"
import { isRole, ROLES, type AccountStatus, type Role } from "@/server/auth/roles"
import { getDb, type DbExecutor } from "@/server/db/client"
import { accounts, authAccounts, rolePermissions, users } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"

export type PortalAccount = {
  id: string
  userId: string
  role: Role
  status: AccountStatus
  fullName: string
  email: string
  matricNumber: string | null
  faculty: string | null
  department: string | null
  level: string | null
  graduationYear: number | null
  phone: string | null
  organisationId: string | null
  avatarStatus?: string
  avatarUpdatedAt?: Date | null
}

const toPortalAccount = (row: typeof accounts.$inferSelect): PortalAccount => {
  if (!isRole(row.role)) {
    throw new Error("Account role is invalid")
  }
  return {
    id: row.id,
    userId: row.userId,
    role: row.role,
    status: row.status as AccountStatus,
    fullName: row.fullName,
    email: row.email,
    matricNumber: row.matricNumber,
    faculty: row.faculty,
    department: row.department,
    level: row.level,
    graduationYear: row.graduationYear,
    phone: row.phone,
    organisationId: row.organisationId,
    avatarStatus: row.avatarStatus,
    avatarUpdatedAt: row.avatarUpdatedAt,
  }
}

export const getAccountByUserId = async (userId: string): Promise<PortalAccount | null> => {
  const db = getDb()
  const [row] = await db.select().from(accounts).where(eq(accounts.userId, userId))
  return row ? toPortalAccount(row) : null
}

export const getAccountByEmail = async (email: string): Promise<PortalAccount | null> => {
  const db = getDb()
  const [row] = await db.select().from(accounts).where(eq(accounts.email, email.trim().toLowerCase()))
  return row ? toPortalAccount(row) : null
}

export const getAccountById = async (id: string): Promise<PortalAccount | null> => {
  const db = getDb()
  const [row] = await db.select().from(accounts).where(eq(accounts.id, id))
  return row ? toPortalAccount(row) : null
}

export const seedRolePermissions = async (): Promise<void> => {
  const db = getDb()
  for (const role of ROLES) {
    for (const permission of DEFAULT_ROLE_PERMISSIONS[role]) {
      await db.insert(rolePermissions).values({ role, permission }).onConflictDoNothing()
    }
  }
}

export const listPermissionsForRole = async (role: Role): Promise<Permission[]> => {
  const db = getDb()
  const rows = await db.select().from(rolePermissions).where(eq(rolePermissions.role, role))
  if (rows.length === 0) {
    return DEFAULT_ROLE_PERMISSIONS[role]
  }
  return rows.map((row) => row.permission as Permission)
}

export const replaceRolePermissions = async (input: {
  role: Role
  permissions: Permission[]
  actorAccountId: string
  actorUserId: string
}): Promise<void> => {
  if (input.role === "system_admin") {
    const required: Permission[] = ["settings.write", "roles.manage", "system.access"]
    for (const permission of required) {
      if (!input.permissions.includes(permission)) {
        throw new Error("System administrator must keep configuration permissions")
      }
    }
  }
  const db = getDb()
  const previous = await listPermissionsForRole(input.role)
  await db.delete(rolePermissions).where(eq(rolePermissions.role, input.role))
  for (const permission of input.permissions) {
    await db.insert(rolePermissions).values({ role: input.role, permission })
  }
  await writeAudit({
    actorAccountId: input.actorAccountId,
    actorUserId: input.actorUserId,
    action: "roles.permissions_update",
    entityType: "role",
    entityId: input.role,
    previousValue: previous,
    newValue: input.permissions,
  })
}

export const changeAccountRole = async (
  input: {
    accountId: string
    role: Role
    reason?: string
    actorAccountId: string
    actorUserId: string
  },
  db: DbExecutor = getDb(),
): Promise<PortalAccount> => {
  const [current] = await db.select().from(accounts).where(eq(accounts.id, input.accountId))
  if (!current) {
    throw new Error("Account not found")
  }
  const [updated] = await db
    .update(accounts)
    .set({ role: input.role, updatedAt: new Date() })
    .where(eq(accounts.id, input.accountId))
    .returning()
  await writeAudit(
    {
      actorAccountId: input.actorAccountId,
      actorUserId: input.actorUserId,
      action: "roles.change",
      entityType: "account",
      entityId: input.accountId,
      previousValue: { role: current.role },
      newValue: { role: input.role, ...(input.reason ? { reason: input.reason } : {}) },
    },
    db,
  )
  return toPortalAccount(updated)
}

export const createPortalUser = async (input: {
  email: string
  password: string
  fullName: string
  role: Role
  status?: AccountStatus
  emailVerified?: boolean
}): Promise<PortalAccount> => {
  const db = getDb()
  const email = input.email.trim().toLowerCase()
  const passwordHash = await hashPassword(input.password)
  const [user] = await db
    .insert(users)
    .values({
      name: input.fullName,
      email,
      emailVerified: input.emailVerified ?? true,
    })
    .returning()
  await db.insert(authAccounts).values({
    userId: user.id,
    accountId: user.id,
    providerId: "credential",
    password: passwordHash,
  })
  const [account] = await db
    .insert(accounts)
    .values({
      userId: user.id,
      role: input.role,
      status: input.status ?? "active",
      fullName: input.fullName,
      email,
    })
    .returning()
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: user.id,
    action: "account.created",
    entityType: "account",
    entityId: account.id,
    newValue: { role: input.role, email },
  })
  return toPortalAccount(account)
}
