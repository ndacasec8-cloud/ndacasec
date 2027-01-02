import { and, eq, ne, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  applications,
  bookings,
  cvClinicCases,
  opportunities,
  organisations,
  siwesPlacements,
  verificationCases,
} from "@/server/db/schema"
import { listPermissionsForRole, type PortalAccount } from "@/server/services/accounts"
import { listAuditEntries } from "@/server/services/audit"
import { isModuleEnabled } from "@/server/services/configuration"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { getSetting } from "@/server/services/settings"

export const getAdminDashboard = async (actor: PortalAccount) => {
  if (actor.role !== "casec_admin" && actor.role !== "system_admin") {
    throw new Error("Dashboard not found")
  }
  const db = getDb()
  const countRole = async (role: string) => {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(accounts)
      .where(and(eq(accounts.role, role), ne(accounts.status, "retired")))
    return Number(count)
  }
  const students = await countRole("student")
  const alumni = await countRole("alumni")
  const employers = await countRole("employer")
  const [{ published }] = await db
    .select({ published: sql<number>`count(*)` })
    .from(opportunities)
    .where(eq(opportunities.status, "approved"))
  const [{ pendingListings }] = await db
    .select({ pendingListings: sql<number>`count(*)` })
    .from(opportunities)
    .where(eq(opportunities.status, "pending_review"))
  const [{ applicationTotal }] = await db
    .select({ applicationTotal: sql<number>`count(*)` })
    .from(applications)
  const [{ organisationTotal }] = await db
    .select({ organisationTotal: sql<number>`count(*)` })
    .from(organisations)
  const [{ pendingEmployers }] = await db
    .select({ pendingEmployers: sql<number>`count(*)` })
    .from(organisations)
    .where(eq(organisations.status, "pending_review"))
  const [verificationOn, counsellingOn, siwesOn, clinicOn] = await Promise.all([
    getSetting("studentVerificationRequired").then(Boolean),
    isModuleEnabled("counselling"),
    isModuleEnabled("siwes"),
    isModuleEnabled("cvClinic"),
  ])
  const [{ pendingVerifications }] = verificationOn
    ? await db
        .select({ pendingVerifications: sql<number>`count(*)` })
        .from(verificationCases)
        .innerJoin(accounts, eq(accounts.id, verificationCases.accountId))
        .where(and(eq(verificationCases.status, "pending"), ne(accounts.status, "retired")))
    : [{ pendingVerifications: 0 }]
  const [{ counsellingLoad }] = counsellingOn
    ? await db
        .select({ counsellingLoad: sql<number>`count(*)` })
        .from(bookings)
        .where(eq(bookings.status, "pending"))
    : [{ counsellingLoad: 0 }]
  const [{ siwesQueue }] = siwesOn
    ? await db
        .select({ siwesQueue: sql<number>`count(*)` })
        .from(siwesPlacements)
        .where(eq(siwesPlacements.status, "requested"))
    : [{ siwesQueue: 0 }]
  const [{ clinicQueue }] = clinicOn
    ? await db
        .select({ clinicQueue: sql<number>`count(*)` })
        .from(cvClinicCases)
        .where(eq(cvClinicCases.status, "submitted"))
    : [{ clinicQueue: 0 }]
  const permissions = await listPermissionsForRole(actor.role)
  const { roleLabels } = await getLiveSchoolConfig()
  const recent = permissions.includes("audit.read")
    ? (await listAuditEntries({ permissions, roleLabels, pageSize: 8 })).rows
    : []
  return {
    students,
    alumni,
    employers,
    organisations: Number(organisationTotal),
    publishedOpportunities: Number(published),
    pendingListings: Number(pendingListings),
    applications: Number(applicationTotal),
    pendingEmployers: Number(pendingEmployers),
    pendingVerifications: Number(pendingVerifications),
    counsellingLoad: Number(counsellingLoad),
    siwesQueue: Number(siwesQueue),
    clinicQueue: Number(clinicQueue),
    available: {
      verification: verificationOn,
      counselling: counsellingOn,
      siwes: siwesOn,
      clinic: clinicOn,
    },
    recent,
  }
}

export const getRoleDashboard = async (account: PortalAccount) => {
  const db = getDb()
  if (account.role === "student" || account.role === "alumni") {
    const [{ applicationsCount }] = await db
      .select({ applicationsCount: sql<number>`count(*)` })
      .from(applications)
      .where(eq(applications.applicantAccountId, account.id))
    const [{ bookingsCount }] = await db
      .select({ bookingsCount: sql<number>`count(*)` })
      .from(bookings)
      .where(and(eq(bookings.requesterAccountId, account.id), eq(bookings.status, "pending")))
    return {
      next: [
        Number(applicationsCount) === 0 ? "Apply for an opportunity" : "Track your applications",
        Number(bookingsCount) > 0 ? "A counselling booking is waiting" : "Book counselling if needed",
      ],
      applications: Number(applicationsCount),
      pendingBookings: Number(bookingsCount),
    }
  }
  if (account.role === "employer") {
    const [{ listings }] = await db
      .select({ listings: sql<number>`count(*)` })
      .from(opportunities)
      .where(eq(opportunities.organisationId, account.organisationId ?? "00000000-0000-4000-8000-000000000000"))
    return { next: ["Review applications", "Keep organisation documents current"], listings: Number(listings) }
  }
  if (account.role === "counsellor") {
    const [{ pending }] = await db
      .select({ pending: sql<number>`count(*)` })
      .from(bookings)
      .where(eq(bookings.status, "pending"))
    const [{ clinic }] = await db
      .select({ clinic: sql<number>`count(*)` })
      .from(cvClinicCases)
      .where(eq(cvClinicCases.status, "submitted"))
    return {
      next: ["Review pending bookings", "Claim clinic submissions"],
      pendingBookings: Number(pending),
      clinicQueue: Number(clinic),
    }
  }
  return getAdminDashboard(account)
}
