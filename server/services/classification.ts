import { and, eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  profileDocuments,
  studentProfiles,
  verificationCases,
} from "@/server/db/schema"
import { getAccountById } from "@/server/services/accounts"
import { convertStudentToAlumni } from "@/server/services/alumni-campus"
import { writeAudit } from "@/server/services/audit"
import { applyVerificationAfterEmail } from "@/server/services/verification"
import { getSetting } from "@/server/services/settings"

export const isGraduatedProfile = (profile: {
  academicStatus: string | null
  graduationYear: number | null
}) =>
  profile.academicStatus === "graduated" ||
  (profile.graduationYear != null && profile.graduationYear < new Date().getFullYear())

export const classifyStudentFromProfile = async (accountId: string) => {
  const account = await getAccountById(accountId)
  if (!account || account.role !== "student") return account
  const db = getDb()
  const [profile] = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.accountId, accountId))
  if (!profile) return account

  if (profile.matricNumber && profile.matricNumber !== account.matricNumber) {
    await db
      .update(accounts)
      .set({
        matricNumber: profile.matricNumber,
        faculty: profile.faculty,
        department: profile.department,
        level: profile.level,
        graduationYear: profile.graduationYear,
        updatedAt: new Date(),
      })
      .where(eq(accounts.id, accountId))
  }

  const refreshed = (await getAccountById(accountId)) ?? account
  if (!isGraduatedProfile(profile)) {
    await db
      .delete(verificationCases)
      .where(
        and(
          eq(verificationCases.accountId, accountId),
          eq(verificationCases.kind, "alumni"),
          eq(verificationCases.status, "pending"),
        ),
      )
    if (refreshed.status === "unverified" || refreshed.status === "pending_verification") {
      await applyVerificationAfterEmail(refreshed)
    }
    return getAccountById(accountId)
  }

  await writeAudit({
    actorAccountId: refreshed.id,
    actorUserId: refreshed.userId,
    action: "account.classified_graduate",
    entityType: "account",
    entityId: refreshed.id,
    newValue: {
      academicStatus: profile.academicStatus,
      graduationYear: profile.graduationYear,
    },
  })

  const verificationOn = Boolean(await getSetting("studentVerificationRequired"))
  if (verificationOn && refreshed.matricNumber) {
    const { matchListRow } = await import("@/server/services/verification")
    const matched = await matchListRow("alumni", refreshed.matricNumber, refreshed.fullName)
    if (matched) {
      await db
        .update(accounts)
        .set({ status: "active", role: "student", updatedAt: new Date() })
        .where(eq(accounts.id, refreshed.id))
      const active = await getAccountById(refreshed.id)
      if (active) {
        await convertStudentToAlumni({
          actor: active,
          accountId: active.id,
          graduationYear: profile.graduationYear ?? new Date().getFullYear(),
          conversion: "verification",
        })
      }
      return getAccountById(accountId)
    }
  }

  await db
    .update(accounts)
    .set({ status: "pending_verification", updatedAt: new Date() })
    .where(eq(accounts.id, refreshed.id))
  const [proof] = await db
    .select({ documentId: profileDocuments.documentId })
    .from(profileDocuments)
    .where(
      and(
        eq(profileDocuments.accountId, refreshed.id),
        eq(profileDocuments.kind, "graduation_proof"),
      ),
    )
  const pendingCase = {
    kind: "alumni",
    status: "pending",
    ...(proof ? { evidenceDocumentId: proof.documentId } : {}),
  }
  await db
    .insert(verificationCases)
    .values({ accountId: refreshed.id, ...pendingCase })
    .onConflictDoUpdate({
      target: verificationCases.accountId,
      set: { ...pendingCase, reason: null, updatedAt: new Date() },
    })
  return getAccountById(accountId)
}
