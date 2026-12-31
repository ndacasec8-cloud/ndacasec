import { hashPassword } from "better-auth/crypto"
import { and, eq, inArray } from "drizzle-orm"
import { auth } from "@/server/auth/auth"
import { validatePassword } from "@/server/auth/password-policy"
import { STAFF_ROLES, type Role } from "@/server/auth/roles"
import { schoolConfig } from "@/school/school.config"
import { getDb } from "@/server/db/client"
import {
  accounts,
  authAccounts,
  employerProfiles,
  organisations,
  users,
} from "@/server/db/schema"
import { getAccountById } from "@/server/services/accounts"
import { writeAudit } from "@/server/services/audit"
import { claimGuestBookings } from "@/server/services/counselling"
import { notifyAdministrators, notifyRecipient } from "@/server/services/notifications"
import { getSetting } from "@/server/services/settings"

const PRIVACY_VERSION = "draft-1"

const assertConsent = (accepted: boolean) => {
  if (!accepted) {
    throw new Error("Privacy notice acknowledgement is required")
  }
}

const assertPassword = (password: string, email: string) => {
  const result = validatePassword(password, email)
  if (!result.ok) {
    throw new Error(result.message)
  }
}

const createIdentity = async (input: {
  email: string
  password: string
  fullName: string
}) => {
  const db = getDb()
  const email = input.email.trim().toLowerCase()
  const [existing] = await db.select().from(users).where(eq(users.email, email))
  if (existing) {
    throw new Error("An account with this email already exists")
  }
  const passwordHash = await hashPassword(input.password)
  const [user] = await db
    .insert(users)
    .values({
      name: input.fullName,
      email,
      emailVerified: false,
    })
    .returning()
  await db.insert(authAccounts).values({
    userId: user.id,
    accountId: user.id,
    providerId: "credential",
    password: passwordHash,
  })
  return user
}

const sendVerification = async (email: string) => {
  await auth.api.sendVerificationEmail({
    body: { email, callbackURL: "/login" },
  })
}

export const registerStudent = async (input: {
  fullName: string
  matricNumber: string
  department: string
  level: string
  email: string
  password: string
  privacyAccepted: boolean
}) => {
  assertConsent(input.privacyAccepted)
  assertPassword(input.password, input.email)
  if (!schoolConfig.departments.includes(input.department)) {
    throw new Error("Department is not in the school list")
  }
  if (!schoolConfig.levels.includes(input.level)) {
    throw new Error("Level is not in the school list")
  }
  const db = getDb()
  const matric = input.matricNumber.trim().toUpperCase()
  const [duplicateMatric] = await db
    .select()
    .from(accounts)
    .where(
      and(
        eq(accounts.matricNumber, matric),
        inArray(accounts.role, ["student", "alumni"]),
      ),
    )
  if (duplicateMatric && duplicateMatric.status !== "deactivated") {
    throw new Error("An account with this matric number already exists")
  }
  const user = await createIdentity({
    email: input.email,
    password: input.password,
    fullName: input.fullName.trim(),
  })
  const [account] = await db
    .insert(accounts)
    .values({
      userId: user.id,
      role: "student",
      status: "unverified",
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      matricNumber: matric,
      department: input.department,
      level: input.level,
      privacyNoticeVersion: PRIVACY_VERSION,
      privacyAcceptedAt: new Date(),
    })
    .returning()
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: user.id,
    action: "account.created",
    entityType: "account",
    entityId: account.id,
    newValue: { role: "student" },
  })
  await sendVerification(account.email)
  await notifyRecipient({
    recipientAccountId: account.id,
    recipientEmail: account.email,
    eventType: "registration.received",
    entityId: account.id,
    title: "Registration received",
    body: "Verify your email to continue.",
    href: "/verify-email",
    sendEmail: false,
  })
  await notifyAdministrators({
    eventType: "admin.registration",
    entityId: account.id,
    title: "New registration",
    body: "A student account was registered.",
    href: "/admin/users",
  })
  const createdStudent = await getAccountById(account.id)
  if (createdStudent) await claimGuestBookings(createdStudent)
  return { accountId: account.id }
}

