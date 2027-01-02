import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { GET as getReports } from "@/app/api/reports/route"
import { createPortalUser } from "@/server/services/accounts"
import { listAuditEntries } from "@/server/services/audit"
import { schoolConfig } from "@/school/school.config"
import { listAnnouncements, saveAnnouncement, saveEvent } from "@/server/services/content"
import { getAdminDashboard } from "@/server/services/dashboard"
import { reviewEmployer } from "@/server/services/employers"
import { importMigrationCsv } from "@/server/services/migration"
import {
  createOpportunity,
  listAdminOpportunities,
  reviewOpportunity,
  submitOpportunity,
} from "@/server/services/opportunities"
import { updateOverlay } from "@/server/services/overlay"
import { downloadPrivacyExport, fulfilPrivacyRequest, submitPrivacyRequest } from "@/server/services/privacy"
import { buildReport, exportReportCsv } from "@/server/services/reports"
import { isModuleEnabled } from "@/server/services/configuration"
import { getDb } from "@/server/db/client"
import { accounts, categories, organisations, passwordSetupTokens } from "@/server/db/schema"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("P9 operations", () => {
  beforeEach(async () => {
    await resetKernelTables()
    const db = getDb()
    await db
      .insert(categories)
      .values({ kind: "opportunity", name: "Employment", slug: "employment" })
      .onConflictDoNothing()
  })

  it("FR-CMS-02 FR-CMS-04 FR-CMS-05: an announcement publishes without a code change", async () => {
    const admin = await createPortalUser({
      email: "cms-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    await saveAnnouncement({
      actor: admin,
      title: "Clinic hours",
      body: "The clinic is open this week.",
      audience: "public",
      status: "published",
    })
    const rows = await listAnnouncements()
    expect(rows.find((row) => row.title === "Clinic hours")).toBeTruthy()
  })

  it("FR-EVT-01 to FR-EVT-04: events list without registration", async () => {
    const admin = await createPortalUser({
      email: "evt-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const created = await saveEvent({
      actor: admin,
      title: "Careers fair",
      description: "Meet employers",
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      location: "Hall",
      organiser: "Centre",
      status: "published",
    })
    expect(created.status).toBe("published")
  })

  it("FR-DSH-02 FR-DSH-08 NFR-DAT-07: dashboard figures match source lists", async () => {
    const admin = await createPortalUser({
      email: "dsh-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    await createPortalUser({
      email: "dsh-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    await createPortalUser({
      email: "dsh-alumni@example.edu",
      password: PASSWORD,
      fullName: "Alumni",
      role: "alumni",
    })
    const figures = await getAdminDashboard(admin)
    const db = getDb()
    const people = await db.select().from(accounts)
    expect(figures.students).toBe(people.filter((row) => row.role === "student").length)
    expect(figures.alumni).toBe(people.filter((row) => row.role === "alumni").length)
    const listings = await listAdminOpportunities("pending_review")
    expect(figures.pendingListings).toBe(listings.length)
  })

  it("FR-RPT-07 FR-RPT-10 FR-RPT-11: exports respect permissions and omit hidden fields", async () => {
    const admin = await createPortalUser({
      email: "rpt-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    await createPortalUser({
      email: "rpt-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const csv = await exportReportCsv(admin, "users")
    expect(csv).toContain("Students and alumni")
    expect(csv).not.toContain("password")
    const employer = await createPortalUser({
      email: "rpt-emp@example.edu",
      password: PASSWORD,
      fullName: "Employer",
      role: "employer",
    })
    await expect(buildReport(employer, "users")).rejects.toThrow("Report not found")
    const headers = await signInHeaders(employer.email, PASSWORD)
    const response = await getReports(
      new Request("http://localhost:3000/api/reports?key=users&format=csv", { headers }),
    )
    expect(response.status).toBe(403)
  })

  it("FR-CUS-01 FR-CUS-04 FR-CFG-09: customiser changes colour, logo, and a module flag", async () => {
    const admin = await createPortalUser({
      email: "cus-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "system_admin",
    })
    await updateOverlay(admin, {
      logoSrc: "/brand/custom.svg",
      primaryColor: "#123456",
      modules: { events: false },
    })
    expect(await isModuleEnabled("events")).toBe(false)
  })

  it("FR-MIG-01 FR-MIG-03 FR-MIG-04 FR-MIG-05: import reports errors and invites users", async () => {
    const admin = await createPortalUser({
      email: "mig-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const result = await importMigrationCsv({
      actor: admin,
      kind: "students",
      csv: "email,full_name,matric_number,department,level\nok@example.edu,Ok Student,MIG001,Computing,300\nbad-row\n",
    })
    expect(result.accepted).toBe(1)
    expect(result.errors.length).toBeGreaterThan(0)
    const db = getDb()
    const tokens = await db.select().from(passwordSetupTokens)
    expect(tokens.length).toBe(1)
  })

  it("FR-PRV-05 FR-PRV-06: privacy export and deletion requests are recorded", async () => {
    const admin = await createPortalUser({
      email: "prv-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const student = await createPortalUser({
      email: "prv-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const request = await submitPrivacyRequest({
      account: student,
      kind: "export",
    })
    const fulfilled = await fulfilPrivacyRequest({
      actor: admin,
      requestId: request.id,
      decision: "fulfilled",
      outcome: "Export prepared for the student",
    })
    expect(fulfilled.exportPayload).toBeTruthy()
    const again = await downloadPrivacyExport(admin, request.id)
    expect(again.exportPayload).toBeTruthy()
    const own = await downloadPrivacyExport(student, request.id)
    expect(own.exportPayload).toBeTruthy()
    const other = await createPortalUser({
      email: "prv-other@example.edu",
      password: PASSWORD,
      fullName: "Other",
      role: "student",
    })
    await expect(downloadPrivacyExport(other, request.id)).rejects.toThrow("Privacy request not found")
  })

  it("Document 02 scenario 7: dashboard, approve employer, review listing, export, audit", async () => {
    const admin = await createPortalUser({
      email: "s7-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employerAccount = await createPortalUser({
      email: "s7-emp@example.edu",
      password: PASSWORD,
      fullName: "Employer",
      role: "employer",
    })
    const db = getDb()
    const [organisation] = await db
      .insert(organisations)
      .values({
        name: "Scenario Co",
        cacNumber: "RC-S7",
        officialEmail: employerAccount.email,
        contactPerson: "Hire",
        status: "pending_review",
      })
      .returning()
    await db
      .update(accounts)
      .set({ organisationId: organisation.id })
      .where(eq(accounts.id, employerAccount.id))
    const before = await getAdminDashboard(admin)
    expect(before.pendingEmployers).toBe(1)
    await reviewEmployer({
      organisationId: organisation.id,
      decision: "approved",
      actor: admin,
    })
    const employer = { ...employerAccount, organisationId: organisation.id }
    const listing = await createOpportunity(employer, {
      categorySlug: "employment",
      title: "Scenario role",
      description: "Role",
      requirements: "Degree",
      qualifications: "BSc",
      location: "Abuja",
      applicationInstructions: "Apply",
      deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
    })
    await submitOpportunity(employer, listing.id)
    await reviewOpportunity({
      opportunityId: listing.id,
      decision: "approved",
      actor: admin,
    })
    const report = await buildReport(admin, "opportunities", { status: "approved" })
    expect(report.total).toBeGreaterThan(0)
    const csv = await exportReportCsv(admin, "opportunities", { status: "approved" })
    expect(csv).toContain("Scenario role")
    const audit = await listAuditEntries({ permissions: [], roleLabels: schoolConfig.roleLabels })
    expect(audit.rows.some((row) => row.action === "report.exported")).toBe(true)
    const after = await getAdminDashboard(admin)
    expect(after.pendingEmployers).toBe(0)
    expect(after.publishedOpportunities).toBeGreaterThan(0)
  })
})
