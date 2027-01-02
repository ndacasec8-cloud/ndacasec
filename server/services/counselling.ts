import { and, asc, eq, gt, ilike, inArray, or, sql } from "drizzle-orm"
import { getDb, getSql } from "@/server/db/client"
import { accounts, availabilitySlots, bookings, notificationJobs, rateLimits } from "@/server/db/schema"
import { enqueueJob } from "@/server/jobs/queue"
import { academicOf, loadAcademicRecords } from "@/server/services/academic"
import { writeAudit } from "@/server/services/audit"
import { requireModule } from "@/server/services/configuration"
import { notifyRecipient } from "@/server/services/notifications"
import { getSetting } from "@/server/services/settings"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const ACTIVE_BOOKING = ["pending", "approved", "rescheduled"] as const

const assertStaff = (account: PortalAccount) => {
  if (account.role !== "counsellor" && !isCentreAdmin(account.role)) {
    throw new Error("Only counselling staff can manage slots")
  }
}

const assertCanBook = async (account: PortalAccount) => {
  await requireModule("counselling")
  if (account.status !== "active") {
    throw new Error("Account verification is required")
  }
  if (account.role === "student") return
  if (account.role === "alumni") {
    if (!(await getSetting("alumniCounsellingEnabled"))) {
      throw new Error("Alumni counselling is turned off")
    }
    return
  }
  throw new Error("Only eligible students can book counselling")
}

export const publishSlot = async (input: {
  actor: PortalAccount
  startsAt: string
  endsAt: string
  mode?: "in_person" | "online"
  locationOrLink?: string
}) => {
  await requireModule("counselling")
  assertStaff(input.actor)
  const startsAt = new Date(input.startsAt)
  const endsAt = new Date(input.endsAt)
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt) {
    throw new Error("Slot times are invalid")
  }
  if (startsAt.getTime() <= Date.now()) {
    throw new Error("Slot must start in the future")
  }
  const db = getDb()
  const [created] = await db
    .insert(availabilitySlots)
    .values({
      providerAccountId: input.actor.id,
      startsAt,
      endsAt,
      status: "open",
      mode: input.mode === "online" ? "online" : "in_person",
      locationOrLink: input.locationOrLink?.trim() || null,
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "counselling.slot_published",
    entityType: "availability_slot",
    entityId: created.id,
  })
  return created
}

export const listOpenSlots = async () => {
  await requireModule("counselling")
  const db = getDb()
  return db
    .select({
      id: availabilitySlots.id,
      startsAt: availabilitySlots.startsAt,
      endsAt: availabilitySlots.endsAt,
      status: availabilitySlots.status,
      mode: availabilitySlots.mode,
      locationOrLink: availabilitySlots.locationOrLink,
      counsellorName: accounts.fullName,
    })
    .from(availabilitySlots)
    .innerJoin(accounts, eq(accounts.id, availabilitySlots.providerAccountId))
    .where(and(eq(availabilitySlots.status, "open"), gt(availabilitySlots.startsAt, new Date())))
    .orderBy(asc(availabilitySlots.startsAt))
}

export const listStaffSlots = async (actor: PortalAccount) => {
  await requireModule("counselling")
  assertStaff(actor)
  const db = getDb()
  const query = db.select().from(availabilitySlots).orderBy(asc(availabilitySlots.startsAt))
  if (isCentreAdmin(actor.role)) return query
  return query.where(eq(availabilitySlots.providerAccountId, actor.id))
}

const scheduleReminder = async (bookingId: string, startsAt: Date, account: PortalAccount) => {
  const remindAt = new Date(startsAt.getTime() - 24 * 60 * 60 * 1000)
  const fireAt = remindAt.getTime() > Date.now() ? remindAt : new Date()
  await enqueueJob({
    jobType: "counselling_reminder",
    idempotencyKey: `counselling.reminder:${bookingId}:${account.id}`,
    payload: { bookingId, accountId: account.id },
  })
  const db = getDb()
  await db
    .update(notificationJobs)
    .set({ nextRunAt: fireAt, updatedAt: new Date() })
    .where(eq(notificationJobs.idempotencyKey, `counselling.reminder:${bookingId}:${account.id}`))
}

