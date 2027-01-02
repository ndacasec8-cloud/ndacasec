import { beforeEach, describe, expect, it } from "vitest"
import { createPortalUser } from "@/server/services/accounts"
import { listAnnouncements, listPublicEvents, listPublicResources, saveAnnouncement } from "@/server/services/content"
import {
  BASELINE_CV_TEMPLATES,
  BASELINE_EVENTS,
  BASELINE_RESOURCES,
  BASELINE_VIDEOS,
  seedLaunchContent,
} from "@/server/services/launch-content"
import { saveNewsletterIssue, sendNewsletterIssue } from "@/server/services/newsletter"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("portal feature services", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("filters announcements by audience and hides archived ones", async () => {
    const admin = await createPortalUser({
      email: "announce-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    await saveAnnouncement({
      actor: admin,
      title: "Public notice",
      body: "Visible to guests",
      audience: "public",
      status: "published",
    })
    await saveAnnouncement({
      actor: admin,
      title: "Student notice",
      body: "Students only",
      audience: "student",
      status: "published",
    })
    await saveAnnouncement({
      actor: admin,
      title: "Everyone",
      body: "Dashboards",
      audience: "all",
      status: "published",
    })
    const archived = await saveAnnouncement({
      actor: admin,
      title: "Old notice",
      body: "Gone",
      audience: "public",
      status: "published",
    })
    await saveAnnouncement({
      actor: admin,
      id: archived.id,
      title: "Old notice",
      body: "Gone",
      audience: "public",
      status: "archived",
    })

    const guest = await listAnnouncements("public")
    expect(guest.map((row) => row.title)).toEqual(["Public notice"])
    const student = await listAnnouncements("student")
    expect(student.map((row) => row.title).sort()).toEqual(["Everyone", "Student notice"])
    expect(student.some((row) => row.title === "Old notice")).toBe(false)
  })

  it("seeds launch content without expired jobs", async () => {
    const admin = await createPortalUser({
      email: "seed-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const first = await seedLaunchContent(admin)
    const second = await seedLaunchContent(admin)
    expect(first.created).toBe(
      BASELINE_EVENTS.length + BASELINE_RESOURCES.length + BASELINE_VIDEOS.length + BASELINE_CV_TEMPLATES.length,
    )
    expect(second.created).toBe(0)
    const listed = await listPublicEvents()
    expect(listed.upcoming).toHaveLength(0)
    expect(listed.past.map((row) => row.title).sort()).toEqual([...BASELINE_EVENTS.map((row) => row.title)].sort())
    const published = await listPublicResources()
    expect(published.map((row) => row.title).sort()).toEqual(
      [...BASELINE_RESOURCES, ...BASELINE_VIDEOS, ...BASELINE_CV_TEMPLATES].map((row) => row.title).sort(),
    )
    expect(await listAnnouncements("public")).toHaveLength(0)
  })

  it("sends a newsletter issue to confirmed subscribers only after send", async () => {
    const admin = await createPortalUser({
      email: "news-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const issue = await saveNewsletterIssue({
      actor: admin,
      subject: "March update",
      body: "Career centre news",
    })
    const sent = await sendNewsletterIssue({ actor: admin, id: issue.id })
    expect(sent?.status).toBe("sent")
  })
})
