import { and, desc, eq, ilike, ne, or, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { accounts, sessions } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { AccountStatus } from "@/server/auth/roles"
import type { PortalAccount } from "@/server/services/accounts"
import { isRole } from "@/server/auth/roles"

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

export const setAccountStatus = async (input: {
  accountId: string
  status: AccountStatus
  actor: PortalAccount
}) => {
  const allowed: AccountStatus[] = ["active", "suspended", "deactivated"]
  if (!allowed.includes(input.status)) {
    throw new Error("Unsupported account status")
  }
  const db = getDb()
  const [current] = await db.select().from(accounts).where(eq(accounts.id, input.accountId))
  if (!current) {
    throw new Error("Account not found")
  }
  await db
    .update(accounts)
    .set({ status: input.status, updatedAt: new Date() })
    .where(eq(accounts.id, input.accountId))
  if (input.status === "suspended" || input.status === "deactivated") {
    await db.delete(sessions).where(eq(sessions.userId, current.userId))
  }
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: `account.${input.status}`,
    entityType: "account",
    entityId: input.accountId,
    previousValue: { status: current.status },
    newValue: { status: input.status },
  })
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