export const bookSlot = async (input: {
  account?: PortalAccount
  slotId: string
  purpose: string
  details?: string
  guestEmail?: string
  guestName?: string
}) => {
  await requireModule("counselling")
  if (!input.purpose.trim()) {
    throw new Error("Booking purpose is required")
  }
  if (input.account) {
    await assertCanBook(input.account)
  } else {
    if (!(await getSetting("guestCounsellingEnabled"))) {
      throw new Error("Guest booking is turned off")
    }
    if (!input.guestEmail?.trim() || !input.guestName?.trim()) {
      throw new Error("Guest name and email are required")
    }
    const db = getDb()
    const email = input.guestEmail.trim().toLowerCase()
    const key = `guest-booking:${email}`
    const now = Date.now()
    const [row] = await db.select().from(rateLimits).where(eq(rateLimits.key, key))
    if (row && now - row.lastRequest < 60 * 60 * 1000 && row.count >= 5) {
      throw new Error("Too many guest booking requests are not allowed right now.")
    }
    if (!row || now - row.lastRequest >= 60 * 60 * 1000) {
      await db
        .insert(rateLimits)
        .values({ key, count: 1, lastRequest: now })
        .onConflictDoUpdate({ target: rateLimits.key, set: { count: 1, lastRequest: now } })
    } else {
      await db.update(rateLimits).set({ count: row.count + 1, lastRequest: now }).where(eq(rateLimits.key, key))
    }
  }

  const sqlClient = getSql()
  const autoConfirm = Boolean(await getSetting("bookingAutoConfirm"))
  const status = autoConfirm ? "approved" : "pending"

  const created = await sqlClient.begin(async (tx) => {
    const locked = await tx`
      SELECT id, status, starts_at, provider_account_id
      FROM availability_slots
      WHERE id = ${input.slotId}
      FOR UPDATE
    `
    const slot = locked[0] as
      | { id: string; status: string; starts_at: Date; provider_account_id: string }
      | undefined
    if (!slot || slot.status !== "open") {
      throw new Error("This slot is already booked")
    }
    try {
      const inserted = await tx`
        INSERT INTO bookings (
          slot_id, requester_account_id, guest_email, guest_name, purpose, details, status
        ) VALUES (
          ${input.slotId},
          ${input.account?.id ?? null},
          ${input.guestEmail?.trim().toLowerCase() ?? null},
          ${input.guestName?.trim() ?? null},
          ${input.purpose.trim()},
          ${input.details?.trim() ?? null},
          ${status}
        )
        RETURNING *
      `
      await tx`
        UPDATE availability_slots
        SET status = 'booked', updated_at = now()
        WHERE id = ${input.slotId}
      `
      return inserted[0] as {
        id: string
        slot_id: string
        status: string
        purpose: string
      }
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : ""
      if (code === "23505") {
        throw new Error("This slot is already booked")
      }
      throw error
    }
  })

  if (input.account) {
    await writeAudit({
      actorAccountId: input.account.id,
      actorUserId: input.account.userId,
      action: "counselling.booked",
      entityType: "booking",
      entityId: created.id,
      newValue: { status },
    })
    await notifyRecipient({
      recipientAccountId: input.account.id,
      recipientEmail: input.account.email,
      eventType: "counselling.booked",
      entityId: created.id,
      title: "Counselling booking received",
      body: "Your counselling booking was received.",
      href: "/counselling",
      sendEmail: true,
    })
    if (status === "approved") {
      const db = getDb()
      const [slot] = await db
        .select()
        .from(availabilitySlots)
        .where(eq(availabilitySlots.id, input.slotId))
      if (slot) await scheduleReminder(created.id, slot.startsAt, input.account)
    }
  }
  return created
}

export const listBookingsForAccount = async (actor: PortalAccount, accountId: string) => {
  await requireModule("counselling")
  if (!isCentreAdmin(actor.role)) throw new Error("Booking not found")
  const db = getDb()
  return db
    .select({
      id: bookings.id,
      status: bookings.status,
      purpose: bookings.purpose,
      startsAt: availabilitySlots.startsAt,
    })
    .from(bookings)
    .innerJoin(availabilitySlots, eq(availabilitySlots.id, bookings.slotId))
    .where(eq(bookings.requesterAccountId, accountId))
    .orderBy(asc(availabilitySlots.startsAt))
}

