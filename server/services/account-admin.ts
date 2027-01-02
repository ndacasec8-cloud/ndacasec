import { and, asc, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm"
import { accountChangeBlock, assignableRoles, nextAccountStatuses } from "@/server/auth/account-policy"
import { isRole, type AccountStatus, type Role } from "@/server/auth/roles"
import { getDb, type DbExecutor } from "@/server/db/client"
import {
  accounts,
  alumniProfiles,
  auditLogs,
  organisations,
  sessions,
  studentProfiles,
  users,
  verificationCases,
} from "@/server/db/schema"
import { decisionReason } from "@/server/review/reason"
import { changeAccountRole, type PortalAccount } from "@/server/services/accounts"
import { writeAudit } from "@/server/services/audit"
import { isUuid } from "@/ui/query"

export const updateOwnAccount = async (input: {
  account: PortalAccount
  fullName?: string
  phone?: string
  preferences?: Record<string, unknown>
}) => {
  const db = getDb()
  await db
    .update(accounts)
    .set({
      fullName: input.fullName?.trim() || input.account.fullName,
      phone: input.phone ?? input.account.phone,
      preferences: input.preferences ?? undefined,
      updatedAt: new Date(),
    })
    .where(eq(accounts.id, input.account.id))
  await writeAudit({
    actorAccountId: input.account.id,
    actorUserId: input.account.userId,
    action: "account.updated",
    entityType: "account",
    entityId: input.account.id,
  })
}

const listActiveSystemAdmins = (db: DbExecutor) =>
  db
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.role, "system_admin"), eq(accounts.status, "active")))
    .orderBy(asc(accounts.id))

// Every change locks the system administrators first, so two administrators
// removing each other at the same moment cannot leave the portal with none.
const lockForChange = async (tx: DbExecutor, actor: PortalAccount, accountId: string) => {
  const admins = await listActiveSystemAdmins(tx).for("update")
  const [target] = isUuid(accountId)
    ? await tx.select().from(accounts).where(eq(accounts.id, accountId)).for("update")
    : []
  if (!target || target.status === "retired") {
    throw new Error("Account not found")
  }
  const block = accountChangeBlock({ actor, target, activeSystemAdmins: admins.map((admin) => admin.id) })
  if (block) throw new Error(block)
  return target
}

const RESTORABLE: AccountStatus[] = ["active", "unverified", "pending_verification", "rejected"]

const statusBeforeRestriction = async (tx: DbExecutor, accountId: string): Promise<AccountStatus> => {
  const rows = await tx
    .select({ previousValue: auditLogs.previousValue })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.entityType, "account"),
        eq(auditLogs.entityId, accountId),
        inArray(auditLogs.action, ["account.suspended", "account.deactivated"]),
      ),
    )
    .orderBy(desc(auditLogs.occurredAt))
  return (
    rows
      .map((row) => (row.previousValue as { status?: AccountStatus } | null)?.status)
      .find((status): status is AccountStatus => status !== undefined && RESTORABLE.includes(status)) ?? "active"
  )
}

export const setAccountStatus = async (input: {
  accountId: string
  status: AccountStatus
  reason?: string
  actor: PortalAccount
}) => {
  const reason = decisionReason(input.reason, true)
  await getDb().transaction(async (tx) => {
    const target = await lockForChange(tx, input.actor, input.accountId)
    if (!nextAccountStatuses(target.status).includes(input.status)) {
      throw new Error("The account status cannot be changed that way")
    }
    const status = input.status === "active" ? await statusBeforeRestriction(tx, target.id) : input.status
    await tx.update(accounts).set({ status, updatedAt: new Date() }).where(eq(accounts.id, target.id))
    if (input.status !== "active") {
      await tx.delete(sessions).where(eq(sessions.userId, target.userId))
      const { cancelPendingJobsForAccount } = await import("@/server/services/counselling")
      await cancelPendingJobsForAccount(target.id)
    }
    await writeAudit(
      {
        actorAccountId: input.actor.id,
        actorUserId: input.actor.userId,
        action: `account.${input.status}`,
        entityType: "account",
        entityId: target.id,
        previousValue: { status: target.status },
        newValue: { status, reason },
      },
      tx,
    )
  })
}

