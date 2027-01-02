import { and, desc, eq, ilike, inArray, or } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  documents,
  siwesEvaluations,
  siwesLogEntries,
  siwesMidpoints,
  siwesPlacements,
} from "@/server/db/schema"
import { academicOf, loadAcademicRecords } from "@/server/services/academic"
import { writeAudit } from "@/server/services/audit"
import { requireModule } from "@/server/services/configuration"
import { notifyRecipient } from "@/server/services/notifications"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const loadPlacement = async (id: string) => {
  const db = getDb()
  const [placement] = await db.select().from(siwesPlacements).where(eq(siwesPlacements.id, id))
  if (!placement) throw new Error("SIWES record not found")
  return placement
}

const canReadPlacement = (placement: typeof siwesPlacements.$inferSelect, viewer: PortalAccount) => {
  if (placement.studentAccountId === viewer.id) return true
  if (viewer.role === "casec_admin" || viewer.role === "system_admin") return true
  if (viewer.role === "employer" && placement.evaluatorAccountId === viewer.id) return true
  return false
}

const notifyStudent = async (placement: typeof siwesPlacements.$inferSelect, title: string, body: string) => {
  const db = getDb()
  const [student] = await db.select().from(accounts).where(eq(accounts.id, placement.studentAccountId))
  if (!student) return
  await notifyRecipient({
    recipientAccountId: student.id,
    recipientEmail: student.email,
    eventType: "siwes.status",
    entityId: `${placement.id}:${placement.status}:${title}`,
    title,
    body,
    href: "/siwes",
    sendEmail: true,
  })
}

export const createSiwesRequest = async (input: {
  account: PortalAccount
  organisationName: string
  startsOn?: string
  endsOn?: string
  sessionLabel?: string
  requestDocumentId?: string
}) => {
  await requireModule("siwes")
  if (input.account.role !== "student") {
    throw new Error("Only current students can start industrial training")
  }
  if (input.account.status !== "active") {
    throw new Error("Account verification is required")
  }
  if (!input.organisationName.trim()) throw new Error("Organisation name is required")
  if (!input.requestDocumentId) throw new Error("A required SIWES form is missing")
  const startsOn = input.startsOn?.trim() ? input.startsOn.trim() : null
  const endsOn = input.endsOn?.trim() ? input.endsOn.trim() : null
  const sessionLabel = input.sessionLabel?.trim() ? input.sessionLabel.trim() : null
  const db = getDb()
  const [document] = await db.select().from(documents).where(eq(documents.id, input.requestDocumentId))
  if (!document || document.ownerAccountId !== input.account.id) {
    throw new Error("Document not found")
  }
  const [created] = await db
    .insert(siwesPlacements)
    .values({
      studentAccountId: input.account.id,
      organisationName: input.organisationName.trim(),
      startsOn,
      endsOn,
      sessionLabel,
      status: "requested",
      requestDocumentId: input.requestDocumentId,
    })
    .returning()
  await writeAudit({
    actorAccountId: input.account.id,
    actorUserId: input.account.userId,
    action: "siwes.requested",
    entityType: "siwes_placement",
    entityId: created.id,
  })
  return created
}

export const reviewSiwesRequest = async (input: {
  actor: PortalAccount
  placementId: string
  decision: "request_approved" | "rejected"
  remarks?: string
}) => {
  await requireModule("siwes")
  if (!isCentreAdmin(input.actor.role)) throw new Error("SIWES record not found")
  const placement = await loadPlacement(input.placementId)
  if (placement.status !== "requested" && placement.status !== "placement_submitted") {
    throw new Error("This SIWES request cannot be reviewed")
  }
  const next =
    input.decision === "rejected"
      ? "rejected"
      : placement.status === "placement_submitted"
        ? "placement_confirmed"
        : "request_approved"
  const db = getDb()
  await db
    .update(siwesPlacements)
    .set({ status: next, remarks: input.remarks ?? null, updatedAt: new Date() })
    .where(eq(siwesPlacements.id, placement.id))
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "siwes.reviewed",
    entityType: "siwes_placement",
    entityId: placement.id,
    newValue: { status: next },
  })
  await notifyStudent({ ...placement, status: next }, "Industrial training update", `Your placement is now ${next.replaceAll("_", " ")}.`)
  return { status: next }
}