export const listOwnBookings = async (account: PortalAccount) => {
  await requireModule("counselling")
  const db = getDb()
  return db
    .select({
      id: bookings.id,
      status: bookings.status,
      purpose: bookings.purpose,
      details: bookings.details,
      meetingLink: bookings.meetingLink,
      startsAt: availabilitySlots.startsAt,
      endsAt: availabilitySlots.endsAt,
      slotId: bookings.slotId,
    })
    .from(bookings)
    .innerJoin(availabilitySlots, eq(availabilitySlots.id, bookings.slotId))
    .where(eq(bookings.requesterAccountId, account.id))
    .orderBy(asc(availabilitySlots.startsAt))
}

export const listStaffBookings = async (
  actor: PortalAccount,
  input: { query?: string; status?: string; faculty?: string; department?: string; level?: string; graduationYear?: number } = {},
) => {
  await requireModule("counselling")
  assertStaff(actor)
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  const rows = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      purpose: bookings.purpose,
      details: bookings.details,
      meetingLink: bookings.meetingLink,
      staffNote: bookings.staffNote,
      guestEmail: bookings.guestEmail,
      startsAt: availabilitySlots.startsAt,
      slotId: bookings.slotId,
      requesterAccountId: bookings.requesterAccountId,
      requesterName: accounts.fullName,
    })
    .from(bookings)
    .innerJoin(availabilitySlots, eq(availabilitySlots.id, bookings.slotId))
    .leftJoin(accounts, eq(accounts.id, bookings.requesterAccountId))
    .where(
      and(
        isCentreAdmin(actor.role) ? undefined : eq(availabilitySlots.providerAccountId, actor.id),
        input.status ? eq(bookings.status, input.status) : undefined,
        term
          ? or(
              ilike(bookings.purpose, term),
              ilike(bookings.details, term),
              ilike(bookings.guestEmail, term),
              ilike(accounts.fullName, term),
              ilike(accounts.email, term),
            )
          : undefined,
      ),
    )
    .orderBy(asc(availabilitySlots.startsAt))
  const academics = await loadAcademicRecords(rows.map((row) => row.requesterAccountId).filter((id): id is string => Boolean(id)))
  return rows
    .map((row) => ({ ...row, ...academicOf(academics, row.requesterAccountId) }))
    .filter((row) => {
      if (input.faculty && row.faculty !== input.faculty) return false
      if (input.department && row.department !== input.department) return false
      if (input.level && row.level !== input.level) return false
      if (input.graduationYear && row.graduationYear !== input.graduationYear) return false
      return true
    })
}

const loadBooking = async (bookingId: string) => {
  const db = getDb()
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId))
  if (!booking) throw new Error("Booking not found")
  const [slot] = await db
    .select()
    .from(availabilitySlots)
    .where(eq(availabilitySlots.id, booking.slotId))
  if (!slot) throw new Error("Booking not found")
  return { booking, slot }
}

const notifyRequester = async (
  booking: typeof bookings.$inferSelect,
  eventType: string,
  title: string,
  body: string,
) => {
  if (!booking.requesterAccountId) return
  const db = getDb()
  const [account] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, booking.requesterAccountId))
  if (!account) return
  await notifyRecipient({
    recipientAccountId: account.id,
    recipientEmail: account.email,
    eventType,
    entityId: booking.id,
    title,
    body,
    href: "/counselling",
    sendEmail: true,
  })
}

