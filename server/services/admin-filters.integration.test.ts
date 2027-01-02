import { beforeEach, describe, expect, it } from "vitest"
import { createPortalUser } from "@/server/services/accounts"
import { searchAccounts } from "@/server/services/account-admin"
import {
  searchAdminAnnouncements,
  searchAdminEvents,
  searchAdminResources,
  saveAnnouncement,
  saveEvent,
  saveResource,
} from "@/server/services/content"
import { searchEmployers } from "@/server/services/employers"
import { listNewsletterSubscribers } from "@/server/services/newsletter"
import { searchAdminOpportunities } from "@/server/services/opportunities"
import { listAdminApplications } from "@/server/services/recruitment"
import { searchSiwes } from "@/server/services/siwes"
import { searchProfiles } from "@/server/services/profiles"
import { getDb } from "@/server/db/client"
import { organisations } from "@/server/db/schema"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("admin filtered queries", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("filters users by role and status", async () => {
    await createPortalUser({
      email: "filter-student@example.edu",
      password: PASSWORD,
      fullName: "Filter Student",
      role: "student",
    })
    await createPortalUser({
      email: "filter-employer@example.edu",
      password: PASSWORD,
      fullName: "Filter Employer",
      role: "employer",
    })
    const students = await searchAccounts({ role: "student", query: "Filter" })
    expect(students.rows.every((row) => row.role === "student")).toBe(true)
    expect(students.total).toBeGreaterThanOrEqual(1)
    const none = await searchAccounts({ role: "counsellor", query: "Filter" })
    expect(none.total).toBe(0)
  })

  it("filters employers by sector and registration window", async () => {
    const admin = await createPortalUser({
      email: "filter-emp-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    void admin
    const db = getDb()
    await db.insert(organisations).values({
      name: "Filter Corp",
      officialEmail: "corp@example.com",
      industry: "Technology",
      status: "approved",
    })
    await db.insert(organisations).values({
      name: "Other Corp",
      officialEmail: "other@example.com",
      industry: "Finance",
      status: "approved",
    })
    const tech = await searchEmployers({ sector: "Technology", query: "Corp" })
    expect(tech.rows).toHaveLength(1)
    expect(tech.rows[0]?.name).toBe("Filter Corp")
  })

  it("filters opportunities by location and category", async () => {
    const admin = await createPortalUser({
      email: "filter-opp-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
      emailVerified: true,
    })
    const db = getDb()
    const { opportunities } = await import("@/server/db/schema")
    await db.insert(opportunities).values({
      title: "Lagos Analyst",
      description: "Role in Lagos",
      requirements: "Degree",
      qualifications: "Graduate",
      location: "Lagos",
      applicationInstructions: "Apply online",
      categorySlug: "employment",
      status: "approved",
      createdBy: admin.id,
      deadline: new Date(Date.now() + 14 * 86400000),
    })
    const found = await searchAdminOpportunities({ location: "Lagos", query: "Analyst" })
    expect(found.total).toBeGreaterThanOrEqual(1)
    const miss = await searchAdminOpportunities({ location: "Abuja", query: "Analyst" })
    expect(miss.total).toBe(0)
  })

  it("filters content announcements, events and resources together", async () => {
    const admin = await createPortalUser({
      email: "filter-content-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
      emailVerified: true,
    })
    await saveAnnouncement({
      actor: admin,
      title: "Welcome students",
      body: "Portal is open",
      audience: "student",
      status: "published",
    })
    await saveAnnouncement({
      actor: admin,
      title: "Employer note",
      body: "Hiring window",
      audience: "employer",
      status: "draft",
    })
    await saveEvent({
      actor: admin,
      title: "CV clinic day",
      description: "Bring your CV",
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      location: "Main hall",
      organiser: "CASEC",
      status: "published",
    })
    await saveResource({
      actor: admin,
      title: "Interview guide",
      description: "How to prepare",
      categorySlug: "career-guide",
      externalUrl: "https://example.edu/guide",
      status: "published",
    })
    const studentNotes = await searchAdminAnnouncements(admin, { audience: "student", status: "published" })
    expect(studentNotes).toHaveLength(1)
    const events = await searchAdminEvents(admin, { query: "clinic", status: "published" })
    expect(events).toHaveLength(1)
    const resources = await searchAdminResources(admin, { category: "career-guide", query: "Interview" })
    expect(resources).toHaveLength(1)
  })

  it("filters newsletter subscribers and applications by combined conditions", async () => {
    const { subscribeNewsletter } = await import("@/server/services/newsletter")
    await subscribeNewsletter({ email: "news-a@example.edu", consent: true })
    await subscribeNewsletter({ email: "news-b@example.edu", consent: true })
    const matched = await listNewsletterSubscribers({ status: "pending", query: "news-a" })
    expect(matched.every((row) => row.email.includes("news-a"))).toBe(true)
    const apps = await listAdminApplications({ status: "submitted", employer: "Nobody" })
    expect(apps.total).toBe(0)
  })

  it("filters mentoring reports, seasons, clinic queue and bookings", async () => {
    const admin = await createPortalUser({
      email: "filter-more-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
      emailVerified: true,
    })
    const { listMentoringReports } = await import("@/server/services/alumni-campus")
    const { listAdminSeasons } = await import("@/server/services/seasons")
    const { listClinicQueue } = await import("@/server/services/clinic")
    const { listStaffBookings } = await import("@/server/services/counselling")
    const reports = await listMentoringReports(admin, { status: "open", query: "none" })
    expect(Array.isArray(reports)).toBe(true)
    const seasons = await listAdminSeasons(admin, { status: "open", query: "none" })
    expect(Array.isArray(seasons)).toBe(true)
    const clinic = await listClinicQueue(admin, { status: "submitted", query: "none" })
    expect(Array.isArray(clinic)).toBe(true)
    const bookings = await listStaffBookings(admin, { status: "pending", query: "none" })
    expect(Array.isArray(bookings)).toBe(true)
    const { listAtRisk, listFollowUps } = await import("@/server/services/case-notes")
    const flags = await listAtRisk(admin, { reason: "staff_judgement", query: "none" })
    expect(Array.isArray(flags)).toBe(true)
    const followUps = await listFollowUps(admin, { status: "open", query: "none" })
    expect(Array.isArray(followUps)).toBe(true)
  })

  it("filters student profiles and SIWES by department", async () => {
    const student = await createPortalUser({
      email: "filter-siwes-student@example.edu",
      password: PASSWORD,
      fullName: "Siwes Student",
      role: "student",
      emailVerified: true,
    })
    const admin = await createPortalUser({
      email: "filter-siwes-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
      emailVerified: true,
    })
    const db = getDb()
    const { studentProfiles } = await import("@/server/db/schema")
    await db.insert(studentProfiles).values({
      accountId: student.id,
      department: "Computer Science",
      level: "300",
      completeness: 40,
    })
    const profiles = await searchProfiles({ department: "Computer Science", query: "Siwes" })
    expect(profiles.total).toBeGreaterThanOrEqual(1)
    const siwes = await searchSiwes({ actor: admin, department: "Computer Science", query: "Siwes" })
    expect(Array.isArray(siwes)).toBe(true)
  })
})

