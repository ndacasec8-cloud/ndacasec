import { and, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import { z } from "zod"
import { describeChanges, type AuditDetails } from "@/server/audit/changes"
import { ACTION_GROUPS, actionLabel, recordTypeLabel, type ActionGroup } from "@/server/audit/labels"
import type { Permission } from "@/server/auth/permissions"
import { getDb, type DbExecutor } from "@/server/db/client"
import { withinDays } from "@/server/db/day-range"
import {
  accounts,
  announcements,
  applications,
  auditLogs,
  documents,
  events,
  opportunities,
  organisations,
  resources,
  staffInvitations,
  verificationCases,
} from "@/server/db/schema"
import { isUuid } from "@/ui/query"
import { roleLabel, sentenceCase } from "@/ui/labels"
import type { SchoolConfig } from "@/school/school.config"

export type AuditInput = {
  actorAccountId?: string | null
  actorUserId?: string | null
  /** Why there is no actor: the portal acted by itself, or no account matched. */
  missingActor?: "system" | "no_account"
  action: string
  entityType: string
  entityId?: string | null
  previousValue?: unknown
  newValue?: unknown
}

export const writeAudit = async (input: AuditInput, db: DbExecutor = getDb()): Promise<void> => {
  await db.insert(auditLogs).values({
    actorAccountId: input.actorAccountId ?? null,
    actorUserId: input.actorUserId ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    previousValue: input.previousValue ?? null,
    newValue: input.newValue ?? null,
    metadata: !input.actorAccountId && input.missingActor ? { actor: input.missingActor } : null,
  })
}

export type AuditActor =
  | { kind: "person"; id: string; name: string; email: string; role: string }
  | { kind: "system" | "no_account" | "not_recorded" }

export type AuditEntry = AuditDetails & {
  id: string
  occurredAt: Date
  action: string
  actionLabel: string
  actor: AuditActor
  record: { type: string; name: string | null; href: string | null } | null
}

type Row = typeof auditLogs.$inferSelect

const actors = alias(accounts, "actor")

const isEmail = (value: string) => z.email().safeParse(value).success

const actorOf = (row: Row, actor: typeof accounts.$inferSelect | null): AuditActor => {
  if (actor) {
    return { kind: "person", id: actor.id, name: actor.fullName, email: actor.email, role: actor.role }
  }
  const reason = (row.metadata as { actor?: string } | null)?.actor
  return { kind: reason === "system" || reason === "no_account" ? reason : "not_recorded" }
}

type RecordView = { name: string; href?: string }

const loadRecords = async (rows: Row[], permissions: Permission[], labels: SchoolConfig["roleLabels"]) => {
  const db = getDb()
  const found = new Map<string, RecordView>()
  const idsOf = (...types: string[]) => [
    ...new Set(rows.filter((row) => types.includes(row.entityType)).flatMap((row) => row.entityId ?? [])),
  ]
  const uuids = (...types: string[]) => idsOf(...types).filter(isUuid)
  const link = (permission: Permission, href: string) => (permissions.includes(permission) ? href : undefined)
  const add = (type: string, id: string, name: string, href?: string) => found.set(`${type}:${id}`, { name, href })
  const titles = async (type: string, table: typeof events | typeof resources | typeof announcements) => {
    const ids = uuids(type)
    if (ids.length === 0) return
    const matches = await db.select({ id: table.id, title: table.title }).from(table).where(inArray(table.id, ids))
    for (const match of matches) add(type, match.id, match.title)
  }

  const subjects = rows
    .filter((row) => row.entityType === "case_note")
    .map((row) => (row.newValue as { subjectAccountId?: string } | null)?.subjectAccountId ?? "")
  const accountKeys = [...idsOf("account", "profile", "directory_entry", "session"), ...subjects]
  const accountIds = accountKeys.filter(isUuid)
  const emails = accountKeys.filter(isEmail)
  if (accountIds.length > 0 || emails.length > 0) {
    const people = await db
      .select({ id: accounts.id, name: accounts.fullName, email: accounts.email })
      .from(accounts)
      .where(
        or(
          accountIds.length > 0 ? inArray(accounts.id, accountIds) : undefined,
          emails.length > 0 ? inArray(accounts.email, emails.map((email) => email.toLowerCase())) : undefined,
        ),
      )
    for (const person of people) {
      const href = link("users.manage", `/admin/users/${person.id}`)
      for (const type of ["account", "profile", "directory_entry"]) add(type, person.id, person.name, href)
      for (const type of ["account", "session"]) add(type, person.email, person.name, href)
      for (const row of rows) {
        const subject = (row.newValue as { subjectAccountId?: string } | null)?.subjectAccountId
        if (row.entityType === "case_note" && row.entityId && subject === person.id) {
          add("case_note", row.entityId, person.name, href)
        }
      }
    }
    for (const email of emails) {
      for (const type of ["account", "session"]) {
        if (!found.has(`${type}:${email}`)) add(type, email, email)
      }
    }
  }

  const organisationIds = uuids("organisation")
  if (organisationIds.length > 0) {
    const matches = await db
      .select({ id: organisations.id, name: organisations.name })
      .from(organisations)
      .where(inArray(organisations.id, organisationIds))
    for (const match of matches) {
      add("organisation", match.id, match.name, link("employers.manage", `/admin/employers/${match.id}`))
    }
  }

  const opportunityIds = uuids("opportunity")
  if (opportunityIds.length > 0) {
    const matches = await db
      .select({ id: opportunities.id, title: opportunities.title })
      .from(opportunities)
      .where(inArray(opportunities.id, opportunityIds))
    for (const match of matches) {
      add("opportunity", match.id, match.title, link("opportunities.manage", `/admin/opportunities/${match.id}`))
    }
  }

  const applicationIds = uuids("application")
  if (applicationIds.length > 0) {
    const matches = await db
      .select({ id: applications.id, name: accounts.fullName, title: opportunities.title })
      .from(applications)
      .innerJoin(accounts, eq(accounts.id, applications.applicantAccountId))
      .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
      .where(inArray(applications.id, applicationIds))
    for (const match of matches) add("application", match.id, `${match.name}, ${match.title}`)
  }

  const caseIds = uuids("verification_case")
  if (caseIds.length > 0) {
    const matches = await db
      .select({ id: verificationCases.id, name: accounts.fullName })
      .from(verificationCases)
      .innerJoin(accounts, eq(accounts.id, verificationCases.accountId))
      .where(inArray(verificationCases.id, caseIds))
    for (const match of matches) {
      add("verification_case", match.id, match.name, link("users.manage", `/admin/verification/${match.id}`))
    }
  }

  const documentIds = uuids("document")
  if (documentIds.length > 0) {
    const matches = await db
      .select({ id: documents.id, purpose: documents.purpose, name: accounts.fullName })
      .from(documents)
      .innerJoin(accounts, eq(accounts.id, documents.ownerAccountId))
      .where(inArray(documents.id, documentIds))
    for (const match of matches) add("document", match.id, `${sentenceCase(match.purpose)}, ${match.name}`)
  }

  const invitationIds = uuids("staff_invitation")
  if (invitationIds.length > 0) {
    const matches = await db
      .select({ id: staffInvitations.id, email: staffInvitations.email })
      .from(staffInvitations)
      .where(inArray(staffInvitations.id, invitationIds))
    for (const match of matches) add("staff_invitation", match.id, match.email)
  }

  await titles("event", events)
  await titles("resource", resources)
  await titles("announcement", announcements)
  for (const role of idsOf("role")) add("role", role, roleLabel(role, labels))
  for (const type of ["setting", "category", "report"]) {
    for (const id of idsOf(type)) add(type, id, sentenceCase(id.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()))
  }
  return found
}

const recordOf = (row: Row, records: Map<string, RecordView>): AuditEntry["record"] => {
  const match = records.get(`${row.entityType}:${row.entityId}`)
  if (!match && (row.entityType === "session" || row.entityType === "user")) return null
  return {
    type: row.entityType === "session" ? "Account" : recordTypeLabel(row.entityType),
    name: match?.name ?? null,
    href: match?.href ?? null,
  }
}

export const listAuditEntries = async (input: {
  permissions: Permission[]
  roleLabels: SchoolConfig["roleLabels"]
  person?: string
  group?: ActionGroup
  from?: string
  to?: string
  about?: { id: string; email: string }
  record?: { type: string; id: string }
  page?: number
  pageSize?: number
}): Promise<{ rows: AuditEntry[]; total: number; page: number; pageSize: number }> => {
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(100, Math.max(1, input.pageSize ?? 25))
  const db = getDb()
  const person = input.person ? `%${input.person}%` : undefined
  const where = and(
    person ? or(ilike(actors.fullName, person), ilike(actors.email, person)) : undefined,
    input.group
      ? inArray(sql`split_part(${auditLogs.action}, '.', 1)`, [...ACTION_GROUPS[input.group].prefixes])
      : undefined,
    input.about
      ? or(
          eq(auditLogs.actorAccountId, input.about.id),
          and(eq(auditLogs.entityType, "account"), inArray(auditLogs.entityId, [input.about.id, input.about.email])),
          and(eq(auditLogs.entityType, "session"), eq(auditLogs.entityId, input.about.email)),
        )
      : undefined,
    input.record
      ? and(eq(auditLogs.entityType, input.record.type), eq(auditLogs.entityId, input.record.id))
      : undefined,
    ...withinDays(auditLogs.occurredAt, input.from, input.to),
  )
  const matchesActor = or(
    eq(actors.id, auditLogs.actorAccountId),
    and(isNull(auditLogs.actorAccountId), eq(actors.userId, auditLogs.actorUserId)),
  )
  const [rows, [{ count }]] = await Promise.all([
    db
      .select({ log: auditLogs, actor: actors })
      .from(auditLogs)
      .leftJoin(actors, matchesActor)
      .where(where)
      .orderBy(desc(auditLogs.occurredAt), desc(auditLogs.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ count: sql<number>`count(*)` })
      .from(auditLogs)
      .leftJoin(actors, matchesActor)
      .where(where),
  ])
  const records = await loadRecords(rows.map((row) => row.log), input.permissions, input.roleLabels)
  return {
    rows: rows.map(({ log, actor }) => ({
      id: log.id,
      occurredAt: log.occurredAt,
      action: log.action,
      actionLabel: actionLabel(log.action),
      actor: actorOf(log, actor),
      record: recordOf(log, records),
      ...describeChanges(log, input.roleLabels),
    })),
    total: Number(count),
    page,
    pageSize,
  }
}
