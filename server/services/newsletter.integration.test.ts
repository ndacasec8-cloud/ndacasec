import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { POST as subscribe } from "@/app/api/newsletter/route"
import { GET as listSubscribers } from "@/app/api/admin/newsletter/route"
import { createPortalUser } from "@/server/services/accounts"
import { confirmNewsletter, subscribeNewsletter } from "@/server/services/newsletter"
import { getDb } from "@/server/db/client"
import { newsletterSubscribers, notificationJobs } from "@/server/db/schema"
import { getMemoryTransport } from "@/server/email/memory"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("newsletter", () => {
  beforeEach(async () => {
    await resetKernelTables()
    getMemoryTransport().sent.length = 0
  })

  it("stores a pending subscriber and queues one confirmation without sending in the request", async () => {
    const response = await subscribe(
      new Request("http://localhost:3000/api/newsletter", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ email: "Reader@example.edu", consent: true }),
      }),
    )
    expect(response.status).toBe(200)
    const [row] = await getDb().select().from(newsletterSubscribers)
    expect(row?.email).toBe("reader@example.edu")
    expect(row?.status).toBe("pending")
    const jobs = await getDb().select().from(notificationJobs).where(eq(notificationJobs.jobType, "send_email"))
    expect(jobs).toHaveLength(1)
    expect(getMemoryTransport().sent).toHaveLength(0)
  })

  it("refuses a subscription without consent", async () => {
    await expect(subscribeNewsletter({ email: "reader@example.edu", consent: false })).rejects.toThrow("Consent is required")
  })

  it("confirms a pending subscription from the emailed token", async () => {
    await subscribeNewsletter({ email: "confirm@example.edu", consent: true, ip: "test" })
    const [job] = await getDb().select().from(notificationJobs)
    const href = String((job?.payload as { href?: string }).href ?? "")
    const token = new URL(href).searchParams.get("token") ?? ""
    await confirmNewsletter(token)
    const [row] = await getDb().select().from(newsletterSubscribers)
    expect(row?.status).toBe("confirmed")
    expect(getMemoryTransport().sent).toHaveLength(0)
  })

  it("lets a centre administrator export subscribers and refuses a student", async () => {
    await subscribeNewsletter({ email: "export@example.edu", consent: true, ip: "export" })
    const admin = await createPortalUser({
      email: "news-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const student = await createPortalUser({
      email: "news-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const adminHeaders = await signInHeaders(admin.email, PASSWORD)
    const studentHeaders = await signInHeaders(student.email, PASSWORD)
    const allowed = await listSubscribers(
      new Request("http://localhost:3000/api/admin/newsletter?format=csv", { headers: adminHeaders }),
    )
    expect(allowed.status).toBe(200)
    expect(await allowed.text()).toContain("export@example.edu")
    const denied = await listSubscribers(
      new Request("http://localhost:3000/api/admin/newsletter", { headers: studentHeaders }),
    )
    expect(denied.status).toBe(403)
  })
})
