import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  ...timestamps,
})

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ],
)

export const authAccounts = pgTable(
  "auth_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    idToken: text("id_token"),
    password: text("password"),
    ...timestamps,
  },
  (table) => [index("auth_accounts_user_id_idx").on(table.userId)],
)

export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
)

export const rateLimits = pgTable("rate_limits", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
})

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    status: text("status").notNull(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull().unique(),
    matricNumber: text("matric_number"),
    faculty: text("faculty"),
    department: text("department"),
    level: text("level"),
    graduationYear: integer("graduation_year"),
    phone: text("phone"),
    preferences: jsonb("preferences").notNull().default({}),
    privacyNoticeVersion: text("privacy_notice_version"),
    privacyAcceptedAt: timestamp("privacy_accepted_at", { withTimezone: true }),
    organisationId: uuid("organisation_id"),
    avatarStatus: text("avatar_status").notNull().default("none"),
    avatarUpdatedAt: timestamp("avatar_updated_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("accounts_role_idx").on(table.role),
    index("accounts_status_idx").on(table.status),
  ],
)

export const loginLockouts = pgTable("login_lockouts", {
  email: text("email").primaryKey(),
  failedCount: integer("failed_count").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const emailOtpDispatches = pgTable("email_otp_dispatches", {
  email: text("email").primaryKey(),
  lastSentAt: timestamp("last_sent_at", { withTimezone: true }).notNull().defaultNow(),
  failedCount: integer("failed_count").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const e2eOtpCaptures = pgTable("e2e_otp_captures", {
  email: text("email").primaryKey(),
  code: text("code").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by").references(() => accounts.id),
})

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [unique("categories_kind_slug").on(table.kind, table.slug)],
)

export const rolePermissions = pgTable(
  "role_permissions",
  {
    role: text("role").notNull(),
    permission: text("permission").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.role, table.permission] })],
)

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerAccountId: uuid("owner_account_id")
      .notNull()
      .references(() => accounts.id),
    purpose: text("purpose").notNull(),
    objectKey: text("object_key").notNull().unique(),
    originalFilename: text("original_filename").notNull(),
    contentType: text("content_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    checksum: text("checksum"),
    status: text("status").notNull(),
    ...timestamps,
  },
  (table) => [index("documents_owner_idx").on(table.ownerAccountId)],
)

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    actorAccountId: uuid("actor_account_id").references(() => accounts.id),
    actorUserId: uuid("actor_user_id").references(() => users.id),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    previousValue: jsonb("previous_value"),
    newValue: jsonb("new_value"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    metadata: jsonb("metadata"),
  },
  (table) => [
    index("audit_logs_occurred_at_idx").on(table.occurredAt),
    index("audit_logs_actor_idx").on(table.actorAccountId),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
  ],
)

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipientAccountId: uuid("recipient_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    href: text("href"),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("notifications_recipient_idx").on(table.recipientAccountId, table.createdAt)],
)

export const notificationJobs = pgTable(
  "notification_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobType: text("job_type").notNull(),
    payload: jsonb("payload").notNull(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    status: text("status").notNull(),
    attemptCount: integer("attempt_count").notNull().default(0),
    nextRunAt: timestamp("next_run_at", { withTimezone: true }).notNull().defaultNow(),
    lastError: text("last_error"),
    ...timestamps,
  },
  (table) => [index("notification_jobs_due_idx").on(table.status, table.nextRunAt)],
)

export const organisations = pgTable("organisations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  cacNumber: text("cac_number"),
  officialEmail: text("official_email").notNull(),
  contactPerson: text("contact_person"),
  phone: text("phone"),
  industry: text("industry"),
  address: text("address"),
  description: text("description"),
  website: text("website"),
  hiringContact: text("hiring_contact"),
  status: text("status").notNull(),
  ...timestamps,
})