export const assignAccountRole = async (input: {
  accountId: string
  role: Role
  reason?: string
  actor: PortalAccount
}) => {
  const reason = decisionReason(input.reason, true) ?? undefined
  return getDb().transaction(async (tx) => {
    const target = await lockForChange(tx, input.actor, input.accountId)
    if (!assignableRoles(input.actor, target).includes(input.role)) {
      throw new Error("This person cannot be given that role")
    }
    return changeAccountRole(
      {
        accountId: target.id,
        role: input.role,
        reason,
        actorAccountId: input.actor.id,
        actorUserId: input.actor.userId,
      },
      tx,
    )
  })
}

export const getAccountDetail = async (accountId: string, actor: PortalAccount) => {
  const db = getDb()
  const [row] = isUuid(accountId)
    ? await db
        .select({
          account: accounts,
          emailVerified: users.emailVerified,
          organisation: { id: organisations.id, name: organisations.name },
          verification: { id: verificationCases.id, status: verificationCases.status },
        })
        .from(accounts)
        .innerJoin(users, eq(users.id, accounts.userId))
        .leftJoin(organisations, eq(organisations.id, accounts.organisationId))
        .leftJoin(verificationCases, eq(verificationCases.accountId, accounts.id))
        .where(eq(accounts.id, accountId))
    : []
  if (!row) {
    throw new Error("Account not found")
  }
  const { account } = row
  const profile = await getAcademicProfile(account.id, account.role)
  const admins = await listActiveSystemAdmins(db)
  return {
    ...row,
    profile,
    block: accountChangeBlock({
      actor,
      target: account,
      activeSystemAdmins: admins.map((admin) => admin.id),
    }),
    statuses: nextAccountStatuses(account.status),
    roles: assignableRoles(actor, account),
  }
}

export const getAcademicProfile = async (accountId: string, role: string) => {
  if (role !== "student" && role !== "alumni") return null
  const db = getDb()
  if (role === "student") {
    const [profile] = await db
      .select({
        programme: studentProfiles.programme,
        faculty: studentProfiles.faculty,
        department: studentProfiles.department,
        level: studentProfiles.level,
        academicStatus: studentProfiles.academicStatus,
        qualification: studentProfiles.qualification,
        graduationYear: studentProfiles.graduationYear,
        matricNumber: studentProfiles.matricNumber,
        phone: studentProfiles.phone,
        completeness: studentProfiles.completeness,
      })
      .from(studentProfiles)
      .where(eq(studentProfiles.accountId, accountId))
    return profile ?? null
  }
  const [profile] = await db
    .select({
      programme: alumniProfiles.programme,
      faculty: alumniProfiles.faculty,
      department: alumniProfiles.department,
      qualification: alumniProfiles.qualification,
      graduationYear: alumniProfiles.graduationYear,
      matricNumber: alumniProfiles.matricNumber,
      phone: alumniProfiles.phone,
      completeness: alumniProfiles.completeness,
    })
    .from(alumniProfiles)
    .where(eq(alumniProfiles.accountId, accountId))
  return profile ? { ...profile, level: null, academicStatus: "graduated" } : null
}

export const searchAccounts = async (input: {
  query?: string
  role?: string
  status?: string
  page?: number
  pageSize?: number
}) => {
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const db = getDb()
  const filters = [ne(accounts.status, "retired")]
  if (input.role && isRole(input.role)) {
    filters.push(eq(accounts.role, input.role))
  }
  if (input.status) {
    filters.push(eq(accounts.status, input.status))
  }
  if (input.query?.trim()) {
    const term = `%${input.query.trim()}%`
    const queryFilter = or(
      ilike(accounts.fullName, term),
      ilike(accounts.email, term),
      ilike(accounts.matricNumber, term),
    )
    if (queryFilter) filters.push(queryFilter)
  }
  const where = filters.length > 0 ? and(...filters) : undefined
  const rows = await db
    .select()
    .from(accounts)
    .where(where)
    .orderBy(desc(accounts.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(accounts)
    .where(where)
  return { rows, total: Number(count), page, pageSize }
}
