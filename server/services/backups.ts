import { execFile } from "node:child_process"
import { access } from "node:fs/promises"
import { promisify } from "node:util"
import { and, desc, eq, ilike, or } from "drizzle-orm"
import { getDb, getSql } from "@/server/db/client"
import { databaseBackups } from "@/server/db/schema"
import { getObjectStore } from "@/server/files"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"

const execFileAsync = promisify(execFile)

const dumpMajor = async (binary: string) => {
  const { stdout } = await execFileAsync(binary, ["--version"])
  const match = stdout.match(/(\d+)\./)
  return match ? Number(match[1]) : 0
}

const resolvePgDump = async () => {
  const candidates = ["/mise/shims/pg_dump", "/usr/lib/postgresql/18/bin/pg_dump", "/usr/bin/pg_dump", "pg_dump"]
  let chosen = ""
  let chosenMajor = 0
  for (const candidate of candidates) {
    if (candidate.startsWith("/")) {
      try {
        await access(candidate)
      } catch {
        continue
      }
    }
    try {
      const major = await dumpMajor(candidate)
      if (major > chosenMajor) {
        chosen = candidate
        chosenMajor = major
      }
    } catch {
      continue
    }
  }
  if (!chosen) throw new Error("Database backup failed")
  const sql = getSql()
  const rows = await sql<{ server_version_num: string }[]>`show server_version_num`
  const serverMajor = Math.floor(Number(rows[0]?.server_version_num ?? 0) / 10000)
  if (chosenMajor < serverMajor) throw new Error("Database backup failed")
  return chosen
}

const assertBackupAdmin = (actor: PortalAccount) => {
  if (actor.role !== "system_admin") throw new Error("Backup not found")
}

export const listBackups = async (
  actor: PortalAccount,
  input: { query?: string; status?: string } = {},
) => {
  assertBackupAdmin(actor)
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  return db
    .select()
    .from(databaseBackups)
    .where(
      and(
        input.status ? eq(databaseBackups.status, input.status) : undefined,
        term ? or(ilike(databaseBackups.status, term), ilike(databaseBackups.error, term)) : undefined,
      ),
    )
    .orderBy(desc(databaseBackups.startedAt))
    .limit(50)
}

export const runDatabaseBackup = async (input: { actor?: PortalAccount | null }) => {
  if (input.actor) assertBackupAdmin(input.actor)
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) throw new Error("Database backup is not configured")
  const db = getDb()
  const [created] = await db
    .insert(databaseBackups)
    .values({
      status: "running",
      triggeredBy: input.actor?.id ?? null,
    })
    .returning()
  try {
    const pgDump = await resolvePgDump()
    const { stdout } = await execFileAsync(pgDump, [databaseUrl, "--no-owner", "--format=plain"], {
      maxBuffer: 64 * 1024 * 1024,
      env: process.env,
    })
    const dump = stdout.replaceAll(/^SET transaction_timeout.*\n/gm, "")
    const bytes = new TextEncoder().encode(dump)
    const objectKey = `backups/${created.id}.sql`
    await getObjectStore().put(objectKey, bytes, "application/sql")
    const [updated] = await db
      .update(databaseBackups)
      .set({
        status: "completed",
        objectKey,
        byteSize: bytes.byteLength,
        finishedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(databaseBackups.id, created.id))
      .returning()
    if (input.actor) {
      await writeAudit({
        actorAccountId: input.actor.id,
        actorUserId: input.actor.userId,
        action: "backup.completed",
        entityType: "database_backup",
        entityId: created.id,
        newValue: { byteSize: bytes.byteLength },
      })
    }
    return updated
  } catch {
    await db
      .update(databaseBackups)
      .set({
        status: "failed",
        error: "Database backup failed",
        finishedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(databaseBackups.id, created.id))
    throw new Error("Database backup failed")
  }
}

export const readBackupFile = async (input: { actor: PortalAccount; id: string }) => {
  assertBackupAdmin(input.actor)
  const db = getDb()
  const [row] = await db.select().from(databaseBackups).where(eq(databaseBackups.id, input.id))
  if (!row || row.status !== "completed" || !row.objectKey) throw new Error("Backup not found")
  const bytes = await getObjectStore().get(row.objectKey)
  if (!bytes) throw new Error("Backup not found")
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "backup.downloaded",
    entityType: "database_backup",
    entityId: row.id,
  })
  return {
    bytes,
    filename: `portal-backup-${row.startedAt.toISOString().slice(0, 10)}.sql`,
  }
}