export const employerProfiles = pgTable("employer_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  organisationId: uuid("organisation_id")
    .notNull()
    .unique()
    .references(() => organisations.id),
  accountId: uuid("account_id")
    .notNull()
    .unique()
    .references(() => accounts.id),
  ...timestamps,
})

export const verificationLists = pgTable("verification_lists", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").notNull(),
  importedBy: uuid("imported_by").references(() => accounts.id),
  rowCount: integer("row_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const verificationListRows = pgTable(
  "verification_list_rows",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listId: uuid("list_id")
      .notNull()
      .references(() => verificationLists.id, { onDelete: "cascade" }),
    matricNumber: text("matric_number").notNull(),
    fullName: text("full_name").notNull(),
    faculty: text("faculty"),
    department: text("department"),
    level: text("level"),
    graduationYear: integer("graduation_year"),
    email: text("email"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("verification_list_rows_matric_idx").on(table.listId, table.matricNumber)],
)

export const verificationCases = pgTable("verification_cases", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: uuid("account_id")
    .notNull()
    .unique()
    .references(() => accounts.id),
  kind: text("kind").notNull(),
  status: text("status").notNull(),
  evidenceDocumentId: uuid("evidence_document_id").references(() => documents.id),
  reason: text("reason"),
  reviewedBy: uuid("reviewed_by").references(() => accounts.id),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  ...timestamps,
})

export const staffInvitations = pgTable("staff_invitations", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  role: text("role").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  invitedBy: uuid("invited_by")
    .notNull()
    .references(() => accounts.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const importJobs = pgTable("import_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").notNull(),
  actorAccountId: uuid("actor_account_id").references(() => accounts.id),
  acceptedCount: integer("accepted_count").notNull().default(0),
  rejectedCount: integer("rejected_count").notNull().default(0),
  errorReport: jsonb("error_report").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const studentProfiles = pgTable(
  "student_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .unique()
      .references(() => accounts.id, { onDelete: "cascade" }),
    phone: text("phone"),
    address: text("address"),
    programme: text("programme"),
    faculty: text("faculty"),
    department: text("department"),
    level: text("level"),
    academicStatus: text("academic_status"),
    graduationYear: integer("graduation_year"),
    qualification: text("qualification"),
    matricNumber: text("matric_number"),
    cgpa: numeric("cgpa", { precision: 4, scale: 2 }),
    skills: text("skills").array().notNull().default([]),
    interests: text("interests").array().notNull().default([]),
    careerObjectives: text("career_objectives"),
    biography: text("biography"),
    links: jsonb("links").notNull().default([]),
    cvDocumentId: uuid("cv_document_id").references(() => documents.id),
    completeness: integer("completeness").notNull().default(0),
    ...timestamps,
  },
  (table) => [
    index("student_profiles_department_idx").on(table.department),
    index("student_profiles_faculty_idx").on(table.faculty),
    index("student_profiles_completeness_idx").on(table.completeness),
  ],
)

export const alumniProfiles = pgTable(
  "alumni_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .unique()
      .references(() => accounts.id, { onDelete: "cascade" }),
    phone: text("phone"),
    address: text("address"),
    programme: text("programme"),
    faculty: text("faculty"),
    department: text("department"),
    graduationYear: integer("graduation_year"),
    qualification: text("qualification"),
    matricNumber: text("matric_number"),
    cgpa: numeric("cgpa", { precision: 4, scale: 2 }),
    skills: text("skills").array().notNull().default([]),
    interests: text("interests").array().notNull().default([]),
    careerObjectives: text("career_objectives"),
    biography: text("biography"),
    links: jsonb("links").notNull().default([]),
    employmentStatus: text("employment_status"),
    currentEmployer: text("current_employer"),
    jobTitle: text("job_title"),
    jobType: text("job_type"),
    industry: text("industry"),
    location: text("location"),
    linkedinUrl: text("linkedin_url"),
    highlights: text("highlights"),
    mentoringAvailability: text("mentoring_availability").notNull().default("not_available"),
    fieldVisibility: jsonb("field_visibility").notNull().default({}),
    cvDocumentId: uuid("cv_document_id").references(() => documents.id),
    completeness: integer("completeness").notNull().default(0),
    ...timestamps,
  },
  (table) => [
    index("alumni_profiles_department_idx").on(table.department),
    index("alumni_profiles_faculty_idx").on(table.faculty),
    index("alumni_profiles_completeness_idx").on(table.completeness),
  ],
)

