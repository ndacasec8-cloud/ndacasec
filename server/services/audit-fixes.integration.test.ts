import { beforeEach, describe, expect, it } from "vitest"
import { createPortalUser } from "@/server/services/accounts"
import { listCaseNotes, listCaseSubjects, createCaseNote } from "@/server/services/case-notes"
import {
  bookSlot,
  listStaffBookings,
  publishSlot,
  reviewBooking,
} from "@/server/services/counselling"
import {
  listDirectoryForStaff,
  moderateDirectory,
  reportMentoringAbuse,
  updateDirectoryPreference,
} from "@/server/services/alumni-campus"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const futureSlot = (hours: number) => {
  const startsAt = new Date(Date.now() + hours * 60 * 60 * 1000)
  const endsAt = new Date(startsAt.getTime() + 30 * 60 * 1000)
  return { startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() }
}

describe("remaining counselling, directory, and mentoring controls", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("requires a meeting link, lists the booking for staff, and completes it", async () => {
    const counsellor = await createPortalUser({
      email: "audit-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "audit-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const slot = await publishSlot({ actor: counsellor, ...futureSlot(48) })
    const booking = await bookSlot({
      account: student,
      slotId: slot.id,
      purpose: "Career plan",
    })
    await expect(
      reviewBooking({ actor: counsellor, bookingId: booking.id, decision: "approved" }),
    ).rejects.toThrow("A meeting link is required")
    await reviewBooking({
      actor: counsellor,
      bookingId: booking.id,
      decision: "approved",
      meetingLink: "https://meet.example.edu/real-room",
      staffNote: "Bring the draft CV",
    })
    const listed = await listStaffBookings(counsellor)
    expect(listed[0]?.meetingLink).toBe("https://meet.example.edu/real-room")
    expect(listed[0]?.staffNote).toBe("Bring the draft CV")
    await reviewBooking({ actor: counsellor, bookingId: booking.id, decision: "completed" })
  })

  it("lets staff pick a person, read notes, unhide a directory entry, and receive a mentoring report", async () => {
    const admin = await createPortalUser({
      email: "audit-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const counsellor = await createPortalUser({
      email: "audit-notes@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "audit-seeker@example.edu",
      password: PASSWORD,
      fullName: "Student Seeker",
      role: "student",
    })
    const alumni = await createPortalUser({
      email: "audit-alumni@example.edu",
      password: PASSWORD,
      fullName: "Graduate",
      role: "alumni",
    })
    await createCaseNote({
      actor: counsellor,
      subjectAccountId: student.id,
      body: "Discussed interview practice",
    })
    expect((await listCaseSubjects(counsellor)).some((row) => row.id === student.id)).toBe(true)
    expect((await listCaseNotes(counsellor, student.id))[0]?.body).toBe("Discussed interview practice")

    const dbAlumni = alumni
    await updateDirectoryPreference({
      account: dbAlumni,
      optedIn: true,
      visibleFields: ["fullName", "department", "graduationYear"],
    })
    await moderateDirectory({ actor: admin, accountId: alumni.id, hidden: true })
    const hidden = await listDirectoryForStaff(admin)
    expect(hidden.find((row) => row.accountId === alumni.id)?.hiddenByStaff).toBe(true)
    await moderateDirectory({ actor: admin, accountId: alumni.id, hidden: false })
    expect((await listDirectoryForStaff(admin)).find((row) => row.accountId === alumni.id)?.hiddenByStaff).toBe(false)

    const report = await reportMentoringAbuse({
      actor: student,
      reason: "The mentoring conversation felt unsafe.",
      directoryAccountId: alumni.id,
    })
    expect(report.status).toBe("open")
  })
})
