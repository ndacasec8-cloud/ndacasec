import { eq } from "drizzle-orm"
import { renderReportPdf } from "@/server/reports/pdf"
import { getDb } from "@/server/db/client"
import { getLiveSchoolConfig } from "@/server/services/overlay"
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
import { academicOf, loadAcademicRecords } from "@/server/services/academic"
import { listPermissionsForRole } from "@/server/services/accounts"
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
  faculty?: string
  department?: string
  level?: string
  category?: string
  status?: string
  year?: string
}

const assertReports = async (actor: PortalAccount) => {
  const permissions = await listPermissionsForRole(actor.role)
  if (!permissions.includes("reports.read")) throw new Error("Report not found")
}

const bound = (value: string | undefined, end: boolean) => {
  if (!value) return null
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T${end ? "23:59:59.999" : "00:00:00.000"}Z`)
    : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const inRange = (value: Date | null | undefined, filters: ReportFilters) => {
  if (!filters.from && !filters.to) return true
  if (!value) return false
  const from = bound(filters.from, false)
  const to = bound(filters.to, true)
  if (from && value < from) return false
  if (to && value > to) return false
  return true
}

const matchesDepartment = (department: string | null | undefined, filters: ReportFilters) =>
  !filters.department || department === filters.department

const matchesAcademic = (
  row: { faculty?: string | null; department?: string | null; level?: string | null; graduationYear?: number | null },
  filters: ReportFilters,
) => {
  if (filters.faculty && row.faculty !== filters.faculty) return false
  if (!matchesDepartment(row.department, filters)) return false
  if (filters.level && row.level !== filters.level) return false
  if (filters.year && String(row.graduationYear ?? "") !== filters.year) return false
  return true
}

export const buildReport = async (
  actor: PortalAccount,
  key: ReportKey,
  filters: ReportFilters = {},
) => {
  await assertReports(actor)
  const db = getDb()
  let rows: Record<string, unknown>[] = []
  if (key === "users") {
    const people = await db.select().from(accounts)
    rows = people
      .filter((row) => row.role === "student" || row.role === "alumni")
      .filter((row) => row.status !== "retired")
      .filter((row) => matchesAcademic(row, filters))
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => inRange(row.createdAt, filters))
      .map((row) => ({
        name: row.fullName,
        role: row.role,
        accountId: row.id,
        faculty: row.faculty,
        department: row.department,
        level: row.level,
        graduationYear: row.graduationYear,
        status: row.status,
        joined: row.createdAt.toISOString().slice(0, 10),
      }))
  } else if (key === "employers") {
    const orgs = await db.select().from(organisations)
    rows = orgs
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => inRange(row.createdAt, filters))
      .map((row) => ({ name: row.name, status: row.status, industry: row.industry }))
  } else if (key === "opportunities") {
    const listings = await db.select().from(opportunities)
    rows = listings
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => !filters.category || row.categorySlug === filters.category)
      .filter((row) => inRange(row.createdAt, filters))
      .map((row) => ({ title: row.title, status: row.status, category: row.categorySlug }))
  } else if (key === "applications") {
    const apps = await db
      .select({
        id: applications.id,
        status: applications.status,
        submittedAt: applications.submittedAt,
        name: accounts.fullName,
        accountId: accounts.id,
        faculty: accounts.faculty,
        department: accounts.department,
        level: accounts.level,
        graduationYear: accounts.graduationYear,
        title: opportunities.title,
        category: opportunities.categorySlug,
      })
      .from(applications)
      .innerJoin(accounts, eq(accounts.id, applications.applicantAccountId))
      .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    rows = apps
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => !filters.category || row.category === filters.category)
      .filter((row) => matchesAcademic(row, filters))
      .filter((row) => inRange(row.submittedAt, filters))
      .map((row) => ({
        name: row.name,
        opportunity: row.title,
        accountId: "accountId" in row ? row.accountId : undefined,
        faculty: "faculty" in row ? row.faculty : null,
        department: row.department,
        level: "level" in row ? row.level : null,
        graduationYear: "graduationYear" in row ? row.graduationYear : null,
        status: row.status,
        submittedAt: row.submittedAt.toISOString().slice(0, 10),
      }))
  } else if (key === "interviews") {
    const items = await db
      .select({
        status: interviews.status,
        scheduledAt: interviews.scheduledAt,
        name: accounts.fullName,
        accountId: accounts.id,
        faculty: accounts.faculty,
        department: accounts.department,
        level: accounts.level,
        graduationYear: accounts.graduationYear,
        title: opportunities.title,
      })
      .from(interviews)
      .innerJoin(applications, eq(applications.id, interviews.applicationId))
      .innerJoin(accounts, eq(accounts.id, applications.applicantAccountId))
      .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => matchesAcademic(row, filters))
      .filter((row) => inRange(row.scheduledAt, filters))
      .map((row) => ({
        name: row.name,
        opportunity: row.title,
        accountId: "accountId" in row ? row.accountId : undefined,
        faculty: "faculty" in row ? row.faculty : null,
        department: row.department,
        level: "level" in row ? row.level : null,
        graduationYear: "graduationYear" in row ? row.graduationYear : null,
        status: row.status,
        scheduledAt: row.scheduledAt.toISOString().slice(0, 10),
      }))
  } else if (key === "appointments") {
    const items = await db
      .select({
        status: bookings.status,
        purpose: bookings.purpose,
        createdAt: bookings.createdAt,
        name: accounts.fullName,
        accountId: accounts.id,
        faculty: accounts.faculty,
        department: accounts.department,
        level: accounts.level,
        graduationYear: accounts.graduationYear,
      })
      .from(bookings)
      .leftJoin(accounts, eq(accounts.id, bookings.requesterAccountId))
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => matchesAcademic(row, filters))
      .filter((row) => inRange(row.createdAt, filters))
      .map((row) => ({
        name: row.name ?? "Guest",
        accountId: "accountId" in row ? row.accountId : undefined,
        faculty: "faculty" in row ? row.faculty : null,
        department: row.department,
        level: "level" in row ? row.level : null,
        graduationYear: "graduationYear" in row ? row.graduationYear : null,
        purpose: row.purpose,
        status: row.status,
      }))
  } else if (key === "siwes") {
    const items = await db
      .select({
        organisation: siwesPlacements.organisationName,
        status: siwesPlacements.status,
        createdAt: siwesPlacements.createdAt,
        name: accounts.fullName,
        accountId: accounts.id,
        faculty: accounts.faculty,
        department: accounts.department,
        level: accounts.level,
        graduationYear: accounts.graduationYear,
      })
      .from(siwesPlacements)
      .innerJoin(accounts, eq(accounts.id, siwesPlacements.studentAccountId))
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => matchesAcademic(row, filters))
      .filter((row) => inRange(row.createdAt, filters))
      .map((row) => ({
        name: row.name,
        accountId: "accountId" in row ? row.accountId : undefined,
        faculty: "faculty" in row ? row.faculty : null,
        department: row.department,
        level: "level" in row ? row.level : null,
        graduationYear: "graduationYear" in row ? row.graduationYear : null,
        organisation: row.organisation,
        status: row.status,
      }))
  } else if (key === "seasons") {
    const items = await db.select().from(traineeSeasons)
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => inRange(row.startsAt, filters))
      .map((row) => ({ name: row.name, status: row.status, startsAt: row.startsAt.toISOString().slice(0, 10) }))
  } else if (key === "clinic") {
    const items = await db
      .select({
        status: cvClinicCases.status,
        createdAt: cvClinicCases.createdAt,
        name: accounts.fullName,
        accountId: accounts.id,
        faculty: accounts.faculty,
        department: accounts.department,
        level: accounts.level,
        graduationYear: accounts.graduationYear,
      })
      .from(cvClinicCases)
      .innerJoin(accounts, eq(accounts.id, cvClinicCases.accountId))
    rows = items
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => matchesAcademic(row, filters))
      .filter((row) => inRange(row.createdAt, filters))
      .map((row) => ({
        name: row.name,
        accountId: "accountId" in row ? row.accountId : undefined,
        faculty: "faculty" in row ? row.faculty : null,
        department: row.department,
        level: "level" in row ? row.level : null,
        graduationYear: "graduationYear" in row ? row.graduationYear : null,
        status: row.status,
        submitted: row.createdAt.toISOString().slice(0, 10),
      }))
  } else if (key === "readiness") {
    const items = await db
      .select({
        score: readinessScores.score,
        updatedAt: readinessScores.updatedAt,
        name: accounts.fullName,
        accountId: accounts.id,
        faculty: accounts.faculty,
        department: accounts.department,
        level: accounts.level,
        graduationYear: accounts.graduationYear,
        status: accounts.status,
      })
      .from(readinessScores)
      .innerJoin(accounts, eq(accounts.id, readinessScores.accountId))
    rows = items
      .filter((row) => row.status !== "retired")
      .filter((row) => matchesAcademic(row, filters))
      .filter((row) => inRange(row.updatedAt, filters))
      .map((row) => ({
        name: row.name,
        accountId: row.accountId,
        faculty: row.faculty,
        department: row.department,
        level: row.level,
        graduationYear: row.graduationYear,
        score: row.score,
      }))
  } else if (key === "outcomes") {
    const items = await db
      .select({
        wave: outcomeSurveys.wave,
        destination: outcomeSurveys.destination,
        submittedAt: outcomeSurveys.submittedAt,
        createdAt: outcomeSurveys.createdAt,
        name: accounts.fullName,
        accountId: accounts.id,
        faculty: accounts.faculty,
        department: accounts.department,
        level: accounts.level,
        graduationYear: accounts.graduationYear,
        year: accounts.graduationYear,
      })
      .from(outcomeSurveys)
      .innerJoin(accounts, eq(accounts.id, outcomeSurveys.accountId))
    rows = items
      .filter((row) => !filters.status || row.destination === filters.status)
      .filter((row) => matchesAcademic(row, filters))
      .filter((row) => !filters.year || String(row.year ?? "") === filters.year)
      .filter((row) => inRange(row.submittedAt ?? row.createdAt, filters))
      .map((row) => ({
        name: row.name,
        accountId: "accountId" in row ? row.accountId : undefined,
        faculty: "faculty" in row ? row.faculty : null,
        department: row.department,
        level: "level" in row ? row.level : null,
        graduationYear: "graduationYear" in row ? row.graduationYear : null,
        year: row.year,
        wave: row.wave,
        destination: row.destination,
      }))
  }
  const academics = await loadAcademicRecords(
    rows.map((row) => (typeof row.accountId === "string" ? row.accountId : "")).filter(Boolean),
  )
  rows = rows.map((row) => {
    const academic = typeof row.accountId === "string" ? academicOf(academics, row.accountId) : null
    const rest = { ...row }
    delete rest.accountId
    return academic
      ? {
          ...rest,
          faculty: academic.faculty,
          department: academic.department,
          programme: academic.programme,
          level: academic.level,
          graduationYear: academic.graduationYear,
          academicStatus: academic.academicStatus,
        }
      : rest
  })
  const summary =
    key === "outcomes"
      ? Object.values(
          rows.reduce<Record<string, { department: string; year: string; total: number }>>((groups, row) => {
            const department = String(row.department ?? "Not recorded")
            const year = String(row.year ?? "Not recorded")
            const groupKey = `${department}|${year}`
            const current = groups[groupKey] ?? { department, year, total: 0 }
            current.total += 1
            groups[groupKey] = current
            return groups
          }, {}),
        ).sort((left, right) => left.department.localeCompare(right.department) || left.year.localeCompare(right.year))
      : undefined
  return {
    title: REPORT_TITLES[key],
    total: rows.length,
    rows,
    summary,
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

const describeFilters = (filters: ReportFilters) => {
  const lines: string[] = []
  if (filters.from) lines.push(`From: ${filters.from}`)
  if (filters.to) lines.push(`To: ${filters.to}`)
  if (filters.department) lines.push(`Department: ${filters.department}`)
  if (filters.category) lines.push(`Opportunity type: ${filters.category}`)
  if (filters.status) lines.push(`Status: ${filters.status}`)
  if (filters.year) lines.push(`Graduation year: ${filters.year}`)
  return lines
}

export const exportReportPdf = async (
  actor: PortalAccount,
  key: ReportKey,
  filters: ReportFilters = {},
) => {
  const [report, school] = await Promise.all([buildReport(actor, key, filters), getLiveSchoolConfig()])
  const headers = report.rows[0] ? Object.keys(report.rows[0]) : ["total"]
  const filterLines = describeFilters(filters)
  if (report.summary?.length) {
    filterLines.push(
      ...report.summary.map((row) => `Summary ${row.department} / ${row.year}: ${row.total}`),
    )
  }
  const bytes = renderReportPdf({
    centreName: school.centreName || school.schoolName || "CASEC",
    title: report.title,
    filters: filterLines,
    headers,
    rows: report.rows.map((row) => headers.map((header) => String(row[header] ?? ""))),
    total: report.total,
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