export const profileDocuments = pgTable(
  "profile_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    documentId: uuid("document_id")
      .notNull()
      .unique()
      .references(() => documents.id),
    kind: text("kind").notNull(),
    ...timestamps,
  },
  (table) => [index("profile_documents_account_idx").on(table.accountId)],
)

export const organisationDocuments = pgTable("organisation_documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  documentId: uuid("document_id")
    .notNull()
    .unique()
    .references(() => documents.id),
  kind: text("kind").notNull(),
  ...timestamps,
})

export const opportunities = pgTable(
  "opportunities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id").references(() => organisations.id),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => accounts.id),
    centreOwned: boolean("centre_owned").notNull().default(false),
    categorySlug: text("category_slug").notNull(),
    listingType: text("listing_type").notNull().default("employment"),
    imageStatus: text("image_status").notNull().default("none"),
    imageUpdatedAt: timestamp("image_updated_at", { withTimezone: true }),
    externalApplyUrl: text("external_apply_url"),
    title: text("title").notNull(),
    description: text("description").notNull(),
    requirements: text("requirements").notNull(),
    qualifications: text("qualifications").notNull(),
    location: text("location").notNull(),
    applicationInstructions: text("application_instructions").notNull(),
    salaryText: text("salary_text"),
    deadline: timestamp("deadline", { withTimezone: true }).notNull(),
    eligibility: jsonb("eligibility").notNull().default({}),
    status: text("status").notNull(),
    rejectionReason: text("rejection_reason"),
    seasonId: uuid("season_id"),
    ...timestamps,
  },
  (table) => [
    index("opportunities_status_idx").on(table.status),
    index("opportunities_category_idx").on(table.categorySlug),
    index("opportunities_deadline_idx").on(table.deadline),
    index("opportunities_organisation_idx").on(table.organisationId),
  ],
)

export const opportunityQuestions = pgTable("opportunity_questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  prompt: text("prompt").notNull(),
  questionType: text("question_type").notNull(),
  options: jsonb("options").notNull().default([]),
  required: boolean("required").notNull().default(true),
  ...timestamps,
})

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id),
    applicantAccountId: uuid("applicant_account_id")
      .notNull()
      .references(() => accounts.id),
    status: text("status").notNull(),
    snapshot: jsonb("snapshot").notNull(),
    internalNote: text("internal_note"),
    centreNote: text("centre_note"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("applications_opportunity_idx").on(table.opportunityId, table.status),
    index("applications_applicant_idx").on(table.applicantAccountId, table.submittedAt),
    index("applications_status_idx").on(table.status, table.submittedAt),
  ],
)

export const applicationAnswers = pgTable(
  "application_answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => opportunityQuestions.id),
    answerText: text("answer_text"),
    documentId: uuid("document_id").references(() => documents.id),
    ...timestamps,
  },
  (table) => [unique("application_answers_question_uidx").on(table.applicationId, table.questionId)],
)

export const applicationEvents = pgTable(
  "application_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    actorAccountId: uuid("actor_account_id")
      .notNull()
      .references(() => accounts.id),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    note: text("note"),
    internal: boolean("internal").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("application_events_application_idx").on(table.applicationId, table.createdAt)],
)

export const interviews = pgTable(
  "interviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(60),
    mode: text("mode").notNull(),
    locationOrLink: text("location_or_link").notNull(),
    instructions: text("instructions").notNull(),
    status: text("status").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => accounts.id),
    ...timestamps,
  },
  (table) => [
    index("interviews_application_idx").on(table.applicationId, table.scheduledAt),
    index("interviews_provider_idx").on(table.createdBy, table.scheduledAt),
  ],
)

