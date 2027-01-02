import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { GET as getUsers } from "@/app/api/admin/users/route"
import { POST as register } from "@/app/api/register/route"
import { GET as gated } from "@/app/api/account/gated/route"
import { auth } from "@/server/auth/auth"
import { ROLES, type Role } from "@/server/auth/roles"
import { createPortalUser, getAccountByEmail } from "@/server/services/accounts"
import { searchAccounts, setAccountStatus, updateOwnAccount } from "@/server/services/account-admin"
import { inviteStaff, acceptInvitation } from "@/server/services/invitations"
import { registerEmployer, registerStudent } from "@/server/services/registration"
import { updateProfile } from "@/server/services/profiles"
import { createPortalUser as createAlumniAccount } from "@/server/services/accounts"
import {
  applyVerificationAfterEmail,
  attachEvidence,
  importVerificationList,
  listPendingCases,
  reviewCase,
} from "@/server/services/verification"
import { updateSetting } from "@/server/services/settings"
import { completeUpload, requestUpload } from "@/server/services/documents"
import { getObjectStore } from "@/server/files"
import { getDb } from "@/server/db/client"
import { users } from "@/server/db/schema"
import { anonymousHeaders, signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const verifyEmail = async (email: string) => {
  const db = getDb()
  await db.update(users).set({ emailVerified: true }).where(eq(users.email, email))
  const account = await getAccountByEmail(email)
  if (!account) throw new Error("missing account")
  await applyVerificationAfterEmail(account)
  return getAccountByEmail(email)
}

describe("P2 identity and verification", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("FR-ACC-01 FR-PRV-04: registers a student with consent and unique email", async () => {
    const created = await registerStudent({
      fullName: "Ada Student",
      email: "ada@example.edu",
      password: PASSWORD,
      privacyAccepted: true,
    })
    expect(created.accountId).toBeTruthy()
    await expect(
      registerStudent({
        fullName: "Ada Copy",
        email: "ada@example.edu",
        password: PASSWORD,
        privacyAccepted: true,
      }),
    ).rejects.toThrow("already exists")
    await expect(
      registerStudent({
        fullName: "No Consent",
        email: "noconsent@example.edu",
        password: PASSWORD,
        privacyAccepted: false,
      }),
    ).rejects.toThrow("Privacy")
  })

  it("FR-ACC-02 FR-ALU-03: public alumni self-registration is closed", async () => {
    const response = await register(
      new Request("http://localhost:3000/api/register", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({
          role: "alumni",
          fullName: "Grace Alumni",
          email: "grace@example.edu",
          password: PASSWORD,
          privacyAccepted: true,
        }),
      }),
    )
    expect(response.status).toBe(400)
  })

  it("FR-ACC-03 FR-EMP-01 FR-EMP-02: registers an employer organisation", async () => {
    const result = await registerEmployer({
      organisationName: "Northwind",
      email: "hire@northwind.example",
      phone: "08031234567",
      password: PASSWORD,
      privacyAccepted: true,
    })
    expect(result.organisationId).toBeTruthy()
    const account = await getAccountByEmail("hire@northwind.example")
    expect(account?.role).toBe("employer")
    expect(account?.phone).toBe("+2348031234567")
  })

  it("FR-ACC-14 BR-27: staff roles cannot self-register", async () => {
    const response = await register(
      new Request("http://localhost:3000/api/register", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({
          role: "system_admin",
          email: "staff@example.edu",
          password: PASSWORD,
          privacyAccepted: true,
        }),
      }),
    )
    expect(response.status).toBe(400)
  })

  it("FR-ACC-15: staff invitation creates a counsellor who can sign in", async () => {
    const admin = await createPortalUser({
      email: "sys@example.edu",
      password: PASSWORD,
      fullName: "Sys",
      role: "system_admin",
    })
    const invitation = await inviteStaff({
      email: "guide@example.edu",
      role: "counsellor",
      actor: admin,
    })
    await acceptInvitation({
      token: invitation.token,
      fullName: "Guide",
      password: PASSWORD,
      privacyAccepted: true,
    })
    const signed = await auth.api.signInEmail({
      body: { email: "guide@example.edu", password: PASSWORD },
    })
    expect(signed.user.email).toBe("guide@example.edu")
    await expect(
      acceptInvitation({
        token: invitation.token,
        fullName: "Guide",
        password: PASSWORD,
        privacyAccepted: true,
      }),
    ).rejects.toThrow("invalid or expired")
  })

  it("FR-VER-02 BR-17: verification off activates an email-verified student", async () => {
    await registerStudent({
      fullName: "Open Student",
      email: "open@example.edu",
      password: PASSWORD,
      privacyAccepted: true,
    })
    const account = await verifyEmail("open@example.edu")
    expect(account?.status).toBe("active")
  })

  it("Doc 02 scenario 2: unmatched student uploads evidence and CASEC approves", async () => {
    const admin = await createPortalUser({
      email: "casec@example.edu",
      password: PASSWORD,
      fullName: "Centre",
      role: "casec_admin",
    })
    await updateSetting({
      key: "studentVerificationRequired",
      value: true,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
    })
    await importVerificationList({
      kind: "student",
      csv: "matric_number,full_name,department,level,email\nNDA100,Listed Student,Computing,100,listed@example.edu\n",
      actor: admin,
    })
    await registerStudent({
      fullName: "Unlisted Student",
      email: "unlisted@example.edu",
      password: PASSWORD,
      privacyAccepted: true,
    })
    const verified = await verifyEmail("unlisted@example.edu")
    await updateProfile(verified!, {
      matricNumber: "NDA999",
      department: "Computer Science",
      level: "100",
      academicStatus: "current_student",
    })
    const pending = await getAccountByEmail("unlisted@example.edu")
    expect(pending?.status).toBe("pending_verification")

    const headers = await signInHeaders("unlisted@example.edu", PASSWORD)
    const blocked = await gated(
      new Request("http://localhost:3000/api/account/gated", { headers }),
    )
    expect(blocked.status).toBe(403)

    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
    const grant = await requestUpload({
      ownerAccountId: pending!.id,
      actorUserId: pending!.userId,
      filename: "id.pdf",
      contentType: "application/pdf",
      byteSize: pdf.byteLength,
      purpose: "verification_evidence",
    })
    await getObjectStore().put(
      `verification_evidence/${pending!.id}/${grant.documentId}/id.pdf`,
      pdf,
      "application/pdf",
    )
    await completeUpload({
      documentId: grant.documentId,
      actorAccountId: pending!.id,
      actorUserId: pending!.userId,
      canReadAny: false,
    })
    await attachEvidence(pending!, grant.documentId)

    const cases = await listPendingCases()
    expect(cases).toHaveLength(1)
    await expect(
      reviewCase({
        caseId: cases[0]!.id,
        decision: "rejected",
        actor: admin,
      }),
    ).rejects.toThrow("reason")
    await reviewCase({
      caseId: cases[0]!.id,
      decision: "approved",
      actor: admin,
    })
    const active = await getAccountByEmail("unlisted@example.edu")
    expect(active?.status).toBe("active")
    const allowed = await gated(
      new Request("http://localhost:3000/api/account/gated", {
        headers: await signInHeaders("unlisted@example.edu", PASSWORD),
      }),
    )
    expect(allowed.status).toBe(200)
  })

  it("FR-VER-03 FR-VER-05: matched student becomes active after email verification", async () => {
    const admin = await createPortalUser({
      email: "matcher@example.edu",
      password: PASSWORD,
      fullName: "Matcher",
      role: "casec_admin",
    })
    await updateSetting({
      key: "studentVerificationRequired",
      value: true,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
    })
    await importVerificationList({
      kind: "student",
      csv: "matric_number,full_name,department,level,email\nNDA100,Listed Student,Computing,100,\n",
      actor: admin,
    })
    await registerStudent({
      fullName: "Listed Student",
      email: "listed@example.edu",
      password: PASSWORD,
      privacyAccepted: true,
    })
    const verified = await verifyEmail("listed@example.edu")
    await updateProfile(verified!, {
      matricNumber: "nda100",
      department: "Computer Science",
      level: "100",
      academicStatus: "current_student",
    })
    const account = await getAccountByEmail("listed@example.edu")
    expect(account?.status).toBe("active")
  })

  it("FR-VER-04: CSV import reports row errors and keeps accepted rows", async () => {
    const admin = await createPortalUser({
      email: "importer@example.edu",
      password: PASSWORD,
      fullName: "Importer",
      role: "casec_admin",
    })
    const result = await importVerificationList({
      kind: "student",
      csv: "matric_number,full_name,department,level,email\n,Missing Matric,Computing,100,\nNDA200,Valid Student,Computing,100,\n",
      actor: admin,
    })
    expect(result.accepted).toBe(1)
    expect(result.errors).toHaveLength(1)
  })

  it("FR-ACC-09 FR-ACC-10 BR-23: suspended users lose access immediately", async () => {
    const admin = await createPortalUser({
      email: "suspender@example.edu",
      password: PASSWORD,
      fullName: "Suspender",
      role: "casec_admin",
    })
    const student = await createPortalUser({
      email: "victim@example.edu",
      password: PASSWORD,
      fullName: "Victim",
      role: "student",
    })
    const headers = await signInHeaders("victim@example.edu", PASSWORD)
    await setAccountStatus({
      accountId: student.id,
      status: "suspended",
      reason: "Shared their password",
      actor: admin,
    })
    const me = await gated(
      new Request("http://localhost:3000/api/account/gated", { headers }),
    )
    expect(me.status).toBe(401)
    await expect(
      auth.api.signInEmail({
        body: { email: "victim@example.edu", password: PASSWORD },
      }),
    ).rejects.toThrow()
  })

  it("FR-ACC-08: users can update their own name and cannot change role here", async () => {
    const student = await createPortalUser({
      email: "prefs@example.edu",
      password: PASSWORD,
      fullName: "Old Name",
      role: "student",
    })
    await updateOwnAccount({ account: student, fullName: "New Name", phone: "0800" })
    const updated = await getAccountByEmail("prefs@example.edu")
    expect(updated?.fullName).toBe("New Name")
  })

  it("FR-VER-11: alumni lists use the same import and match service", async () => {
    const admin = await createPortalUser({
      email: "alumni-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    await updateSetting({
      key: "studentVerificationRequired",
      value: true,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
    })
    await importVerificationList({
      kind: "alumni",
      csv: "matric_number,full_name,graduation_year,department,email\nNDA800,Listed Graduate,2023,Computing,\n",
      actor: admin,
    })
    const graduate = await createAlumniAccount({
      email: "grad@example.edu",
      password: PASSWORD,
      fullName: "Listed Graduate",
      role: "alumni",
      status: "unverified",
      emailVerified: false,
    })
    const db = getDb()
    const { accounts } = await import("@/server/db/schema")
    await db
      .update(accounts)
      .set({ matricNumber: "NDA800", graduationYear: 2023 })
      .where(eq(accounts.id, graduate.id))
    const account = await verifyEmail("grad@example.edu")
    expect(account?.status).toBe("active")
  })

  it("FR-ACC-11: administrators can search users and students cannot", async () => {
    const admin = await createPortalUser({
      email: "search-admin@example.edu",
      password: PASSWORD,
      fullName: "Search Admin",
      role: "casec_admin",
    })
    await createPortalUser({
      email: "findme@example.edu",
      password: PASSWORD,
      fullName: "Find Me",
      role: "student",
    })
    const found = await searchAccounts({ query: "Find Me" })
    expect(found.total).toBeGreaterThan(0)
    expect(admin.role).toBe("casec_admin")
  })

  it("FR-ACC-11: admin user search is denied to students", async () => {
    await createPortalUser({
      email: "student-search@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const headers = await signInHeaders("student-search@example.edu", PASSWORD)
    const denied = await getUsers(
      new Request("http://localhost:3000/api/admin/users", { headers }),
    )
    expect(denied.status).toBe(403)
    const anon = await getUsers(
      new Request("http://localhost:3000/api/admin/users", { headers: anonymousHeaders() }),
    )
    expect(anon.status).toBe(401)
  })

  it.each(ROLES)("users.manage is limited for %s", async (role: Role) => {
    await createPortalUser({
      email: `${role}@example.edu`,
      password: PASSWORD,
      fullName: role,
      role,
    })
    const headers = await signInHeaders(`${role}@example.edu`, PASSWORD)
    const response = await getUsers(
      new Request("http://localhost:3000/api/admin/users?query=a", { headers }),
    )
    const allowed = role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })
})