export const reviewBooking = async (input: {
  actor: PortalAccount
  bookingId: string
  decision: "approved" | "rejected" | "completed"
  meetingLink?: string
  staffNote?: string
}) => {
  await requireModule("counselling")
  assertStaff(input.actor)
  const { booking, slot } = await loadBooking(input.bookingId)
  if (slot.providerAccountId !== input.actor.id && !isCentreAdmin(input.actor.role)) {
    throw new Error("Booking not found")
  }
  if (input.decision === "approved" && booking.status !== "pending" && booking.status !== "rescheduled") {
    throw new Error("This booking cannot be approved")
  }
  if (input.decision === "approved") {
    const link = input.meetingLink?.trim() ?? ""
    if (!/^https?:\/\//.test(link)) throw new Error("A meeting link is required")
  }
  if (input.decision === "rejected" && booking.status !== "pending") {
    throw new Error("This booking cannot be rejected")
  }
  if (
    input.decision === "completed" &&
    booking.status !== "approved" &&
    booking.status !== "rescheduled"
  ) {
    throw new Error("Only approved bookings can be completed")
  }
  const db = getDb()
  await db
    .update(bookings)
    .set({
      status: input.decision,
      meetingLink: input.decision === "approved" ? input.meetingLink?.trim() : (input.meetingLink ?? booking.meetingLink),
      staffNote: input.staffNote ?? booking.staffNote,
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, booking.id))
  if (input.decision === "rejected") {
    await db
      .update(availabilitySlots)
      .set({ status: "open", updatedAt: new Date() })
      .where(eq(availabilitySlots.id, slot.id))
  }
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: `counselling.${input.decision}`,
    entityType: "booking",
    entityId: booking.id,
    previousValue: { status: booking.status },
    newValue: { status: input.decision },
  })
  await notifyRequester(
    booking,
    `counselling.${input.decision}`,
    input.decision === "approved"
      ? "Counselling booking approved"
      : input.decision === "rejected"
        ? "Counselling booking rejected"
        : "Counselling booking completed",
    input.decision === "approved"
      ? "Your counselling appointment is confirmed."
      : input.decision === "rejected"
        ? "Your counselling booking was rejected."
        : "Your counselling booking was marked completed.",
  )
  if (input.decision === "approved" && booking.requesterAccountId) {
    const [account] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, booking.requesterAccountId))
    if (account) {
      await scheduleReminder(booking.id, slot.startsAt, {
        id: account.id,
        userId: account.userId,
        role: account.role as PortalAccount["role"],
        status: account.status as PortalAccount["status"],
        fullName: account.fullName,
        email: account.email,
        matricNumber: account.matricNumber,
        faculty: account.faculty,
        department: account.department,
        level: account.level,
        graduationYear: account.graduationYear,
        phone: account.phone,
        organisationId: account.organisationId,
      })
    }
  }
  return { ok: true }
}

export const rescheduleBooking = async (input: {
  actor: PortalAccount
  bookingId: string
  newSlotId: string
}) => {
  await requireModule("counselling")
  const { booking, slot } = await loadBooking(input.bookingId)
  const isOwner = booking.requesterAccountId === input.actor.id
  const isStaff = input.actor.role === "counsellor" || isCentreAdmin(input.actor.role)
  if (!isOwner && !isStaff) throw new Error("Booking not found")
  if (isOwner) {
    const noticeHours = Number(await getSetting("counsellingNoticeHours"))
    if (slot.startsAt.getTime() - Date.now() < noticeHours * 60 * 60 * 1000) {
      throw new Error("The notice period for reschedule has passed")
    }
  }
  const sqlClient = getSql()
  await sqlClient.begin(async (tx) => {
    const locked = await tx`
      SELECT id, status FROM availability_slots WHERE id = ${input.newSlotId} FOR UPDATE
    `
    const next = locked[0] as { id: string; status: string } | undefined
    if (!next || next.status !== "open") {
      throw new Error("This slot is already booked")
    }
    await tx`
      UPDATE availability_slots SET status = 'open', updated_at = now() WHERE id = ${slot.id}
    `
    await tx`
      UPDATE availability_slots SET status = 'booked', updated_at = now() WHERE id = ${input.newSlotId}
    `
    await tx`
      UPDATE bookings
      SET slot_id = ${input.newSlotId}, status = 'rescheduled', updated_at = now()
      WHERE id = ${booking.id}
    `
  })
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "counselling.rescheduled",
    entityType: "booking",
    entityId: booking.id,
  })
  await notifyRequester(
    booking,
    "counselling.rescheduled",
    "Counselling booking rescheduled",
    "Your counselling booking was rescheduled.",
  )
  return { ok: true }
}