export const savedOpportunities = pgTable(
  "saved_opportunities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (table) => [
    unique("saved_opportunities_pair_uidx").on(table.accountId, table.opportunityId),
    index("saved_opportunities_account_idx").on(table.accountId, table.createdAt),
  ],
)

export const recommendations = pgTable(
  "recommendations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    score: integer("score").notNull().default(0),
    reasons: jsonb("reasons").notNull().default([]),
    dismissed: boolean("dismissed").notNull().default(false),
    ...timestamps,
  },
  (table) => [
    unique("recommendations_pair_uidx").on(table.accountId, table.opportunityId),
    index("recommendations_account_idx").on(table.accountId, table.dismissed, table.score),
  ],
)

export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    eventCategory: text("event_category").notNull(),
    emailEnabled: boolean("email_enabled").notNull().default(true),
    inAppEnabled: boolean("in_app_enabled").notNull().default(true),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.accountId, table.eventCategory] })],
)

export const deadlineExceptions = pgTable(
  "deadline_exceptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    opportunityId: uuid("opportunity_id")
      .notNull()
      .references(() => opportunities.id, { onDelete: "cascade" }),
    applicantAccountId: uuid("applicant_account_id").references(() => accounts.id),
    grantedBy: uuid("granted_by")
      .notNull()
      .references(() => accounts.id),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    reason: text("reason").notNull(),
    ...timestamps,
  },
  (table) => [
    index("deadline_exceptions_lookup_idx").on(
      table.opportunityId,
      table.applicantAccountId,
      table.expiresAt,
    ),
  ],
)

export const availabilitySlots = pgTable(
  "availability_slots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    providerAccountId: uuid("provider_account_id")
      .notNull()
      .references(() => accounts.id),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: text("status").notNull(),
    mode: text("mode").notNull().default("in_person"),
    locationOrLink: text("location_or_link"),
    ...timestamps,
  },
  (table) => [
    index("availability_slots_provider_idx").on(table.providerAccountId, table.startsAt),
    index("availability_slots_open_idx").on(table.status, table.startsAt),
  ],
)

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slotId: uuid("slot_id").references(() => availabilitySlots.id),
    requesterAccountId: uuid("requester_account_id").references(() => accounts.id),
    guestEmail: text("guest_email"),
    guestName: text("guest_name"),
    purpose: text("purpose").notNull(),
    details: text("details"),
    preferredDate: date("preferred_date"),
    preferredTime: text("preferred_time"),
    providerAccountId: uuid("provider_account_id").references(() => accounts.id),
    confirmedStartsAt: timestamp("confirmed_starts_at", { withTimezone: true }),
    confirmedEndsAt: timestamp("confirmed_ends_at", { withTimezone: true }),
    mode: text("mode").notNull().default("in_person"),
    locationOrLink: text("location_or_link"),
    status: text("status").notNull(),
    meetingLink: text("meeting_link"),
    staffNote: text("staff_note"),
    ...timestamps,
  },
  (table) => [
    index("bookings_requester_idx").on(table.requesterAccountId, table.createdAt),
    index("bookings_guest_email_idx").on(table.guestEmail),
    index("bookings_provider_idx").on(table.providerAccountId, table.createdAt),
    index("bookings_status_created_idx").on(table.status, table.createdAt),
  ],
)

export const caseNotes = pgTable(
  "case_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subjectAccountId: uuid("subject_account_id")
      .notNull()
      .references(() => accounts.id),
    authorAccountId: uuid("author_account_id")
      .notNull()
      .references(() => accounts.id),
    body: text("body").notNull(),
    ...timestamps,
  },
  (table) => [index("case_notes_subject_idx").on(table.subjectAccountId, table.createdAt)],
)

