import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { GET as getCaseNotes } from "@/app/api/case-notes/route"
import { createPortalUser } from "@/server/services/accounts"
import {
  createCaseNote,
  createFollowUp,
  listAtRisk,
  listCaseNotes,
  raiseAutomaticAtRisk,
  setAtRiskFlag,
} from "@/server/services/case-notes"
import {
  bookSlot,
  cancelBooking,
  deliverCounsellingReminder,
  listActiveBookingsForSlot,
  publishSlot,
  rescheduleBooking,
  reviewBooking,
} from "@/server/services/counselling"
import {
  claimClinicCase,
  getClinicCase,
  resubmitClinicCase,
  reviewClinicCase,
  submitClinicCase,
} from "@/server/services/clinic"
import {
  attachDefaultCvToProfile,
  createCv,
  exportCvPdf,
  setDefaultCv,
} from "@/server/services/cvs"
import { updateSetting } from "@/server/services/settings"
import { getDb } from "@/server/db/client"
import { accounts, bookings, notifications } from "@/server/db/schema"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const futureSlot = (hoursAhead: number) => {
  const startsAt = new Date(Date.now() + hoursAhead * 60 * 60 * 1000)
  const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000)
  return { startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() }
}

describe("P7 counselling, case notes, CV tools", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("FR-CNS-01 FR-CNS-02 FR-CNS-03 FR-CNS-04 FR-CNS-08 BR-21: a slot cannot be double-booked", async () => {
    const counsellor = await createPortalUser({
      email: "slot-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const first = await createPortalUser({
      email: "slot-one@example.edu",
      password: PASSWORD,
      fullName: "One",
      role: "student",
    })
    const second = await createPortalUser({
      email: "slot-two@example.edu",
      password: PASSWORD,
      fullName: "Two",
      role: "student",
    })
    const slot = await publishSlot({ actor: counsellor, ...futureSlot(48) })
    const results = await Promise.allSettled([
      bookSlot({ account: first, slotId: slot.id, purpose: "CV advice" }),
      bookSlot({ account: second, slotId: slot.id, purpose: "Interview prep" }),
    ])
    const fulfilled = results.filter((result) => result.status === "fulfilled")
    const rejected = results.filter((result) => result.status === "rejected")
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(await listActiveBookingsForSlot(slot.id)).toHaveLength(1)
  })

  it("FR-CNS-05 FR-CNS-06 FR-CNS-07: staff approve a pending booking and a reminder can fire", async () => {
    const counsellor = await createPortalUser({
      email: "approve-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "approve-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const slot = await publishSlot({ actor: counsellor, ...futureSlot(72) })
    const booking = await bookSlot({
      account: student,
      slotId: slot.id,
      purpose: "Career plan",
      details: "Need help choosing electives",
    })
    expect(booking.status).toBe("pending")
    await reviewBooking({
      actor: counsellor,
      bookingId: booking.id,
      decision: "approved",
      meetingLink: "https://meet.example.edu/cns",
      staffNote: "Bring questions",
    })
    const reminder = await deliverCounsellingReminder({
      bookingId: booking.id,
      accountId: student.id,
    })
    expect(reminder.sent).toBe(true)
    const db = getDb()
    const notices = await db.select().from(notifications)
    expect(
      notices.filter(
        (row) => row.recipientAccountId === student.id && row.eventType === "counselling.approved",
      ),
    ).toHaveLength(1)
  })

  it("FR-CNS-07: counselling reminders for missing or cancelled bookings complete as a no-op", async () => {
    const counsellor = await createPortalUser({
      email: "reminder-miss-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "reminder-miss-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const slot = await publishSlot({ actor: counsellor, ...futureSlot(72) })
    const booking = await bookSlot({
      account: student,
      slotId: slot.id,
      purpose: "Reminder",
    })
    await reviewBooking({
      actor: counsellor,
      bookingId: booking.id,
      decision: "approved",
      meetingLink: "https://meet.example.edu/reminder",
    })
    await cancelBooking(counsellor, booking.id)
    const cancelled = await deliverCounsellingReminder({
      bookingId: booking.id,
      accountId: student.id,
    })
    expect(cancelled).toEqual({ sent: false, reason: "booking_cancelled" })
    const missing = await deliverCounsellingReminder({
      bookingId: "00000000-0000-4000-8000-000000000099",
      accountId: student.id,
    })
    expect(missing).toEqual({ sent: false, reason: "booking_missing" })
  })

  it("FR-CNS-09: cancel inside the notice period is refused and cancel outside frees the slot", async () => {
    const counsellor = await createPortalUser({
      email: "cancel-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "cancel-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const soon = await publishSlot({ actor: counsellor, ...futureSlot(2) })
    const soonBooking = await bookSlot({
      account: student,
      slotId: soon.id,
      purpose: "Soon",
    })
    await expect(cancelBooking(student, soonBooking.id)).rejects.toThrow("notice period")
    const laterStudent = await createPortalUser({
      email: "cancel-later@example.edu",
      password: PASSWORD,
      fullName: "Later",
      role: "student",
    })
    const later = await publishSlot({ actor: counsellor, ...futureSlot(72) })
    const laterBooking = await bookSlot({
      account: laterStudent,
      slotId: later.id,
      purpose: "Later",
    })
    await cancelBooking(laterStudent, laterBooking.id)
    const replacement = await bookSlot({
      account: student,
      slotId: later.id,
      purpose: "Replacement",
    })
    expect(replacement.status).toBe("pending")
  })

  it("FR-CNS-02 FR-CNS-10 D-04 D-06: alumni and guest booking stay off by default", async () => {
    const counsellor = await createPortalUser({
      email: "gate-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const alumni = await createPortalUser({
      email: "gate-alumni@example.edu",
      password: PASSWORD,
      fullName: "Alumni",
      role: "alumni",
    })
    const slot = await publishSlot({ actor: counsellor, ...futureSlot(48) })
    await expect(
      bookSlot({ account: alumni, slotId: slot.id, purpose: "Alumni help" }),
    ).rejects.toThrow("turned off")
    await expect(
      bookSlot({
        slotId: slot.id,
        purpose: "Guest help",
        guestEmail: "guest@example.edu",
        guestName: "Guest",
      }),
    ).rejects.toThrow("turned off")
  })

  it("FR-CNS-04: reschedule moves the booking to a free slot", async () => {
    const counsellor = await createPortalUser({
      email: "move-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "move-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const first = await publishSlot({ actor: counsellor, ...futureSlot(72) })
    const second = await publishSlot({ actor: counsellor, ...futureSlot(96) })
    const booking = await bookSlot({ account: student, slotId: first.id, purpose: "Move" })
    await rescheduleBooking({
      actor: counsellor,
      bookingId: booking.id,
      newSlotId: second.id,
    })
    const db = getDb()
    const [row] = await db.select().from(bookings).where(eq(bookings.id, booking.id))
    expect(row?.status).toBe("rescheduled")
    expect(row?.slotId).toBe(second.id)
  })

  it("FR-CASE-01 FR-CASE-02 FR-CASE-07 FR-RBAC-07 BR-19: students cannot read case notes", async () => {
    const counsellor = await createPortalUser({
      email: "note-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "note-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    await createCaseNote({
      actor: counsellor,
      subjectAccountId: student.id,
      body: "Private guidance note",
    })
    await expect(listCaseNotes(student, student.id)).rejects.toThrow("not available")
    const staff = await listCaseNotes(counsellor, student.id)
    expect(staff).toHaveLength(1)
    const headers = await signInHeaders("note-student@example.edu", PASSWORD)
    const response = await getCaseNotes(
      new Request(
        `http://localhost:3000/api/case-notes?subjectAccountId=${student.id}`,
        { headers },
      ),
    )
    expect(response.status).toBe(403)
  })

  it("FR-CASE-03 FR-CASE-04 FR-CASE-05 FR-CASE-06: follow-ups and at-risk lists stay staff-only", async () => {
    const counsellor = await createPortalUser({
      email: "risk-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "risk-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    await createFollowUp({
      actor: counsellor,
      subjectAccountId: student.id,
      title: "Check profile",
      dueAt: new Date(Date.now() + 86400000).toISOString(),
    })
    await setAtRiskFlag({
      actor: counsellor,
      subjectAccountId: student.id,
      reasonCategory: "staff_judgement",
      note: "Needs outreach",
    })
    const db = getDb()
    await db
      .update(accounts)
      .set({ createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000) })
      .where(eq(accounts.id, student.id))
    await raiseAutomaticAtRisk()
    const flags = await listAtRisk(counsellor)
    expect(flags.length).toBeGreaterThan(0)
    await expect(listAtRisk(student)).rejects.toThrow("not available")
  })

  it("FR-CV-01 to FR-CV-07: builder stores templates, default CV, and a private PDF", async () => {
    const student = await createPortalUser({
      email: "cv-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const cv = await createCv({
      account: student,
      title: "Main CV",
      template: "classic",
      sections: {
        personal: "Student",
        education: "BSc Computing",
        experience: "Intern",
        skills: "Analysis",
        projects: "Portal",
      },
    })
    await setDefaultCv(student, cv.id)
    const exported = await exportCvPdf(student, cv.id)
    expect(exported.documentId).toBeTruthy()
    const other = await createPortalUser({
      email: "cv-other@example.edu",
      password: PASSWORD,
      fullName: "Other",
      role: "student",
    })
    await expect(exportCvPdf(other, cv.id)).rejects.toThrow("CV not found")
    await attachDefaultCvToProfile(student)
  })

  it("FR-CLC-01 to FR-CLC-06: clinic history is kept across resubmission", async () => {
    const counsellor = await createPortalUser({
      email: "clinic-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "clinic-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const cv = await createCv({
      account: student,
      title: "Clinic CV",
      template: "modern",
      sections: { personal: "Student" },
    })
    const submitted = await submitClinicCase({
      account: student,
      cvId: cv.id,
      note: "Please review",
    })
    await claimClinicCase(counsellor, submitted.id)
    await reviewClinicCase({
      actor: counsellor,
      caseId: submitted.id,
      decision: "needs_revision",
      comment: "Add dates to experience",
    })
    await resubmitClinicCase({
      account: student,
      caseId: submitted.id,
      cvId: cv.id,
      note: "Dates added",
    })
    const history = await getClinicCase(student, submitted.id)
    expect(history.events.map((event) => event.action)).toEqual([
      "submitted",
      "claimed",
      "needs_revision",
      "resubmitted",
    ])
    const stranger = await createPortalUser({
      email: "clinic-other@example.edu",
      password: PASSWORD,
      fullName: "Other",
      role: "student",
    })
    await expect(getClinicCase(stranger, submitted.id)).rejects.toThrow("Clinic case not found")
  })

  it("module off hides counselling and clinic", async () => {
    const admin = await createPortalUser({
      email: "mod-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "system_admin",
    })
    await updateSetting({
      key: "counsellingModule",
      value: false,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
    })
    const counsellor = await createPortalUser({
      email: "mod-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    await expect(publishSlot({ actor: counsellor, ...futureSlot(48) })).rejects.toThrow(
      "Module is turned off",
    )
  })

  it("Document 02 scenario 4: book, approve, remind, and write a private case note", async () => {
    const counsellor = await createPortalUser({
      email: "s4-counsellor@example.edu",
      password: PASSWORD,
      fullName: "Counsellor",
      role: "counsellor",
    })
    const student = await createPortalUser({
      email: "s4-student@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const slot = await publishSlot({ actor: counsellor, ...futureSlot(72) })
    const booking = await bookSlot({
      account: student,
      slotId: slot.id,
      purpose: "Scenario booking",
    })
    await reviewBooking({
      actor: counsellor,
      bookingId: booking.id,
      decision: "approved",
      meetingLink: "https://meet.example.edu/scenario",
    })
    const reminder = await deliverCounsellingReminder({
      bookingId: booking.id,
      accountId: student.id,
    })
    expect(reminder.sent).toBe(true)
    await createCaseNote({
      actor: counsellor,
      subjectAccountId: student.id,
      body: "Scenario case note",
    })
    await expect(listCaseNotes(student, student.id)).rejects.toThrow("not available")
  })
})