export const cancelBooking = async (actor: PortalAccount, bookingId: string) => {
  await requireModule("counselling")
  const { booking, slot } = await loadBooking(bookingId)
  const isOwner = booking.requesterAccountId === actor.id
  const isStaff = actor.role === "counsellor" || isCentreAdmin(actor.role)
  if (!isOwner && !isStaff) throw new Error("Booking not found")
  if (!ACTIVE_BOOKING.includes(booking.status as (typeof ACTIVE_BOOKING)[number])) {
    throw new Error("This booking cannot be cancelled")
  }
  if (isOwner) {
    const noticeHours = Number(await getSetting("counsellingNoticeHours"))
    if (slot.startsAt.getTime() - Date.now() < noticeHours * 60 * 60 * 1000) {
      throw new Error("The notice period for cancellation has passed")
    }
  }
  const db = getDb()
  await db
    .update(bookings)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(bookings.id, booking.id))
  await db
    .update(availabilitySlots)
    .set({ status: "open", updatedAt: new Date() })
    .where(eq(availabilitySlots.id, slot.id))
  await cancelReminderJobsForBooking(booking.id)
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "counselling.cancelled",
    entityType: "booking",
    entityId: booking.id,
  })
  await notifyRequester(
    booking,
    "counselling.cancelled",
    "Counselling booking cancelled",
    "Your counselling booking was cancelled.",
  )
  return { ok: true }
}

export const claimGuestBookings = async (account: PortalAccount) => {
  const db = getDb()
  await db
    .update(bookings)
    .set({ requesterAccountId: account.id, updatedAt: new Date() })
    .where(
      and(
        eq(bookings.guestEmail, account.email),
        sql`${bookings.requesterAccountId} IS NULL`,
      ),
    )
}

export const deliverCounsellingReminder = async (input: {
  bookingId: string
  accountId: string
}) => {
  const db = getDb()
  const [booking] = input.bookingId
    ? await db.select().from(bookings).where(eq(bookings.id, input.bookingId))
    : []
  if (!booking) {
    return { sent: false, reason: "booking_missing" as const }
  }
  if (booking.status === "cancelled" || booking.status === "rejected" || booking.status === "completed") {
    return { sent: false, reason: `booking_${booking.status}` as const }
  }
  if (booking.status !== "approved" && booking.status !== "rescheduled") {
    return { sent: false, reason: `booking_${booking.status}` as const }
  }
  const [slot] = await db.select().from(availabilitySlots).where(eq(availabilitySlots.id, booking.slotId))
  if (!slot) {
    return { sent: false, reason: "booking_missing" as const }
  }
  if (slot.startsAt.getTime() <= Date.now()) return { sent: false, reason: "slot_passed" as const }
  const [account] = await db.select().from(accounts).where(eq(accounts.id, input.accountId))
  if (!account || account.status === "retired" || account.status === "deactivated" || account.status === "suspended") {
    return { sent: false, reason: "account_unavailable" as const }
  }
  await notifyRecipient({
    recipientAccountId: account.id,
    recipientEmail: account.email,
    eventType: "counselling.reminder",
    entityId: booking.id,
    title: "Counselling reminder",
    body: "Your counselling appointment is coming up.",
    href: "/counselling",
    sendEmail: true,
  })
  return { sent: true }
}

const cancelReminderJobsForBooking = async (bookingId: string) => {
  const db = getDb()
  await db
    .update(notificationJobs)
    .set({ status: "completed", lastError: "booking_cancelled", updatedAt: new Date() })
    .where(
      and(
        eq(notificationJobs.jobType, "counselling_reminder"),
        eq(notificationJobs.status, "pending"),
        sql`${notificationJobs.payload}->>'bookingId' = ${bookingId}`,
      ),
    )
}

export const cancelPendingJobsForAccount = async (accountId: string) => {
  const db = getDb()
  await db
    .update(notificationJobs)
    .set({ status: "completed", lastError: "account_unavailable", updatedAt: new Date() })
    .where(
      and(
        eq(notificationJobs.status, "pending"),
        sql`${notificationJobs.payload}->>'accountId' = ${accountId}`,
      ),
    )
}

export const listActiveBookingsForSlot = async (slotId: string) => {
  const db = getDb()
  return db
    .select()
    .from(bookings)
    .where(and(eq(bookings.slotId, slotId), inArray(bookings.status, [...ACTIVE_BOOKING])))
}