export const submitPlacementDetails = async (input: {
  account: PortalAccount
  placementId: string
  organisationName: string
  supervisorName: string
  startsOn: string
  endsOn: string
  organisationId?: string
  evaluatorAccountId?: string
  placementDocumentId?: string
}) => {
  await requireModule("siwes")
  const placement = await loadPlacement(input.placementId)
  if (placement.studentAccountId !== input.account.id) throw new Error("SIWES record not found")
  if (placement.status !== "request_approved") {
    throw new Error("Placement details can be recorded after the request is approved")
  }
  if (!input.placementDocumentId) throw new Error("A required placement document is missing")
  const db = getDb()
  await db
    .update(siwesPlacements)
    .set({
      organisationName: input.organisationName.trim(),
      supervisorName: input.supervisorName.trim(),
      startsOn: input.startsOn,
      endsOn: input.endsOn,
      organisationId: input.organisationId ?? null,
      evaluatorAccountId: input.evaluatorAccountId ?? null,
      placementDocumentId: input.placementDocumentId,
      status: "placement_submitted",
      updatedAt: new Date(),
    })
    .where(eq(siwesPlacements.id, placement.id))
  return { ok: true }
}

export const addLogEntry = async (input: {
  account: PortalAccount
  placementId: string
  entryDate: string
  activity: string
}) => {
  await requireModule("siwes")
  const placement = await loadPlacement(input.placementId)
  if (placement.studentAccountId !== input.account.id) throw new Error("SIWES record not found")
  if (!["placement_confirmed", "in_progress", "midpoint_done"].includes(placement.status)) {
    throw new Error("Logbook entries open after placement confirmation")
  }
  if (!input.activity.trim()) throw new Error("A logbook activity is required")
  const db = getDb()
  if (placement.status === "placement_confirmed") {
    await db
      .update(siwesPlacements)
      .set({ status: "in_progress", updatedAt: new Date() })
      .where(eq(siwesPlacements.id, placement.id))
  }
  const [created] = await db
    .insert(siwesLogEntries)
    .values({
      placementId: placement.id,
      entryDate: input.entryDate,
      activity: input.activity.trim(),
    })
    .returning()
  return created
}

export const recordMidpoint = async (input: {
  actor: PortalAccount
  placementId: string
  comment: string
}) => {
  await requireModule("siwes")
  const placement = await loadPlacement(input.placementId)
  const isStudent = placement.studentAccountId === input.actor.id
  const isStaff = isCentreAdmin(input.actor.role)
  if (!isStudent && !isStaff) throw new Error("SIWES record not found")
  const db = getDb()
  const [existing] = await db
    .select()
    .from(siwesMidpoints)
    .where(eq(siwesMidpoints.placementId, placement.id))
  if (!existing) {
    await db.insert(siwesMidpoints).values({
      placementId: placement.id,
      studentComment: isStudent ? input.comment : null,
      reviewerComment: isStaff ? input.comment : null,
      studentDone: isStudent,
      reviewerDone: isStaff,
    })
  } else {
    await db
      .update(siwesMidpoints)
      .set({
        studentComment: isStudent ? input.comment : existing.studentComment,
        reviewerComment: isStaff ? input.comment : existing.reviewerComment,
        studentDone: isStudent ? true : existing.studentDone,
        reviewerDone: isStaff ? true : existing.reviewerDone,
        updatedAt: new Date(),
      })
      .where(eq(siwesMidpoints.id, existing.id))
  }
  const [mid] = await db
    .select()
    .from(siwesMidpoints)
    .where(eq(siwesMidpoints.placementId, placement.id))
  if (mid?.studentDone && mid.reviewerDone) {
    await db
      .update(siwesPlacements)
      .set({ status: "midpoint_done", updatedAt: new Date() })
      .where(eq(siwesPlacements.id, placement.id))
  }
  return mid
}

export const submitFinalReport = async (input: {
  account: PortalAccount
  placementId: string
  reportDocumentId: string
}) => {
  await requireModule("siwes")
  const placement = await loadPlacement(input.placementId)
  if (placement.studentAccountId !== input.account.id) throw new Error("SIWES record not found")
  if (placement.status !== "midpoint_done") {
    throw new Error("The final report opens after the mid-point check")
  }
  const db = getDb()
  await db
    .update(siwesPlacements)
    .set({
      reportDocumentId: input.reportDocumentId,
      status: "final_submitted",
      updatedAt: new Date(),
    })
    .where(eq(siwesPlacements.id, placement.id))
  await notifyStudent({ ...placement, status: "final_submitted" }, "Final report received", "Your industrial training report was received.")
  return { ok: true }
}

