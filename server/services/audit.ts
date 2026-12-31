import { desc, eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { auditLogs } from "@/server/db/schema"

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

export const listAuditLogs = async (limit = 50, offset = 0) => {
  const db = getDb()
  return db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.occurredAt))
    .limit(limit)
    .offset(offset)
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