export const followUpTasks = pgTable(
  "follow_up_tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subjectAccountId: uuid("subject_account_id")
      .notNull()
      .references(() => accounts.id),
    authorAccountId: uuid("author_account_id")
      .notNull()
      .references(() => accounts.id),
    title: text("title").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    status: text("status").notNull(),
    ...timestamps,
  },
  (table) => [index("follow_up_tasks_subject_idx").on(table.subjectAccountId, table.dueAt)],
)

export const atRiskFlags = pgTable(
  "at_risk_flags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subjectAccountId: uuid("subject_account_id")
      .notNull()
      .references(() => accounts.id),
    reasonCategory: text("reason_category").notNull(),
    note: text("note"),
    source: text("source").notNull(),
    active: boolean("active").notNull().default(true),
    createdBy: uuid("created_by").references(() => accounts.id),
    ...timestamps,
  },
  (table) => [index("at_risk_flags_active_idx").on(table.active, table.subjectAccountId)],
)

export const cvs = pgTable(
  "cvs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    template: text("template").notNull(),
    sections: jsonb("sections").notNull().default({}),
    isDefault: boolean("is_default").notNull().default(false),
    pdfDocumentId: uuid("pdf_document_id").references(() => documents.id),
    ...timestamps,
  },
  (table) => [index("cvs_account_idx").on(table.accountId, table.updatedAt)],
)

export const cvClinicCases = pgTable(
  "cv_clinic_cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    cvId: uuid("cv_id").references(() => cvs.id),
    documentId: uuid("document_id").references(() => documents.id),
    note: text("note"),
    status: text("status").notNull(),
    reviewerAccountId: uuid("reviewer_account_id").references(() => accounts.id),
    ...timestamps,
  },
  (table) => [index("cv_clinic_cases_status_idx").on(table.status, table.createdAt)],
)

export const cvClinicEvents = pgTable(
  "cv_clinic_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cvClinicCases.id, { onDelete: "cascade" }),
    actorAccountId: uuid("actor_account_id")
      .notNull()
      .references(() => accounts.id),
    action: text("action").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("cv_clinic_events_case_idx").on(table.caseId, table.createdAt)],
)

export const siwesPlacements = pgTable(
  "siwes_placements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentAccountId: uuid("student_account_id")
      .notNull()
      .references(() => accounts.id),
    organisationName: text("organisation_name").notNull(),
    organisationId: uuid("organisation_id").references(() => organisations.id),
    supervisorName: text("supervisor_name"),
    startsOn: date("starts_on"),
    endsOn: date("ends_on"),
    sessionLabel: text("session_label"),
    status: text("status").notNull(),
    evaluatorAccountId: uuid("evaluator_account_id").references(() => accounts.id),
    remarks: text("remarks"),
    requestDocumentId: uuid("request_document_id").references(() => documents.id),
    placementDocumentId: uuid("placement_document_id").references(() => documents.id),
    reportDocumentId: uuid("report_document_id").references(() => documents.id),
    ...timestamps,
  },
  (table) => [
    index("siwes_placements_student_idx").on(table.studentAccountId, table.createdAt),
    index("siwes_placements_status_idx").on(table.status, table.sessionLabel),
  ],
)

export const siwesLogEntries = pgTable("siwes_log_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  placementId: uuid("placement_id")
    .notNull()
    .references(() => siwesPlacements.id, { onDelete: "cascade" }),
  entryDate: date("entry_date").notNull(),
  activity: text("activity").notNull(),
  ...timestamps,
})

export const siwesMidpoints = pgTable("siwes_midpoints", {
  id: uuid("id").primaryKey().defaultRandom(),
  placementId: uuid("placement_id")
    .notNull()
    .unique()
    .references(() => siwesPlacements.id, { onDelete: "cascade" }),
  studentComment: text("student_comment"),
  reviewerComment: text("reviewer_comment"),
  studentDone: boolean("student_done").notNull().default(false),
  reviewerDone: boolean("reviewer_done").notNull().default(false),
  ...timestamps,
})

