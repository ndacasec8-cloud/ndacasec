import { and, desc, eq, ilike, or } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { accounts, auditLogs } from "@/server/db/schema"

export type AuditInput = {
  actorAccountId?: string | null
  actorUserId?: string | null
  action: string
  entityType: string
  entityId?: string | null
  previousValue?: unknown
  newValue?: unknown
  ipAddress?: string | null
  userAgent?: string | null
  metadata?: unknown
}

export const writeAudit = async (input: AuditInput): Promise<void> => {
  const db = getDb()
  await db.insert(auditLogs).values({
    actorAccountId: input.actorAccountId ?? null,
    actorUserId: input.actorUserId ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    previousValue: input.previousValue ?? null,
    newValue: input.newValue ?? null,
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
    metadata: input.metadata ?? null,
  })
}

export const listAuditLogs = async (limit = 50, offset = 0, query?: string, action?: string) => {
  const db = getDb()
  const filters = []
  if (action?.trim()) {
    filters.push(ilike(auditLogs.action, `%${action.trim()}%`))
  }
  if (query?.trim()) {
    const term = `%${query.trim()}%`
    const match = or(
      ilike(auditLogs.action, term),
      ilike(auditLogs.entityType, term),
      ilike(auditLogs.entityId, term),
      ilike(accounts.fullName, term),
      ilike(accounts.email, term),
    )
    if (match) filters.push(match)
  }
  const rows = await db
    .select({
      id: auditLogs.id,
      occurredAt: auditLogs.occurredAt,
      actorAccountId: auditLogs.actorAccountId,
      actorUserId: auditLogs.actorUserId,
      actorName: accounts.fullName,
      actorEmail: accounts.email,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      previousValue: auditLogs.previousValue,
      newValue: auditLogs.newValue,
      metadata: auditLogs.metadata,
    })
    .from(auditLogs)
    .leftJoin(accounts, eq(auditLogs.actorAccountId, accounts.id))
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(auditLogs.occurredAt))
    .limit(limit)
    .offset(offset)
  return rows
}

export const getAuditByEntity = async (entityType: string, entityId: string) => {
  const db = getDb()
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.entityType, entityType))
    .orderBy(desc(auditLogs.occurredAt))
    .then((rows) => rows.filter((row) => row.entityId === entityId))
}