export const submitEvaluation = async (input: {
  actor: PortalAccount
  placementId: string
  comments: string
  score?: number
  documentId?: string
}) => {
  await requireModule("siwes")
  const placement = await loadPlacement(input.placementId)
  const isAssigned = input.actor.role === "employer" && placement.evaluatorAccountId === input.actor.id
  const isStaff = isCentreAdmin(input.actor.role)
  if (!isAssigned && !isStaff) throw new Error("SIWES record not found")
  if (placement.status !== "final_submitted") {
    throw new Error("Evaluation opens after the final report")
  }
  if (!input.comments.trim()) throw new Error("Evaluation comments are required")
  const db = getDb()
  await db.insert(siwesEvaluations).values({
    placementId: placement.id,
    evaluatorAccountId: input.actor.id,
    score: input.score ?? null,
    comments: input.comments.trim(),
    documentId: input.documentId ?? null,
  })
  await db
    .update(siwesPlacements)
    .set({ status: "evaluated", updatedAt: new Date() })
    .where(eq(siwesPlacements.id, placement.id))
  await notifyStudent({ ...placement, status: "evaluated" }, "Evaluation received", "An evaluation was recorded for your placement.")
  return { ok: true }
}

export const completePlacement = async (input: {
  actor: PortalAccount
  placementId: string
  status: "completed" | "incomplete"
  remarks?: string
}) => {
  await requireModule("siwes")
  if (!isCentreAdmin(input.actor.role)) throw new Error("SIWES record not found")
  const placement = await loadPlacement(input.placementId)
  if (placement.status !== "evaluated") {
    throw new Error("Completion opens after evaluation")
  }
  const db = getDb()
  await db
    .update(siwesPlacements)
    .set({
      status: input.status,
      remarks: input.remarks ?? null,
      updatedAt: new Date(),
    })
    .where(eq(siwesPlacements.id, placement.id))
  await notifyStudent({ ...placement, status: input.status }, "Placement completion", `Your placement was marked ${input.status}.`)
  return { ok: true }
}

export const getSiwesForViewer = async (placementId: string, viewer: PortalAccount) => {
  await requireModule("siwes")
  const placement = await loadPlacement(placementId)
  if (!canReadPlacement(placement, viewer)) throw new Error("SIWES record not found")
  const db = getDb()
  const logs = await db
    .select()
    .from(siwesLogEntries)
    .where(eq(siwesLogEntries.placementId, placement.id))
    .orderBy(siwesLogEntries.entryDate)
  const [midpoint] = await db
    .select()
    .from(siwesMidpoints)
    .where(eq(siwesMidpoints.placementId, placement.id))
  const [evaluation] = await db
    .select()
    .from(siwesEvaluations)
    .where(eq(siwesEvaluations.placementId, placement.id))
  const [student] = await db
    .select({
      id: accounts.id,
      fullName: accounts.fullName,
      email: accounts.email,
      department: accounts.department,
    })
    .from(accounts)
    .where(eq(accounts.id, placement.studentAccountId))
  const documentIds = [
    placement.requestDocumentId,
    placement.placementDocumentId,
    placement.reportDocumentId,
    evaluation?.documentId ?? null,
  ].filter((id): id is string => Boolean(id))
  const files = documentIds.length
    ? await db
        .select({ id: documents.id, filename: documents.originalFilename, kind: documents.purpose })
        .from(documents)
        .where(inArray(documents.id, documentIds))
    : []
  const fileById = new Map(files.map((file) => [file.id, file]))
  const fileFor = (id: string | null, kind: string) => {
    if (!id) return null
    const file = fileById.get(id)
    return file ? { documentId: file.id, kind, filename: file.filename } : null
  }
  return {
    placement,
    student: {
      fullName: student?.fullName ?? "Student",
      email: student?.email ?? "",
      ...(await loadAcademicRecords(student ? [student.id] : []).then((records) => academicOf(records, student?.id))),
    },
    logs,
    midpoint: midpoint ?? null,
    evaluation: evaluation ?? null,
    files: [
      fileFor(placement.requestDocumentId, "request"),
      fileFor(placement.placementDocumentId, "placement"),
      fileFor(placement.reportDocumentId, "report"),
      fileFor(evaluation?.documentId ?? null, "evaluation"),
    ].filter((file): file is { documentId: string; kind: string; filename: string } => Boolean(file)),
  }
}

export const listOwnSiwes = async (account: PortalAccount) => {
  await requireModule("siwes")
  if (account.role !== "student") throw new Error("SIWES record not found")
  const db = getDb()
  return db
    .select()
    .from(siwesPlacements)
    .where(eq(siwesPlacements.studentAccountId, account.id))
    .orderBy(desc(siwesPlacements.createdAt))
}