export const siwesEvaluations = pgTable("siwes_evaluations", {
  id: uuid("id").primaryKey().defaultRandom(),
  placementId: uuid("placement_id")
    .notNull()
    .unique()
    .references(() => siwesPlacements.id, { onDelete: "cascade" }),
  evaluatorAccountId: uuid("evaluator_account_id").references(() => accounts.id),
  score: integer("score"),
  comments: text("comments").notNull(),
  documentId: uuid("document_id").references(() => documents.id),
  ...timestamps,
})

export const traineeSeasons = pgTable("trainee_seasons", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  eligibility: jsonb("eligibility").notNull().default({}),
  status: text("status").notNull(),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => accounts.id),
  ...timestamps,
})

export const traineeSeasonEmployers = pgTable(
  "trainee_season_employers",
  {
    seasonId: uuid("season_id")
      .notNull()
      .references(() => traineeSeasons.id, { onDelete: "cascade" }),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.seasonId, table.organisationId] })],
)

export const directoryEntries = pgTable("directory_entries", {
  accountId: uuid("account_id")
    .primaryKey()
    .references(() => accounts.id, { onDelete: "cascade" }),
  optedIn: boolean("opted_in").notNull().default(false),
  visibleFields: jsonb("visible_fields")
    .notNull()
    .default(["fullName", "graduationYear", "department"]),
  allowContact: boolean("allow_contact").notNull().default(false),
  mentoringAvailable: boolean("mentoring_available").notNull().default(false),
  hiddenByStaff: boolean("hidden_by_staff").notNull().default(false),
  sector: text("sector"),
  ...timestamps,
})

export const alumniConnections = pgTable(
  "alumni_connections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requesterAccountId: uuid("requester_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    addresseeAccountId: uuid("addressee_account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    message: text("message"),
    ...timestamps,
  },
  (table) => [
    index("alumni_connections_addressee_idx").on(table.addresseeAccountId, table.status),
    index("alumni_connections_requester_idx").on(table.requesterAccountId, table.status),
  ],
)

export const mentorProfiles = pgTable("mentor_profiles", {
  accountId: uuid("account_id")
    .primaryKey()
    .references(() => accounts.id, { onDelete: "cascade" }),
  offering: boolean("offering").notNull().default(false),
  expertise: text("expertise").array().notNull().default([]),
  industry: text("industry"),
  availability: text("availability").notNull().default("not_available"),
  capacity: integer("capacity").notNull().default(3),
  preferredMode: text("preferred_mode").notNull().default("either"),
  bio: text("bio"),
  hiddenByStaff: boolean("hidden_by_staff").notNull().default(false),
  ...timestamps,
})

export const mentoringRequests = pgTable("mentoring_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  mentorAccountId: uuid("mentor_account_id")
    .notNull()
    .references(() => accounts.id),
  requesterAccountId: uuid("requester_account_id")
    .notNull()
    .references(() => accounts.id),
  message: text("message").notNull(),
  goal: text("goal"),
  decisionNote: text("decision_note"),
  status: text("status").notNull(),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  ...timestamps,
})

export const mentoringReports = pgTable("mentoring_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  mentoringRequestId: uuid("mentoring_request_id").references(() => mentoringRequests.id),
  directoryAccountId: uuid("directory_account_id").references(() => accounts.id),
  reporterAccountId: uuid("reporter_account_id")
    .notNull()
    .references(() => accounts.id),
  reason: text("reason").notNull(),
  status: text("status").notNull(),
  ...timestamps,
})

