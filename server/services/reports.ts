import { renderCvPdf } from "@/server/cv/pdf"
import { getDb } from "@/server/db/client"
import {
  accounts,
  applications,
  bookings,
  cvClinicCases,
  interviews,
  opportunities,
  organisations,
  outcomeSurveys,
  readinessScores,
  siwesPlacements,
  traineeSeasons,
} from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"

export const REPORT_TITLES = {
  users: "Students and alumni",
  employers: "Employers and organisations",
  opportunities: "Opportunities",
  applications: "Applications and recruitment outcomes",
  interviews: "Interviews",
  appointments: "Appointments",
  siwes: "SIWES",
  seasons: "Trainee seasons",
  clinic: "CV clinic",
  readiness: "Readiness",
  outcomes: "Graduate outcomes",
} as const

export type ReportKey = keyof typeof REPORT_TITLES

export type ReportFilters = {
  from?: string
  to?: string
  department?: string
  category?: string
  status?: string
}

const assertReports = (actor: PortalAccount) => {
  if (actor.role !== "casec_admin") throw new Error("Report not found")
}

const inRange = (value: Date | null | undefined, filters: ReportFilters) => {
  if (!value) return true
  if (filters.from && value < new Date(filters.from)) return false
  if (filters.to && value > new Date(filters.to)) return false
  return true
}

export const buildReport = async (
  actor: PortalAccount,
  key: ReportKey,
  filters: ReportFilters = {},
) => {
  assertReports(actor)
  const db = getDb()
  let rows: Record<string, unknown>[] = []
  if (key === "users") {
    const people = await db.select().from(accounts)
    rows = people
      .filter((row) => row.role === "student" || row.role === "alumni")
      .filter((row) => row.status !== "retired")
      .filter((row) => !filters.department || row.department === filters.department)
      .filter((row) => !filters.status || row.status === filters.status)
      .map((row) => ({
        name: row.fullName,
        role: row.role,
        department: row.department,
        status: row.status,
      }))
  } else if (key === "employers") {
    const orgs = await db.select().from(organisations)
    rows = orgs
      .filter((row) => !filters.status || row.status === filters.status)
      .map((row) => ({ name: row.name, status: row.status, industry: row.industry }))
  } else if (key === "opportunities") {
    const listings = await db.select().from(opportunities)
    rows = listings
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => !filters.category || row.categorySlug === filters.category)
      .filter((row) => inRange(row.createdAt, filters))
      .map((row) => ({ title: row.title, status: row.status, category: row.categorySlug }))
  } else if (key === "applications") {
    const apps = await db.select().from(applications)
    rows = apps
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => inRange(row.submittedAt, filters))
      .map((row) => ({ id: row.id, status: row.status, submittedAt: row.submittedAt.toISOString() }))
  } else if (key === "interviews") {
    const items = await db.select().from(interviews)
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .map((row) => ({ id: row.id, status: row.status, scheduledAt: row.scheduledAt.toISOString() }))
  } else if (key === "appointments") {
    const items = await db.select().from(bookings)
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .map((row) => ({ id: row.id, status: row.status, purpose: row.purpose }))
  } else if (key === "siwes") {
    const items = await db.select().from(siwesPlacements)
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .map((row) => ({ organisation: row.organisationName, status: row.status }))
  } else if (key === "seasons") {
    const items = await db.select().from(traineeSeasons)
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .map((row) => ({ name: row.name, status: row.status }))
  } else if (key === "clinic") {
    const items = await db.select().from(cvClinicCases)
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .map((row) => ({ id: row.id, status: row.status }))
  } else if (key === "readiness") {
    const items = await db.select().from(readinessScores)
    rows = items.map((row) => ({ accountId: row.accountId, score: row.score }))
  } else if (key === "outcomes") {
    const items = await db.select().from(outcomeSurveys)
    rows = items
      .filter((row) => !filters.status || row.destination === filters.status)
      .map((row) => ({ wave: row.wave, destination: row.destination }))
  }
  return {
    title: REPORT_TITLES[key],
    total: rows.length,
    rows,
  }
}

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`

export const exportReportCsv = async (
  actor: PortalAccount,
  key: ReportKey,
  filters: ReportFilters = {},
) => {
  const report = await buildReport(actor, key, filters)
  const headers = report.rows[0] ? Object.keys(report.rows[0]) : ["total"]
  const lines = [
    headers.join(","),
    ...report.rows.map((row) => headers.map((header) => csvEscape(row[header])).join(",")),
  ]
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "report.exported",
    entityType: "report",
    entityId: key,
    newValue: { format: "csv", total: report.total },
  })
  return `${report.title}\n${lines.join("\n")}\n`
}

export const exportReportPdf = async (
  actor: PortalAccount,
  key: ReportKey,
  filters: ReportFilters = {},
) => {
  const report = await buildReport(actor, key, filters)
  const bytes = renderCvPdf({
    title: report.title,
    template: "report",
    sections: {
      total: String(report.total),
      rows: report.rows
        .slice(0, 30)
        .map((row) => Object.values(row).join(" | "))
        .join("\n"),
    },
  })
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "report.exported",
    entityType: "report",
    entityId: key,
    newValue: { format: "pdf", total: report.total },
  })
  return bytes
}