export const searchSiwes = async (input: {
  actor: PortalAccount
  query?: string
  faculty?: string
  department?: string
  level?: string
  graduationYear?: number
  status?: string
  session?: string
  studentAccountId?: string
}) => {
  await requireModule("siwes")
  if (!isCentreAdmin(input.actor.role)) throw new Error("SIWES record not found")
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  const rows = await db
    .select({
      id: siwesPlacements.id,
      status: siwesPlacements.status,
      organisationName: siwesPlacements.organisationName,
      sessionLabel: siwesPlacements.sessionLabel,
      accountId: accounts.id,
      faculty: accounts.faculty,
      department: accounts.department,
      level: accounts.level,
      graduationYear: accounts.graduationYear,
      fullName: accounts.fullName,
      remarks: siwesPlacements.remarks,
      requestDocumentId: siwesPlacements.requestDocumentId,
      placementDocumentId: siwesPlacements.placementDocumentId,
      reportDocumentId: siwesPlacements.reportDocumentId,
    })
    .from(siwesPlacements)
    .innerJoin(accounts, eq(accounts.id, siwesPlacements.studentAccountId))
    .where(
      and(
        input.status ? eq(siwesPlacements.status, input.status) : undefined,
        input.session ? eq(siwesPlacements.sessionLabel, input.session) : undefined,
        input.faculty ? eq(accounts.faculty, input.faculty) : undefined,
        input.department ? eq(accounts.department, input.department) : undefined,
        input.level ? eq(accounts.level, input.level) : undefined,
        input.graduationYear ? eq(accounts.graduationYear, input.graduationYear) : undefined,
        input.studentAccountId ? eq(siwesPlacements.studentAccountId, input.studentAccountId) : undefined,
        term
          ? or(
              ilike(accounts.fullName, term),
              ilike(accounts.email, term),
              ilike(siwesPlacements.organisationName, term),
              ilike(siwesPlacements.sessionLabel, term),
            )
          : undefined,
      ),
    )
  const documentIds = rows.flatMap((row) =>
    [row.requestDocumentId, row.placementDocumentId, row.reportDocumentId].filter((id): id is string => Boolean(id)),
  )
  const files = documentIds.length
    ? await db
        .select({ id: documents.id, filename: documents.originalFilename, kind: documents.purpose })
        .from(documents)
        .where(inArray(documents.id, documentIds))
    : []
  const fileById = new Map(files.map((file) => [file.id, file]))
  const fileFor = (id: string | null, kind: string) => {
    if (!id) return null
    const file = fileById.get(id)
    return file ? { documentId: file.id, kind, filename: file.filename } : null
  }
  const academics = await loadAcademicRecords(rows.map((row) => row.accountId))
  return rows.map((row) => ({
    ...row,
    ...academicOf(academics, row.accountId),
    files: [
      fileFor(row.requestDocumentId, "request"),
      fileFor(row.placementDocumentId, "placement"),
      fileFor(row.reportDocumentId, "report"),
    ].filter((file): file is { documentId: string; kind: string; filename: string } => Boolean(file)),
  }))
}

export const canAccessSiwesDocument = async (documentId: string, viewer: PortalAccount) => {
  const db = getDb()
  const rows = await db.select().from(siwesPlacements)
  const match = rows.find(
    (row) =>
      row.requestDocumentId === documentId ||
      row.placementDocumentId === documentId ||
      row.reportDocumentId === documentId,
  )
  if (!match) {
    const [evaluation] = await db
      .select()
      .from(siwesEvaluations)
      .where(eq(siwesEvaluations.documentId, documentId))
    if (!evaluation) return false
    const placement = await loadPlacement(evaluation.placementId)
    return canReadPlacement(placement, viewer)
  }
  return canReadPlacement(match, viewer)
}

export const listAssignedEvaluations = async (account: PortalAccount) => {
  await requireModule("siwes")
  if (account.role !== "employer") throw new Error("SIWES record not found")
  const db = getDb()
  const rows = await db
    .select({
      placement: siwesPlacements,
      fullName: accounts.fullName,
    })
    .from(siwesPlacements)
    .innerJoin(accounts, eq(accounts.id, siwesPlacements.studentAccountId))
    .where(eq(siwesPlacements.evaluatorAccountId, account.id))
  const documentIds = rows.flatMap((row) =>
    [row.placement.requestDocumentId, row.placement.placementDocumentId, row.placement.reportDocumentId].filter(
      (id): id is string => Boolean(id),
    ),
  )
  const files = documentIds.length
    ? await db
        .select({ id: documents.id, filename: documents.originalFilename })
        .from(documents)
        .where(inArray(documents.id, documentIds))
    : []
  const fileById = new Map(files.map((file) => [file.id, file.filename]))
  const fileFor = (id: string | null, kind: string) => {
    if (!id) return null
    const filename = fileById.get(id)
    return filename ? { documentId: id, kind, filename } : null
  }
  return rows.map((row) => ({
    ...row.placement,
    fullName: row.fullName,
    files: [
      fileFor(row.placement.requestDocumentId, "request"),
      fileFor(row.placement.placementDocumentId, "placement"),
      fileFor(row.placement.reportDocumentId, "report"),
    ].filter((file): file is { documentId: string; kind: string; filename: string } => Boolean(file)),
  }))
}
