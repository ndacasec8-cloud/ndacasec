import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { GET as getAdminProfiles } from "@/app/api/admin/profiles/route"
import { GET as downloadFile } from "@/app/api/files/[id]/download/route"
import { GET as getProfileById } from "@/app/api/profile/[accountId]/route"
import { GET as getOwnProfileRoute } from "@/app/api/profile/route"
import { ROLES, type Role } from "@/server/auth/roles"
import { createPortalUser } from "@/server/services/accounts"
import { completeUpload, requestUpload } from "@/server/services/documents"
import { getObjectStore } from "@/server/files"
import {
  attachProfileDocument,
  getOwnProfile,
  searchProfiles,
  updateProfile,
} from "@/server/services/profiles"
import { getDb } from "@/server/db/client"
import { verificationCases } from "@/server/db/schema"
import { attachPackDocument, attachStudentPack } from "@/test/profile-pack"
import { anonymousHeaders, signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const fillProfile = async (email: string, role: "student" | "alumni") => {
  const account = await createPortalUser({
    email,
    password: PASSWORD,
    fullName: role === "student" ? "Profile Student" : "Profile Alumni",
    role,
  })
  await updateProfile(account, {
    phone: "08001112222",
    programme: "BSc Computing",
    department: "Computer Science",
    academicStatus: role === "student" ? "current_student" : undefined,
    level: role === "student" ? "300" : undefined,
    graduationYear: role === "alumni" ? 2024 : undefined,
    qualification: "BSc",
    matricNumber: role === "student" ? "NDA301" : "NDA401",
    skills: ["Analysis"],
    careerObjectives: "Build useful systems.",
  })
  return account
}

const attachCv = async (account: Awaited<ReturnType<typeof createPortalUser>>) => {
  const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
  const grant = await requestUpload({
    ownerAccountId: account.id,
    actorUserId: account.userId,
    filename: "cv.pdf",
    contentType: "application/pdf",
    byteSize: pdf.byteLength,
    purpose: "cv",
  })
  await getObjectStore().put(`cv/${account.id}/${grant.documentId}/cv.pdf`, pdf, "application/pdf")
  await completeUpload({
    documentId: grant.documentId,
    actorAccountId: account.id,
    actorUserId: account.userId,
    canReadAny: false,
  })
  await attachProfileDocument({ account, documentId: grant.documentId, kind: "cv" })
  return grant.documentId
}

describe("P3 profiles", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("FR-PRO-01 to FR-PRO-04 FR-PRO-10 FR-PRO-11: owner sees missing items until complete", async () => {
    const student = await createPortalUser({
      email: "owner-profile@example.edu",
      password: PASSWORD,
      fullName: "Owner",
      role: "student",
    })
    const empty = await getOwnProfile(student)
    expect(empty.missing.length).toBeGreaterThan(0)
    expect(empty.completeness).toBeLessThan(100)
    await fillProfile("filled@example.edu", "student")
    const filledAccount = await createPortalUser({
      email: "filled2@example.edu",
      password: PASSWORD,
      fullName: "Filled",
      role: "student",
    })
    const steps: { completeness: number }[] = []
    const emptyFilled = await getOwnProfile(filledAccount)
    steps.push({ completeness: emptyFilled.completeness })
    await updateProfile(filledAccount, { academicStatus: "current_student" })
    steps.push({ completeness: (await getOwnProfile(filledAccount)).completeness })
    await updateProfile(filledAccount, {
      phone: "0800",
      programme: "BSc",
      department: "Computer Science",
      level: "200",
      qualification: "BSc",
      matricNumber: "NDA222",
      skills: ["SQL"],
      careerObjectives: "Work.",
    })
    const fieldsOnly = await getOwnProfile(filledAccount)
    expect(fieldsOnly.completeness).toBeLessThan(100)
    expect(fieldsOnly.missing).toEqual(expect.arrayContaining(["cv", "passport_photo", "student_id"]))
    await attachStudentPack(filledAccount)
    const complete = await getOwnProfile(filledAccount)
    expect(complete.missing).toEqual([])
    expect(complete.completeness).toBe(100)
    expect(complete.checklist.every((item) => item.done)).toBe(true)
    expect(steps[0]?.completeness).toBeLessThan(steps[1]?.completeness ?? 0)
  })

  it("FR-PRO-11: graduated students need graduation year and graduate documents", async () => {
    const student = await createPortalUser({
      email: "graduate-profile@example.edu",
      password: PASSWORD,
      fullName: "Graduate",
      role: "student",
    })
    await updateProfile(student, {
      academicStatus: "graduated",
      phone: "0800",
      programme: "BSc",
      department: "Computer Science",
      qualification: "BSc",
      matricNumber: "NDA333",
      skills: ["SQL"],
      careerObjectives: "Work.",
    })
    const pending = await getOwnProfile(student)
    expect(pending.missing).toEqual(expect.arrayContaining(["graduationYear", "graduation_proof"]))
    expect(pending.missing).not.toContain("level")
    expect(pending.missing).not.toContain("student_id")
    expect(pending.checklist.map((item) => item.key)).toEqual(
      expect.arrayContaining(["graduationYear", "graduation_proof", "passport_photo", "cv"]),
    )
    const proofId = await attachPackDocument(student, "graduation_proof")
    const db = getDb()
    const [verification] = await db
      .select()
      .from(verificationCases)
      .where(eq(verificationCases.accountId, student.id))
    expect(verification).toMatchObject({
      kind: "alumni",
      status: "pending",
      evidenceDocumentId: proofId,
    })

    await updateProfile(student, { graduationYear: 2020 })
    const returned = await updateProfile(student, { academicStatus: "current_student" })
    expect(returned.graduationYear).toBeNull()
    expect(returned.checklist.map((item) => item.key)).toContain("level")
  })

  it("FR-PRO-03: rejects a department outside the overlay and CGPA beyond the grading scale", async () => {
    const student = await createPortalUser({
      email: "scale@example.edu",
      password: PASSWORD,
      fullName: "Scale",
      role: "student",
    })
    await expect(updateProfile(student, { department: "NotACampusDepartment" })).rejects.toThrow(
      "Department",
    )
    await expect(updateProfile(student, { cgpa: 9 })).rejects.toThrow("CGPA")
  })

  it("FR-PRO-12 BR-12 BR-28: another student, employer, and anonymous callers cannot read a profile or CV", async () => {
    const owner = await fillProfile("private-owner@example.edu", "student")
    const cvId = await attachCv(owner)
    const other = await createPortalUser({
      email: "other-student@example.edu",
      password: PASSWORD,
      fullName: "Other",
      role: "student",
    })
    const employer = await createPortalUser({
      email: "employer-profile@example.edu",
      password: PASSWORD,
      fullName: "Employer",
      role: "employer",
    })

    const otherHeaders = await signInHeaders(other.email, PASSWORD)
    const employerHeaders = await signInHeaders(employer.email, PASSWORD)
    const ownerHeaders = await signInHeaders(owner.email, PASSWORD)

    expect(
      (
        await getProfileById(
          new Request(`http://localhost:3000/api/profile/${owner.id}`, { headers: otherHeaders }),
          { params: Promise.resolve({ accountId: owner.id }) },
        )
      ).status,
    ).toBe(404)
    expect(
      (
        await getProfileById(
          new Request(`http://localhost:3000/api/profile/${owner.id}`, {
            headers: employerHeaders,
          }),
          { params: Promise.resolve({ accountId: owner.id }) },
        )
      ).status,
    ).toBe(404)
    expect(
      (
        await getProfileById(
          new Request(`http://localhost:3000/api/profile/${owner.id}`, {
            headers: anonymousHeaders(),
          }),
          { params: Promise.resolve({ accountId: owner.id }) },
        )
      ).status,
    ).toBe(401)

    expect(
      (
        await downloadFile(
          new Request(`http://localhost:3000/api/files/${cvId}/download`, { headers: otherHeaders }),
          { params: Promise.resolve({ id: cvId }) },
        )
      ).status,
    ).toBe(404)
    expect(
      (
        await downloadFile(
          new Request(`http://localhost:3000/api/files/${cvId}/download`, {
            headers: employerHeaders,
          }),
          { params: Promise.resolve({ id: cvId }) },
        )
      ).status,
    ).toBe(404)
    expect(
      (
        await downloadFile(
          new Request(`http://localhost:3000/api/files/${cvId}/download`, { headers: ownerHeaders }),
          { params: Promise.resolve({ id: cvId }) },
        )
      ).status,
    ).toBe(200)
  })

  it("finds a student by graduation year and exports the filtered list", async () => {
    const student = await fillProfile("grad-year@example.edu", "student")
    await updateProfile(student, { academicStatus: "graduated", graduationYear: 2025 })
    const found = await searchProfiles({ graduationYear: 2025, role: "student" })
    expect(found.rows.some((row) => row.accountId === student.id && row.graduationYear === 2025)).toBe(true)
    const missed = await searchProfiles({ graduationYear: 2019, role: "student" })
    expect(missed.rows.some((row) => row.accountId === student.id)).toBe(false)
    const waiting = await searchProfiles({ verification: "waiting", query: "grad-year@example.edu" })
    expect(waiting.rows.some((row) => row.accountId === student.id)).toBe(true)
    const verified = await searchProfiles({ verification: "verified", query: "grad-year@example.edu" })
    expect(verified.rows.some((row) => row.accountId === student.id)).toBe(false)
    const admin = await createPortalUser({
      email: "csv-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const headers = await signInHeaders(admin.email, PASSWORD)
    const response = await getAdminProfiles(
      new Request("http://localhost:3000/api/admin/profiles?graduationYear=2025&format=csv", { headers }),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toContain("text/csv")
    expect(await response.text()).toContain("grad-year@example.edu")
  })

  it("FR-PRO-07 FR-PRO-08: admin can find a profile by department and completeness", async () => {
    const admin = await createPortalUser({
      email: "profile-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    await fillProfile("search-me@example.edu", "student")
    const found = await searchProfiles({ department: "Computer Science", maxCompleteness: 99 })
    expect(found.total).toBeGreaterThan(0)
    const headers = await signInHeaders(admin.email, PASSWORD)
    const response = await getAdminProfiles(
      new Request("http://localhost:3000/api/admin/profiles?department=Computing", { headers }),
    )
    expect(response.status).toBe(200)
  })

  it.each(ROLES)("admin profile search permission for %s", async (role: Role) => {
    await createPortalUser({
      email: `${role}-profiles@example.edu`,
      password: PASSWORD,
      fullName: role,
      role,
    })
    const headers = await signInHeaders(`${role}-profiles@example.edu`, PASSWORD)
    const response = await getAdminProfiles(
      new Request("http://localhost:3000/api/admin/profiles", { headers }),
    )
    const allowed = role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })

  it("FR-PRO-05 FR-PRO-06: owner can replace a CV and supporting document", async () => {
    const student = await fillProfile("docs-owner@example.edu", "student")
    const first = await attachCv(student)
    const second = await attachCv(student)
    const profile = await getOwnProfile(student)
    expect(profile.cvDocumentId).toBe(second)
    expect(profile.cvDocumentId).not.toBe(first)
  })

  it("alumni can maintain a graduate profile", async () => {
    const alumni = await fillProfile("alumni-profile@example.edu", "alumni")
    const view = await getOwnProfile(alumni)
    expect(view.role).toBe("alumni")
    expect(view.graduationYear).toBe(2024)
    const headers = await signInHeaders(alumni.email, PASSWORD)
    const response = await getOwnProfileRoute(
      new Request("http://localhost:3000/api/profile", { headers }),
    )
    expect(response.status).toBe(200)
  })
})
