import { beforeEach, describe, expect, it } from "vitest"
import { GET as getAdmin } from "@/app/api/admin/route"
import { GET as getEmployers } from "@/app/api/admin/employers/route"
import { GET as getMentoringReports } from "@/app/api/admin/mentoring/route"
import { GET as getAudit } from "@/app/api/admin/audit/route"
import { GET as getRoles, PATCH as patchRoles } from "@/app/api/admin/roles/route"
import { GET as getSettings, PATCH as patchSettings } from "@/app/api/admin/settings/route"
import { GET as getMe } from "@/app/api/account/me/route"
import { GET as downloadFile } from "@/app/api/files/[id]/download/route"
import { POST as completeFile } from "@/app/api/files/complete/route"
import { POST as signUpload } from "@/app/api/files/sign-upload/route"
import { GET as getNotifications } from "@/app/api/notifications/route"
import { ROLES, type Role } from "@/server/auth/roles"
import { createPortalUser } from "@/server/services/accounts"
import { getObjectStore } from "@/server/files"
import { anonymousHeaders, signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const emails: Record<Role, string> = {
  student: "student@example.edu",
  alumni: "alumni@example.edu",
  employer: "employer@example.edu",
  counsellor: "counsellor@example.edu",
  casec_admin: "casec@example.edu",
  system_admin: "system@example.edu",
}

const seedRoles = async () => {
  for (const role of ROLES) {
    await createPortalUser({
      email: emails[role],
      password: PASSWORD,
      fullName: role,
      role,
    })
  }
}

const jsonRequest = (url: string, headers: Headers, method = "GET", body?: unknown) =>
  new Request(url, {
    method,
    headers: (() => {
      const next = new Headers(headers)
      if (body) next.set("content-type", "application/json")
      return next
    })(),
    body: body ? JSON.stringify(body) : undefined,
  })

describe("API permission matrix", () => {
  beforeEach(async () => {
    await resetKernelTables()
    await seedRoles()
  })

  it("refuses unauthenticated admin and staff APIs", async () => {
    const headers = anonymousHeaders()
    expect((await getAdmin(jsonRequest("http://localhost:3000/api/admin", headers))).status).toBe(401)
    expect((await getSettings(jsonRequest("http://localhost:3000/api/admin/settings", headers))).status).toBe(401)
    expect((await getAudit(jsonRequest("http://localhost:3000/api/admin/audit", headers))).status).toBe(401)
    expect((await getRoles(jsonRequest("http://localhost:3000/api/admin/roles?role=student", headers))).status).toBe(401)
    expect((await getMe(jsonRequest("http://localhost:3000/api/account/me", headers))).status).toBe(401)
  })

  it.each(ROLES)("enforces admin.access for %s", async (role) => {
    const headers = await signInHeaders(emails[role], PASSWORD)
    const response = await getAdmin(jsonRequest("http://localhost:3000/api/admin", headers))
    const allowed = role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })

  it.each(ROLES)("enforces settings.read for %s", async (role) => {
    const headers = await signInHeaders(emails[role], PASSWORD)
    const response = await getSettings(jsonRequest("http://localhost:3000/api/admin/settings", headers))
    expect(response.status).toBe(role === "system_admin" ? 200 : 403)
  })

  it.each(ROLES)("enforces settings.write for %s", async (role) => {
    const headers = await signInHeaders(emails[role], PASSWORD)
    const response = await patchSettings(
      jsonRequest("http://localhost:3000/api/admin/settings", headers, "PATCH", {
        key: "studentVerificationRequired",
        value: true,
      }),
    )
    expect(response.status).toBe(role === "system_admin" ? 200 : 403)
  })

  it.each(ROLES)("enforces audit.read for %s", async (role) => {
    const headers = await signInHeaders(emails[role], PASSWORD)
    const response = await getAudit(jsonRequest("http://localhost:3000/api/admin/audit", headers))
    const allowed = role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })

  it.each(ROLES)("enforces roles.manage for %s", async (role) => {
    const headers = await signInHeaders(emails[role], PASSWORD)
    const response = await getRoles(
      jsonRequest("http://localhost:3000/api/admin/roles?role=student", headers),
    )
    expect(response.status).toBe(role === "system_admin" ? 200 : 403)
  })

  it.each(ROLES)("enforces employers.manage for %s", async (role) => {
    const headers = await signInHeaders(emails[role], PASSWORD)
    const response = await getEmployers(jsonRequest("http://localhost:3000/api/admin/employers", headers))
    const allowed = role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })

  it.each(ROLES)("enforces mentoring report access for %s", async (role) => {
    const headers = await signInHeaders(emails[role], PASSWORD)
    const response = await getMentoringReports(jsonRequest("http://localhost:3000/api/admin/mentoring", headers))
    const allowed = role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })

  it.each(ROLES)("allows notification history for signed-in %s", async (role) => {
    const headers = await signInHeaders(emails[role], PASSWORD)
    const response = await getNotifications(
      jsonRequest("http://localhost:3000/api/notifications", headers),
    )
    expect(response.status).toBe(200)
  })

  it("lets a system administrator change a role and refuses a student", async () => {
    const student = await createPortalUser({
      email: "target@example.edu",
      password: PASSWORD,
      fullName: "Target",
      role: "student",
    })
    const studentHeaders = await signInHeaders(emails.student, PASSWORD)
    const denied = await patchRoles(
      jsonRequest("http://localhost:3000/api/admin/roles", studentHeaders, "PATCH", {
        accountId: student.id,
        role: "alumni",
      }),
    )
    expect(denied.status).toBe(403)

    const adminHeaders = await signInHeaders(emails.system_admin, PASSWORD)
    const allowed = await patchRoles(
      jsonRequest("http://localhost:3000/api/admin/roles", adminHeaders, "PATCH", {
        accountId: student.id,
        role: "counsellor",
        reason: "Joined the centre",
      }),
    )
    expect(allowed.status).toBe(200)
  })

  it("refuses a guessed document identifier to another student", async () => {
    const ownerHeaders = await signInHeaders(emails.student, PASSWORD)
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
    const grantResponse = await signUpload(
      jsonRequest("http://localhost:3000/api/files/sign-upload", ownerHeaders, "POST", {
        filename: "cv.pdf",
        contentType: "application/pdf",
        byteSize: pdf.byteLength,
        purpose: "account_document",
      }),
    )
    expect(grantResponse.status).toBe(200)
    const grant = (await grantResponse.json()) as { documentId: string }
    const owner = await getMe(jsonRequest("http://localhost:3000/api/account/me", ownerHeaders))
    const ownerBody = (await owner.json()) as { id: string }
    await getObjectStore().put(
      `account_document/${ownerBody.id}/${grant.documentId}/cv.pdf`,
      pdf,
      "application/pdf",
    )
    const completed = await completeFile(
      jsonRequest("http://localhost:3000/api/files/complete", ownerHeaders, "POST", {
        documentId: grant.documentId,
      }),
    )
    expect(completed.status).toBe(200)

    const otherHeaders = await signInHeaders(emails.alumni, PASSWORD)
    const denied = await downloadFile(
      jsonRequest(`http://localhost:3000/api/files/${grant.documentId}/download`, otherHeaders),
      { params: Promise.resolve({ id: grant.documentId }) },
    )
    expect(denied.status).toBe(404)

    const anonymous = await downloadFile(
      jsonRequest(
        `http://localhost:3000/api/files/${grant.documentId}/download`,
        anonymousHeaders(),
      ),
      { params: Promise.resolve({ id: grant.documentId }) },
    )
    expect(anonymous.status).toBe(401)
  })
})
