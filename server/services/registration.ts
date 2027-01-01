import { hashPassword } from "better-auth/crypto"
import { eq } from "drizzle-orm"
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
import { isE2eEmail } from "@/server/e2e/selection"
import { normaliseNgPhone } from "@/server/identity/phone"
import { getAccountById } from "@/server/services/accounts"
import { writeAudit } from "@/server/services/audit"
import { claimGuestBookings } from "@/server/services/counselling"
import { notifyAdministrators, notifyRecipient } from "@/server/services/notifications"
import { sendSignupOtp } from "@/server/services/otp"
import { getSetting } from "@/server/services/settings"

const PRIVACY_VERSION = "draft-1"

// Resend's test inbox only: lets E2E cleanup find accounts created through public signup.
const registrationPreferences = (email: string) => (isE2eEmail(email) ? { e2e: true } : {})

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

const afterRegister = async (input: {
  accountId: string
  email: string
  role: "student" | "employer"
}) => {
  await sendSignupOtp(input.email)
  await notifyRecipient({
    recipientAccountId: input.accountId,
    recipientEmail: input.email,
    eventType: "registration.received",
    entityId: input.accountId,
    title: "Registration received",
    body: "Enter the verification code from your email to continue.",
    href: "/verify-email",
    sendEmail: false,
  })
  await notifyAdministrators({
    eventType: "admin.registration",
    entityId: input.accountId,
    title: "New registration",
    body: input.role === "student" ? "A student account was registered." : "An employer account was registered.",
    href: input.role === "student" ? "/admin/users" : "/admin/employers",
  })
}

export const registerStudent = async (input: {
  fullName: string
  email: string
  password: string
  privacyAccepted: boolean
}) => {
  assertConsent(input.privacyAccepted)
  assertPassword(input.password, input.email)
  const fullName = input.fullName.trim()
  if (fullName.length < 2) {
    throw new Error("Full name is required")
  }
  const email = input.email.trim().toLowerCase()
  const user = await createIdentity({
    email,
    password: input.password,
    fullName,
  })
  const db = getDb()
  const [account] = await db
    .insert(accounts)
    .values({
      userId: user.id,
      role: "student",
      status: "unverified",
      fullName,
      email,
      privacyNoticeVersion: PRIVACY_VERSION,
      privacyAcceptedAt: new Date(),
      preferences: registrationPreferences(email),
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
  await afterRegister({ accountId: account.id, email: account.email, role: "student" })
  const createdStudent = await getAccountById(account.id)
  if (createdStudent) await claimGuestBookings(createdStudent)
  return { accountId: account.id, email: account.email }
}

export const registerEmployer = async (input: {
  organisationName: string
  email: string
  phone: string
  password: string
  privacyAccepted: boolean
}) => {
  assertConsent(input.privacyAccepted)
  const email = input.email.trim().toLowerCase()
  assertPassword(input.password, email)
  const signupOpen =
    Boolean(await getSetting("publicEmployerSelfRegistration")) &&
    schoolConfig.publicEmployerSignup
  if (!signupOpen) {
    throw new Error("Public employer registration is closed")
  }
  const organisationName = input.organisationName.trim()
  if (organisationName.length < 2) {
    throw new Error("Organisation name is required")
  }
  const phone = normaliseNgPhone(input.phone)
  const user = await createIdentity({
    email,
    password: input.password,
    fullName: organisationName,
  })
  const db = getDb()
  const [organisation] = await db
    .insert(organisations)
    .values({
      name: organisationName,
      cacNumber: null,
      officialEmail: email,
      contactPerson: null,
      phone,
      status: "incomplete",
    })
    .returning()
  const [account] = await db
    .insert(accounts)
    .values({
      userId: user.id,
      role: "employer",
      status: "unverified",
      fullName: organisationName,
      email,
      phone,
      organisationId: organisation.id,
      privacyNoticeVersion: PRIVACY_VERSION,
      privacyAcceptedAt: new Date(),
      preferences: registrationPreferences(email),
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
    newValue: { role: "employer" },
  })
  await afterRegister({ accountId: account.id, email: account.email, role: "employer" })
  return { accountId: account.id, organisationId: organisation.id, email: account.email }
}

export const assertPublicRole = (role: string): Role => {
  if (role === "student" || role === "employer") {
    return role
  }
  if (role === "alumni") {
    throw new Error("Alumni accounts are classified from the student profile")
  }
  if ((STAFF_ROLES as string[]).includes(role)) {
    throw new Error("Staff roles cannot be self-registered")
  }
  throw new Error("Unknown role")
}