export const registerAlumni = async (input: {
  fullName: string
  matricNumber: string
  graduationYear: number
  email: string
  password: string
  privacyAccepted: boolean
}) => {
  assertConsent(input.privacyAccepted)
  assertPassword(input.password, input.email)
  if (!Number.isInteger(input.graduationYear) || input.graduationYear < 1950) {
    throw new Error("Graduation year is invalid")
  }
  const db = getDb()
  const matric = input.matricNumber.trim().toUpperCase()
  const [duplicateMatric] = await db
    .select()
    .from(accounts)
    .where(
      and(
        eq(accounts.matricNumber, matric),
        inArray(accounts.role, ["student", "alumni"]),
      ),
    )
  if (duplicateMatric && duplicateMatric.status !== "deactivated") {
    throw new Error("An account with this matric number already exists")
  }
  const user = await createIdentity({
    email: input.email,
    password: input.password,
    fullName: input.fullName.trim(),
  })
  const [account] = await db
    .insert(accounts)
    .values({
      userId: user.id,
      role: "alumni",
      status: "unverified",
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      matricNumber: matric,
      graduationYear: input.graduationYear,
      privacyNoticeVersion: PRIVACY_VERSION,
      privacyAcceptedAt: new Date(),
    })
    .returning()
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: user.id,
    action: "account.created",
    entityType: "account",
    entityId: account.id,
    newValue: { role: "alumni" },
  })
  await sendVerification(account.email)
  await notifyRecipient({
    recipientAccountId: account.id,
    recipientEmail: account.email,
    eventType: "registration.received",
    entityId: account.id,
    title: "Registration received",
    body: "Verify your email to continue.",
    href: "/verify-email",
    sendEmail: false,
  })
  await notifyAdministrators({
    eventType: "admin.registration",
    entityId: account.id,
    title: "New registration",
    body: "An alumni account was registered.",
    href: "/admin/users",
  })
  const createdAlumni = await getAccountById(account.id)
  if (createdAlumni) await claimGuestBookings(createdAlumni)
  return { accountId: account.id }
}

export const registerEmployer = async (input: {
  organisationName: string
  cacNumber: string
  officialEmail: string
  contactPerson: string
  phone?: string
  industry?: string
  address?: string
  password: string
  privacyAccepted: boolean
}) => {
  assertConsent(input.privacyAccepted)
  assertPassword(input.password, input.officialEmail)
  const signupOpen =
    Boolean(await getSetting("publicEmployerSelfRegistration")) &&
    schoolConfig.publicEmployerSignup
  if (!signupOpen) {
    throw new Error("Public employer registration is closed")
  }
  const db = getDb()
  const cac = input.cacNumber.trim().toUpperCase()
  const [existingCac] = await db
    .select()
    .from(organisations)
    .where(eq(organisations.cacNumber, cac))
  if (existingCac && existingCac.status !== "rejected") {
    throw new Error("An organisation with this CAC number already exists")
  }
  const user = await createIdentity({
    email: input.officialEmail,
    password: input.password,
    fullName: input.contactPerson.trim(),
  })
  const [organisation] = await db
    .insert(organisations)
    .values({
      name: input.organisationName.trim(),
      cacNumber: cac,
      officialEmail: input.officialEmail.trim().toLowerCase(),
      contactPerson: input.contactPerson.trim(),
      phone: input.phone ?? null,
      industry: input.industry ?? null,
      address: input.address ?? null,
      status: "incomplete",
    })
    .returning()
  const [account] = await db
    .insert(accounts)
    .values({
      userId: user.id,
      role: "employer",
      status: "unverified",
      fullName: input.contactPerson.trim(),
      email: input.officialEmail.trim().toLowerCase(),
      phone: input.phone ?? null,
      organisationId: organisation.id,
      privacyNoticeVersion: PRIVACY_VERSION,
      privacyAcceptedAt: new Date(),
    })
    .returning()
  await db.insert(employerProfiles).values({
    organisationId: organisation.id,
    accountId: account.id,
  })
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: user.id,
    action: "account.created",
    entityType: "account",
    entityId: account.id,
    newValue: { role: "employer", cacNumber: cac },
  })
  await sendVerification(account.email)
  await notifyRecipient({
    recipientAccountId: account.id,
    recipientEmail: account.email,
    eventType: "registration.received",
    entityId: account.id,
    title: "Registration received",
    body: "Verify your email to continue.",
    href: "/verify-email",
    sendEmail: false,
  })
  await notifyAdministrators({
    eventType: "admin.registration",
    entityId: account.id,
    title: "New registration",
    body: "An employer account was registered.",
    href: "/admin/employers",
  })
  return { accountId: account.id, organisationId: organisation.id }
}

export const assertPublicRole = (role: string): Role => {
  if (role === "student" || role === "alumni" || role === "employer") {
    return role
  }
  if ((STAFF_ROLES as string[]).includes(role)) {
    throw new Error("Staff roles cannot be self-registered")
  }
  throw new Error("Unknown role")
}