export const outcomeSurveys = pgTable(
  "outcome_surveys",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    wave: text("wave").notNull(),
    opensAt: timestamp("opens_at", { withTimezone: true }).notNull(),
    closesAt: timestamp("closes_at", { withTimezone: true }).notNull(),
    destination: text("destination"),
    organisationName: text("organisation_name"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [unique("outcome_surveys_wave_uidx").on(table.accountId, table.wave)],
)

export const readinessScores = pgTable("readiness_scores", {
  accountId: uuid("account_id")
    .primaryKey()
    .references(() => accounts.id, { onDelete: "cascade" }),
  score: integer("score").notNull(),
  components: jsonb("components").notNull(),
  missingActions: jsonb("missing_actions").notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    location: text("location").notNull(),
    mode: text("mode").notNull().default("in_person"),
    meetingOrRegistrationUrl: text("meeting_or_registration_url"),
    categorySlug: text("category_slug"),
    organiser: text("organiser").notNull(),
    recordingUrl: text("recording_url"),
    summary: text("summary"),
    status: text("status").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => accounts.id),
    ...timestamps,
  },
  (table) => [index("events_status_idx").on(table.status, table.startsAt)],
)

export const resources = pgTable(
  "resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    categorySlug: text("category_slug"),
    kind: text("kind").notNull().default("document"),
    thumbnailUrl: text("thumbnail_url"),
    duration: text("duration"),
    speaker: text("speaker"),
    externalUrl: text("external_url"),
    documentId: uuid("document_id").references(() => documents.id),
    downloadCount: integer("download_count").notNull().default(0),
    status: text("status").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => accounts.id),
    ...timestamps,
  },
  (table) => [index("resources_status_idx").on(table.status, table.createdAt)],
)

export const eventImages = pgTable(
  "event_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    alt: text("alt"),
    status: text("status").notNull().default("processing"),
    ...timestamps,
  },
  (table) => [index("event_images_event_idx").on(table.eventId, table.position)],
)

export const contentPages = pgTable("content_pages", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  status: text("status").notNull(),
  updatedBy: uuid("updated_by").references(() => accounts.id),
  ...timestamps,
})

export const announcements = pgTable(
  "announcements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    audience: text("audience").notNull(),
    linkUrl: text("link_url"),
    status: text("status").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => accounts.id),
    ...timestamps,
  },
  (table) => [index("announcements_status_idx").on(table.status, table.audience)],
)

export const overlayConfig = pgTable("overlay_config", {
  id: text("id").primaryKey().default("school"),
  payload: jsonb("payload").notNull().default({}),
  draft: jsonb("draft"),
  publishedVersion: integer("published_version").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by").references(() => accounts.id),
})

export const overlayVersions = pgTable("overlay_versions", {
  id: uuid("id").primaryKey().defaultRandom(),
  version: integer("version").notNull().unique(),
  payload: jsonb("payload").notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  publishedBy: uuid("published_by").references(() => accounts.id),
})

export const brandAssets = pgTable("brand_assets", {
  id: text("id").primaryKey(),
  objectKey: text("object_key").notNull(),
  contentType: text("content_type").notNull(),
  byteSize: integer("byte_size").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by").references(() => accounts.id),
})

export const statusLabels = pgTable("status_labels", {
  statusKey: text("status_key").primaryKey(),
  label: text("label").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const privacyRequests = pgTable(
  "privacy_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    kind: text("kind").notNull(),
    details: text("details"),
    status: text("status").notNull(),
    outcome: text("outcome"),
    handledBy: uuid("handled_by").references(() => accounts.id),
    ...timestamps,
  },
  (table) => [index("privacy_requests_status_idx").on(table.status, table.createdAt)],
)

export const passwordSetupTokens = pgTable("password_setup_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const supportEnquiries = pgTable(
  "support_enquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    status: text("status").notNull(),
    accountId: uuid("account_id").references(() => accounts.id),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    closedBy: uuid("closed_by").references(() => accounts.id),
    ...timestamps,
  },
  (table) => [index("support_enquiries_status_idx").on(table.status, table.createdAt)],
)

