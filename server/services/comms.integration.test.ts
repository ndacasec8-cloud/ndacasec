import { beforeEach, describe, expect, it } from "vitest"
import { createPortalUser } from "@/server/services/accounts"
import {
  listAdminAnnouncements,
  listAnnouncements,
  openResourceFile,
  saveAnnouncement,
  saveResource,
} from "@/server/services/content"
import { completeUpload, requestUpload } from "@/server/services/documents"
import { closeEnquiry, listEnquiries, submitEnquiry } from "@/server/services/enquiries"
import {
  listDeliveryLog,
  listNotificationEvents,
  listNotifications,
  notifyRecipient,
  retryFailedDelivery,
  saveNotificationEventChannels,
} from "@/server/services/notifications"
import { resetEmailTemplate, saveEmailTemplate } from "@/server/services/notification-templates"
import { otpEmail } from "@/server/email/templates"
import { enqueueJob, failJob } from "@/server/jobs/queue"
import { getObjectStore } from "@/server/files"
import { getDb } from "@/server/db/client"
import { notificationJobs } from "@/server/db/schema"
import { eq } from "drizzle-orm"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("communication administration", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("publishes an announcement for everyone and does not notify again on edit", async () => {
    const admin = await createPortalUser({
      email: "comms-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const student = await createPortalUser({
      email: "comms-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const created = await saveAnnouncement({
      actor: admin,
      title: "Campus notice",
      body: "The centre is open.",
      audience: "all",
      status: "published",
    })
    expect((await listAnnouncements()).some((row) => row.id === created.id)).toBe(true)
    expect((await listNotifications(student.id)).filter((row) => row.title === "Campus notice")).toHaveLength(1)
    await saveAnnouncement({
      actor: admin,
      id: created.id,
      title: "Campus notice updated",
      body: "The centre is open.",
      audience: "all",
      status: "published",
    })
    expect((await listNotifications(student.id)).filter((row) => row.title.startsWith("Campus notice"))).toHaveLength(1)
    await saveAnnouncement({
      actor: admin,
      id: created.id,
      title: "Campus notice updated",
      body: "The centre is open.",
      audience: "all",
      status: "archived",
    })
    expect((await listAnnouncements()).some((row) => row.id === created.id)).toBe(false)
    expect((await listAdminAnnouncements(admin)).some((row) => row.status === "archived")).toBe(true)
  })

  it("keeps a career resource file when the listing is edited and serves the published file", async () => {
    const admin = await createPortalUser({
      email: "resource-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
    const grant = await requestUpload({
      ownerAccountId: admin.id,
      actorUserId: admin.userId,
      filename: "guide.pdf",
      contentType: "application/pdf",
      byteSize: pdf.byteLength,
      purpose: "career_resource",
    })
    await getObjectStore().put(`career_resource/${admin.id}/${grant.documentId}/guide.pdf`, pdf, "application/pdf")
    await completeUpload({
      documentId: grant.documentId,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
      canReadAny: false,
    })
    const created = await saveResource({
      actor: admin,
      title: "Interview guide",
      description: "How to prepare.",
      documentId: grant.documentId,
      status: "published",
    })
    const updated = await saveResource({
      actor: admin,
      id: created.id,
      title: "Interview guide",
      description: "Updated preparation notes.",
      status: "published",
    })
    expect(updated.documentId).toBe(grant.documentId)
    const file = await openResourceFile(created.id)
    expect(file.filename).toBe("guide.pdf")
    expect(file.bytes.byteLength).toBe(pdf.byteLength)
  })

  it("stores an enquiry and hides email bodies from the delivery log", async () => {
    const admin = await createPortalUser({
      email: "enquiry-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    await submitEnquiry({
      name: "Ada",
      email: "ada@example.edu",
      subject: "Placement question",
      message: "When does the season open?",
      ip: "test",
    })
    const inbox = await listEnquiries({ actor: admin })
    expect(inbox.rows).toHaveLength(1)
    await closeEnquiry({ actor: admin, id: inbox.rows[0].id })
    expect((await listEnquiries({ actor: admin, status: "closed" })).rows[0]?.status).toBe("closed")
    await enqueueJob({
      jobType: "send_email",
      idempotencyKey: "delivery-log-test",
      payload: {
        to: "ada@example.edu",
        title: "Your verification code",
        body: "Your verification code is 123456.",
        text: "Your verification code is 123456.",
        sensitive: true,
      },
    })
    const log = await listDeliveryLog({ actor: admin })
    expect(JSON.stringify(log.rows)).not.toContain("123456")
    expect(log.rows[0]?.title).toBe("Your verification code")
    expect(log.rows[0]?.recipient).toBe("ada@example.edu")
  })

  it("lets staff edit templates, toggle safe channels, and retry a failed delivery", async () => {
    const admin = await createPortalUser({
      email: "template-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const student = await createPortalUser({
      email: "template-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const saved = await saveEmailTemplate({
      actor: admin,
      id: "otp",
      subject: "Campus code",
      body: "Use code {{code}} to continue.",
    })
    expect(saved.isCustom).toBe(true)
    const rendered = await otpEmail("654321")
    expect(rendered.subject).toContain("Campus code")
    expect(rendered.text).toContain("654321")
    expect(rendered.text).not.toContain("{{code}}")
    await resetEmailTemplate({ actor: admin, id: "otp" })

    const content = (await listNotificationEvents()).find((row) => row.eventType === "content.published")
    expect(content?.emailEditable).toBe(true)
    await saveNotificationEventChannels({
      actor: admin,
      eventType: "content.published",
      portalEnabled: true,
      emailEnabled: true,
    })
    await notifyRecipient({
      recipientAccountId: student.id,
      recipientEmail: student.email,
      eventType: "content.published",
      entityId: "notice-1",
      title: "Resource published",
      body: "A new guide is available.",
      sendEmail: true,
    })
    const jobs = await getDb().select().from(notificationJobs).where(eq(notificationJobs.jobType, "send_email"))
    const noticeJob = jobs.find((job) => (job.payload as { title?: string }).title === "Resource published")
    expect(noticeJob).toBeTruthy()
    await failJob(noticeJob!.id, "smtp unavailable", 8)
    const failed = await listDeliveryLog({ actor: admin, status: "failed" })
    expect(failed.rows[0]?.retryable).toBe(true)
    await retryFailedDelivery({ actor: admin, id: noticeJob!.id })
    const [retried] = await getDb().select().from(notificationJobs).where(eq(notificationJobs.id, noticeJob!.id))
    expect(retried.status).toBe("pending")
    expect(retried.attemptCount).toBe(0)

    await expect(
      saveNotificationEventChannels({
        actor: admin,
        eventType: "verification.approved",
        portalEnabled: true,
        emailEnabled: false,
      }),
    ).rejects.toThrow("Email delivery for this event cannot be turned off")
  })
})