export const emailTemplateOverrides = pgTable("email_template_overrides", {
  id: text("id").primaryKey(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by").references(() => accounts.id),
})

export const notificationEventOverrides = pgTable("notification_event_overrides", {
  eventType: text("event_type").primaryKey(),
  portalEnabled: boolean("portal_enabled").notNull(),
  emailEnabled: boolean("email_enabled").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by").references(() => accounts.id),
})

export const databaseBackups = pgTable(
  "database_backups",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    status: text("status").notNull(),
    objectKey: text("object_key"),
    byteSize: integer("byte_size"),
    error: text("error"),
    triggeredBy: uuid("triggered_by").references(() => accounts.id),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index("database_backups_started_idx").on(table.startedAt)],
)

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    status: text("status").notNull(),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
    confirmTokenHash: text("confirm_token_hash").unique(),
    confirmExpiresAt: timestamp("confirm_expires_at", { withTimezone: true }),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    unsubscribeTokenHash: text("unsubscribe_token_hash").unique(),
    ...timestamps,
  },
  (table) => [index("newsletter_subscribers_status_idx").on(table.status)],
)

export const supportEnquiryMessages = pgTable(
  "support_enquiry_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    enquiryId: uuid("enquiry_id")
      .notNull()
      .references(() => supportEnquiries.id, { onDelete: "cascade" }),
    authorAccountId: uuid("author_account_id").references(() => accounts.id),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("support_enquiry_messages_enquiry_idx").on(table.enquiryId, table.createdAt)],
)

export const newsletterIssues = pgTable(
  "newsletter_issues",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    status: text("status").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    recipientCount: integer("recipient_count").notNull().default(0),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => accounts.id),
    ...timestamps,
  },
  (table) => [index("newsletter_issues_status_idx").on(table.status, table.createdAt)],
)

export const successStories = pgTable(
  "success_stories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    alumniAccountId: uuid("alumni_account_id").references(() => accounts.id),
    quote: text("quote").notNull(),
    attribution: text("attribution").notNull(),
    consent: boolean("consent").notNull().default(false),
    status: text("status").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => accounts.id),
    ...timestamps,
  },
  (table) => [index("success_stories_status_idx").on(table.status, table.createdAt)],
)

export const schema = {
  user: users,
  session: sessions,
  account: authAccounts,
  verification: verifications,
  rateLimit: rateLimits,
  users,
  sessions,
  authAccounts,
  verifications,
  rateLimits,
  accounts,
  loginLockouts,
  settings,
  categories,
  rolePermissions,
  documents,
  auditLogs,
  notifications,
  notificationJobs,
  organisations,
  employerProfiles,
  verificationLists,
  verificationListRows,
  verificationCases,
  staffInvitations,
  importJobs,
  studentProfiles,
  alumniProfiles,
  profileDocuments,
  organisationDocuments,
  opportunities,
  opportunityQuestions,
  applications,
  applicationAnswers,
  applicationEvents,
  interviews,
  deadlineExceptions,
  savedOpportunities,
  recommendations,
  notificationPreferences,
  availabilitySlots,
  bookings,
  caseNotes,
  followUpTasks,
  atRiskFlags,
  cvs,
  cvClinicCases,
  cvClinicEvents,
  siwesPlacements,
  siwesLogEntries,
  siwesMidpoints,
  siwesEvaluations,
  traineeSeasons,
  traineeSeasonEmployers,
  directoryEntries,
  alumniConnections,
  mentorProfiles,
  mentoringRequests,
  mentoringReports,
  outcomeSurveys,
  readinessScores,
  events,
  eventImages,
  resources,
  contentPages,
  announcements,
  overlayConfig,
  overlayVersions,
  brandAssets,
  statusLabels,
  privacyRequests,
  passwordSetupTokens,
  emailOtpDispatches,
  e2eOtpCaptures,
  newsletterSubscribers,
  supportEnquiries,
  supportEnquiryMessages,
  newsletterIssues,
  successStories,
  emailTemplateOverrides,
  notificationEventOverrides,
  databaseBackups,
}
