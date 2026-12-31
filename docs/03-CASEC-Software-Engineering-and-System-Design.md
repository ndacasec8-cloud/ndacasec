# CASEC Career Services Platform
## Document 3 of 3 — Software Engineering and System Design

| Field | Value |
|---|---|
| Document ID | CASEC-SE-003 |
| Title | Software Engineering and System Design |
| Version | 1.0 |
| Status | Agreed design for the rewrite |
| Date | 31 December 2026 |
| Companion documents | 01 Requirements Specification; 02 Workflows and Processes |

This document specifies how the platform is structured, secured, stored, deployed, customised, tested, and maintained. It implements Documents 01 and 02.

---

## 1. Design goals

1. One school, one website, one codebase copy, one hosting project.
2. Core product code stays shared. School identity lives in an overlay.
3. The browser talks only to the Next.js application.
4. Authorisation is enforced on the server.
5. Files are private.
6. The stack stays small: Railway, Postgres, R2, Better Auth, Resend.
7. Settings change verification and listing approval without a code change.
8. Later additions such as SSO or NDA sync can attach at defined integration points.

## 2. System context

```text
[Browser]
    | HTTPS
    v
[School domain + TLS]
    v
[Railway: Next.js application]
    | private network          | HTTPS
    v                          v
[Railway Postgres]      [Cloudflare R2 private bucket]
                               |
                               v
                        [Resend email API]
```

External actors are public visitors, students, alumni, employers, counsellors, CASEC administrators, system administrators, and school IT.

The application is the only component that holds database credentials, R2 keys, and the email API key.

## 3. Technology stack

| Layer | Choice | Responsibility |
|---|---|---|
| Application | Next.js App Router, React, TypeScript | Pages, server actions or route handlers, authorisation, rendering |
| Styling | Tailwind CSS and theme tokens | Overlay-driven brand |
| Authentication | Better Auth | Email/password, sessions, email verification, password reset |
| Database | Railway Postgres | Records, sessions, settings, audit |
| Files | Cloudflare R2, private bucket | CVs, CAC packs, SIWES files, resources |
| Email | Resend | Verification, notices, reminders |
| Hosting | Railway | Application runtime, Postgres, custom domain, TLS |
| Background work | Database-backed job table, with a worker process in the same Railway project | Email send, expiry marking, alerts, score recalculation, survey opening |

Supabase and Vercel are not part of this design.

## 4. Architectural style

The application is a modular monolith.

- One deployable Next.js service per school.
- One Postgres database per school.
- Modules share the same process, session, and transaction boundary.
- UI, application services, and persistence are separated.
- School overlay is data and configuration, not a second application.

Request path:

1. HTTPS request arrives at the school domain.
2. Next.js resolves the session from a secure HTTP-only cookie.
3. Route or server action checks role, permission, account status, and module flags.
4. Application service validates input and applies business rules.
5. Persistence layer reads or writes Postgres.
6. File operations use signed R2 URLs issued by the server.
7. Side effects that can wait, such as email, are written to the job table in the same transaction as the business change.

The current CASEC pattern of browser-to-database access with a public anonymous key is not used.

## 5. Repository and overlay model

### 5.1 Template repository

```text
/
  app/                      Next.js routes and layouts
  modules/                  Career modules
  server/
    auth/
    db/
    services/
    jobs/
    files/
    email/
  ui/                       Shared components
  school/
    school.config.ts
    theme.ts
    content/
    public/brand/
  db/
    migrations/
    seed/
  docs/                     These three documents, copied with the template
```

### 5.2 What stays in core

Authentication, roles, schema, APIs, jobs, applications, counselling, SIWES, CV tools, admin, audit, file flow, UI kit, notification templates structure.

### 5.3 What lives in the overlay

- School and centre name, domain, support email
- Logo, favicon, colours, fonts
- Public copy, contact details, legal links
- Navigation items and labels
- Module on/off
- Departments, levels, grading scale, role labels
- Dashboard labels and empty states
- Auth-screen copy
- Email sender name and footer
- Homepage section order, optional custom CSS, dark-mode default

Core pages read overlay values. They do not contain a school name, campus colour, or department list.

### 5.4 Upgrade rule

Each school repository keeps a remote to the platform template. Core updates are pulled from that remote. Overlay files remain local. If a school needs a behaviour change, the change is made in core or in a setting, then released to school copies.

## 6. Module map

| Module | Always on | Notes |
|---|---|---|
| Identity and access | Yes | Accounts, sessions, roles, verification setting |
| Profiles | Yes | Student and alumni profiles |
| Employers | Yes | Registration, CAC review, organisation profile |
| Opportunities | Yes | Listings, approval modes, expiry, search |
| Applications and recruitment | Yes | Apply, statuses, interviews |
| Saved jobs and recommendations | Yes | Alerts and matching |
| Notifications | Yes | In-app and email |
| Counselling | Default on | Slots, bookings, reminders |
| Case notes | Default on | Private staff notes and at-risk flags |
| CV builder | Default on | Structured CV and PDF export |
| CV clinic | Default on | Staff review |
| SIWES / IT | Configurable | Full lifecycle |
| Trainee seasons | Configurable | Seasonal eligibility |
| Alumni directory and mentoring | Configurable | Live records |
| Outcomes | Configurable | 6-month and 12-month surveys |
| Readiness | Configurable | Student and department scores |
| Events listing | Default on | No registration in this release |
| Resources and CMS | Yes | Guidance content and announcements |
| Reports | Yes | Dashboard, CSV, PDF |
| Audit and privacy | Yes | Trail, consent, export |
| Administration | Yes | Users, settings, queues |

A module that is off is hidden in navigation and refused by the server.

## 7. Runtime configuration

Environment secrets, stored only in Railway:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `APP_URL`
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
- `RESEND_API_KEY`, `EMAIL_FROM`

School overlay and database settings hold non-secret product configuration, including the settings in Document 01 section 7.

Database settings are the live source for switches that administrators change in the portal. Overlay files are the source for brand and campus identity at deploy time, and administrators may also edit those values through the customiser if the school enables that screen. Either path must write through one configuration service so pages never read two conflicting sources.

## 8. Data design

### 8.1 Principles

- Postgres is the system of record.
- Primary keys are UUIDs.
- Every mutable business table has `created_at` and `updated_at`.
- Soft operational status is used where history matters. Hard delete is reserved for drafts and privacy disposal rules.
- Application rows store snapshots.
- Audit rows are append-only.
- File tables store object keys, not public URLs.

### 8.2 Principal entities

| Entity | Purpose | Key relationships |
|---|---|---|
| `users` | Better Auth identity, email, password hash, email verified | 1–1 `accounts` profile |
| `sessions` | Server sessions | Many per user |
| `accounts` | Portal person: role, status, names, email | Belongs to one role |
| `student_profiles` | Academic and career profile | 1–1 student or alumni account |
| `alumni_profiles` | Graduation and directory preferences | 1–1 alumni account |
| `organisations` | Employer organisation | 1–many employer users |
| `employer_profiles` | Organisation details and approval status | 1–1 organisation |
| `verification_lists` | Imported student or alumni rows | Used by matching |
| `verification_cases` | Pending review and evidence | Belongs to account |
| `documents` | Object key, type, owner, purpose, checksum | Linked to owner record |
| `opportunities` | Listings and status | Belong to organisation or centre |
| `opportunity_questions` | Custom apply questions | Belong to opportunity |
| `applications` | Submission, snapshot, status | Applicant + opportunity, unique active pair |
| `application_answers` | Answers and file refs | Belong to application |
| `application_events` | Status history | Belong to application |
| `interviews` | Schedule and mode | Belong to application |
| `saved_opportunities` | Saved jobs | User + opportunity |
| `recommendations` | Generated matches and dismissals | User + opportunity |
| `availability_slots` | Counselling or mentoring times | Provider account |
| `bookings` | Counselling appointments | User + slot |
| `case_notes` | Private notes and tasks | Staff author + subject user |
| `at_risk_flags` | Manual and automatic flags | Subject user |
| `cvs` | Structured CV documents | Owner user |
| `cv_clinic_cases` | Review submissions | Owner + reviewer |
| `siwes_placements` | Lifecycle record | Student |
| `siwes_log_entries` | Logbook | Placement |
| `siwes_evaluations` | Employer or CASEC evaluation | Placement |
| `trainee_seasons` | Season window and rules | Many opportunities |
| `mentoring_requests` | Alumni mentoring | Requester + mentor |
| `outcome_surveys` | 6-month and 12-month responses | Alumni |
| `events` | Event listings | Centre-owned |
| `resources` | Files and links | Centre-owned |
| `content_pages` | CMS pages and announcements | Centre-owned |
| `notifications` | In-portal notices | Recipient user |
| `notification_jobs` | Email queue and idempotency key | Event + recipient |
| `settings` | Live product switches | School singleton |
| `categories` | Opportunity and resource classifications | School lists |
| `audit_logs` | Append-only activity | Actor + entity |
| `privacy_requests` | Access, correction, deletion | User |
| `import_jobs` | CSV import history | Administrator |

### 8.3 Integrity rules

- Unique email on `users`.
- Unique matric number among active student and alumni accounts.
- Unique CAC number among organisations, allowing a rejected organisation to be corrected under admin control.
- Unique active application per applicant and opportunity.
- Opportunity deadline required.
- Foreign keys from applications to applicant and opportunity.
- Check constraints for status values listed in Document 02 section 15.
- Slot booking uses a uniqueness or exclusion rule so one slot cannot hold two active bookings.

### 8.4 Indexing

Indexes are required for:

- Opportunities by status, category, deadline, organisation, location
- Applications by opportunity, applicant, status, submitted time
- Accounts by role, status, email
- Profiles by department and matric number
- Notifications by recipient and unread
- Audit by time, actor, entity
- Sessions by expiry

Search uses Postgres full-text or trigram indexes on opportunity title, organisation name, and description. A separate search engine is not required for campus scale.

## 9. Authentication and session design

Better Auth provides email and password authentication.

- Passwords are hashed with the library's recognised algorithm, configured to a current password-hashing scheme such as Argon2id or bcrypt.
- Email verification and password reset use single-use, expiring tokens.
- Sessions are stored server-side and referenced by HTTP-only, Secure, SameSite cookies.
- Role and account status are read from the database on each restricted request.
- Logout deletes or invalidates the session.
- Password change and reset invalidate other sessions.
- Login, reset, and verification endpoints are rate-limited.
- Staff invitation tokens are single-use and expiring.

The application shall not trust a client-writable role cookie.

## 10. Authorisation design

Authorisation is permission-based, with roles as named permission sets.

| Role | Representative permissions |
|---|---|
| Student | `profile.self`, `opportunity.read_open`, `application.self`, `booking.self`, `siwes.self`, `cv.self`, `clinic.self` |
| Alumni | Student career permissions, plus `directory.self`, `mentoring.self`, `outcome.self` |
| Employer | `organisation.self`, `opportunity.own`, `application.own_opportunity`, `interview.own`, `siwes.evaluate_assigned` |
| Counsellor | `booking.manage`, `case_note.write`, `at_risk.manage`, `clinic.review` |
| CASEC Administrator | Centre operations, approvals, reports, content, interventions |
| System Administrator | Settings, roles, permissions, categories, overlay administration |

Rules:

1. Deny by default.
2. Check permission, then check record ownership or organisation scope.
3. Apply account-status and module gates before the business action.
4. Return the same refusal for missing and forbidden private records where disclosure itself would leak existence of sensitive data.
5. Log denied administrative attempts that indicate abuse.

## 11. Application services

Each module exposes services used by routes and jobs. Services own validation and business rules. Routes do not contain SQL.

Representative services:

- `AuthService`
- `AccountService`
- `VerificationService`
- `ProfileService`
- `EmployerService`
- `OpportunityService`
- `ApplicationService`
- `InterviewService`
- `RecommendationService`
- `NotificationService`
- `CounsellingService`
- `CaseNoteService`
- `CvService`
- `ClinicService`
- `SiwesService`
- `SeasonService`
- `AlumniService`
- `OutcomeService`
- `ReadinessService`
- `ContentService`
- `ReportService`
- `DocumentService`
- `AuditService`
- `SettingsService`
- `ImportService`

A service method that changes important state writes the business row, the history row, the audit row, and the notification job in one transaction where those records must stay consistent.

## 12. Interface design

### 12.1 Browser interface

The product has four surface types:

- Public site
- Role dashboards
- Work queues for staff and employers
- System settings and overlay customiser

Routes are grouped by audience: public, student, alumni, employer, counsellor, admin, system. Layouts load only after the server session is known.

Forms use labelled fields, inline validation, and clear submit states. Lists use search, filters, sort, and pagination.

### 12.2 HTTP interface

Browser calls use same-origin application endpoints. There is no public anonymous database API.

Endpoint groups:

- `/api/auth/*` Better Auth
- `/api/profile`
- `/api/employers`
- `/api/opportunities`
- `/api/applications`
- `/api/interviews`
- `/api/bookings`
- `/api/siwes`
- `/api/cv`
- `/api/alumni`
- `/api/admin/*`
- `/api/files/sign-upload` and `/api/files/sign-download`
- `/api/reports`

All mutating endpoints require a valid session, CSRF protection, permission, and schema validation.

### 12.3 File upload sequence

1. Client asks the server for an upload grant, sending file name, type, size, and purpose.
2. Server checks permission, type, and size.
3. Server returns a short-lived R2 upload URL and a document identifier.
4. Client uploads directly to R2.
5. Client confirms completion.
6. Server verifies the object exists and stores the document record.

Download uses the reverse: permission check, then a short-lived GET URL.

## 13. File storage design

- One private R2 bucket per school.
- Object keys follow `purpose/ownerId/documentId/filename`.
- Bucket public access is off.
- Allowed career documents: PDF and DOCX.
- Allowed images: JPEG, PNG, WebP.
- Maximum size is a setting, with a default of 10 MB for documents and 2 MB for images.
- Content type is checked from declared type and file signature.
- Executables, archives, and HTML uploads are rejected.
- Document records store owner, purpose, related entity, size, type, and checksum.

## 14. Notification and job design

The job table stores:

- job type
- payload
- idempotency key
- status
- attempt count
- next run time
- last error

Job types include send email, mark expired opportunities, send deadline alerts, send booking reminders, open outcome surveys, recalculate readiness, and process import files.

Email sending is asynchronous. A slow email provider does not block apply, booking, or approval.

Idempotency keys follow `eventType:entityId:recipientId:eventVersion`. A second insert with the same key is ignored.

Email templates receive overlay brand values and a deep link to the related record.

## 15. Recommendation and readiness design

### 15.1 Recommendations

The matcher scores open eligible opportunities against:

- department or programme
- skills overlap
- career interests
- category preference from saved or applied history
- location if the profile stores a preference

The score is stored with a short reason list. Dismissals are stored and excluded. Applied and expired listings are excluded. The matcher runs when the profile changes and on a periodic job.

### 15.2 Readiness

Each component produces a 0–100 value. The school setting stores weights. Default components:

- profile completeness
- default CV present
- SIWES progress, if the student is in a SIWES cohort
- application activity in the current period
- counselling or clinic engagement if those modules are on

Department score is the mean of student scores in that department. The formula is shown in staff settings.

## 16. Reporting design

Reports query source tables or maintained summary queries. Dashboard numbers use the same filters and definitions as reports.

Exports:

- CSV for operational lists
- PDF for formatted summaries

Large exports run as jobs and produce a private download. Report generation is audited.

Charts are used on the dashboard and report screens. Tables remain available so figures can be checked without relying on colour.

## 17. Customisation engine

At request time the configuration service loads:

1. Overlay identity and theme
2. Database settings and module flags
3. Campus lists

The root layout applies theme tokens, school name, logo, and navigation. Pages ask the module registry whether a feature is enabled.

Dark mode, homepage section order, and custom CSS are overlay or settings values. Custom CSS is stored as a sanitised snippet and cannot override security-related browser controls.

## 18. Security design

### 18.1 Controls

| Threat | Control |
|---|---|
| Stolen password | Hashing, rate limit, lockout, reset by email |
| Session theft | HTTP-only Secure cookies, expiry, logout invalidation |
| Broken access control | Server permission and ownership checks |
| SQL injection | Parameterised queries |
| XSS | Output encoding, sanitised CMS and CSS, content security policy |
| CSRF | SameSite cookies and CSRF tokens on mutations |
| Public file leakage | Private bucket and signed URLs |
| Secret leakage | Environment secrets, no secrets in client bundles or logs |
| Malicious upload | Type, size, and signature checks |
| Automated abuse | Rate limits on auth and public forms |

### 18.2 Logging

Application logs include request identifier, actor identifier, route, and error class. They exclude passwords, tokens, and file contents.

Security events also go to `audit_logs`: sign-in failure bursts, role changes, verification decisions, document access, settings changes.

### 18.3 Headers

Production responses send HTTPS redirect, HSTS, content security policy, frame denial, and content-type sniffing protection.

## 19. Privacy design

- Privacy notice and consent are stored with time and notice version.
- Purpose limitation is enforced by role views: employers see applicant data only through applications to their listings.
- Directory visibility is opt-in and field-limited.
- Case notes are a separate permission.
- Data export gathers the requester's profile, applications, bookings, CVs, SIWES records, and notifications.
- Deletion deactivates the account and anonymises personal fields where retention allows. Audit and legally required application history remain with identifiers removed or restricted.
- Access to sensitive documents is written to the audit trail.

## 20. Performance design

- Public opportunity, event, and resource lists are cacheable for a short period and invalidated on publish or expiry.
- List endpoints are paginated.
- Dashboard counts use indexed aggregate queries.
- Images used for brand and public pages are compressed.
- Recommendation and report generation do not block page render when they can be precomputed.
- The 3-second page and 2-second search targets in Document 01 are measured on the school's production-like environment.

## 21. Availability, backup, and recovery

- Railway runs the application as an always-on service for production.
- Health endpoint checks process start and database connectivity.
- Postgres backups run at least daily and are access-controlled.
- R2 provides durable object storage. Restore procedure confirms that document keys in the restored database still resolve.
- Restore is tested before first production launch and periodically after that.
- Operating recovery target until the school signs a tighter figure: last daily backup, service restored within one business day.

## 22. Deployment design

### 22.1 Environments

Each school has development, testing, and production as separate Railway environments or projects. Production secrets are distinct.

### 22.2 First deploy

Follow Document 02 section 13.

Domain steps:

1. Add the custom domain to the Railway service.
2. Create the required CNAME and verification records.
3. If the school uses Cloudflare DNS in front of Railway, set SSL mode to Full.
4. Wait for automatic certificate issue.
5. Confirm HTTPS on the school domain.

### 22.3 Release

1. Run automated tests.
2. Apply migrations.
3. Deploy the application.
4. Run smoke checks: public home, sign-in, opportunity list, file download permission.
5. Monitor errors after release.

Migrations are forward-only and reviewed. Destructive data changes require a backup immediately before release.

## 23. Observability

- Railway metrics for CPU, memory, and restarts
- Application error logs
- Job failure queue
- Health checks
- Audit trail for staff investigation
- Backup success checks

Alerts go to school IT and the platform maintainer for health-check failure, repeated job failure, and backup failure.

## 24. Testing strategy

| Level | What is proved |
|---|---|
| Unit | Business rules, validators, status transitions, recommendation filters, readiness formula |
| Integration | Services against Postgres: uniqueness, transactions, permission queries |
| Authorisation | Each role denied outside its matrix, including cross-organisation application reads |
| File | Invalid type rejected; unauthorised signed URL refused |
| Workflow | Document 02 acceptance scenarios |
| Interface | Core screens on desktop and mobile widths; keyboard use of main forms |
| Performance | Page and search targets on the agreed environment |
| Restore | Documented backup restore |

Security tests include direct object access, role change by the user, expired session, and public access to profile or CV records.

A school is not accepted for production until the acceptance table in Document 01 is passed.

## 25. Data migration design

Import templates:

- students: matric number, name, department, level, email if known
- alumni: matric number, name, graduation year, department, email if known
- employers: organisation, CAC number, official email, contact person
- opportunities: title, organisation, category, deadline, description

Each import writes an `import_jobs` row and row errors. Imported people receive an invitation to set a password. Application history is imported only when identifiers can be matched cleanly.

## 26. Maintainability and coding rules

- TypeScript throughout application code.
- Server-only modules for database, secrets, and file signing.
- One service owns each business transaction.
- Shared validation schemas for client and server.
- No school literals in core modules.
- Structured logs.
- Documented environment variables.
- These three documents stay with the template and are updated when requirements or design change.

## 27. Deferred integration points

The design leaves adapters, not implementations, for:

- Institutional SSO
- NDA or school student-information sync
- SMS

CSV import remains the institutional data path for this release. Adding an adapter later must not change core opportunity, application, or profile rules.

## 28. Implementation sequence

Build in this order so later modules sit on a secure kernel:

1. Template, overlay, theme, Railway, Postgres, Better Auth, R2, Resend
2. Roles, sessions, settings, audit, private files
3. Profiles, employer approval, opportunities, applications
4. Notifications, search, saved jobs, recommendations
5. Counselling, case notes, CV builder, CV clinic
6. SIWES, trainee seasons, alumni directory, mentoring, outcomes, readiness
7. Reports, CMS, customiser, import
8. School overlay for the first CASEC deploy, migration if files exist, acceptance, production release

## 29. Design traceability

| Document 01 area | Design sections |
|---|---|
| Accounts, roles, verification | 9, 10, 8.2 |
| Opportunities, applications, recruitment | 8, 11, 14 |
| Files and privacy | 12.3, 13, 19 |
| Notifications | 14 |
| Customisation and per-school delivery | 5, 17, 22 |
| Non-functional security, performance, backup | 18, 20, 21, 23 |
| Workflows in Document 02 | 11, 14, 24 |

## 30. Risks and design responses

| Risk | Response |
|---|---|
| School copies drift by editing core pages | Overlay rule and template remote |
| Pending verification blocks a whole cohort | Import tools, pending queue, and the setting that can turn verification off |
| Email provider delay | Queue and retry; on-screen confirmation does not wait for email |
| File link sharing | Short-lived URLs and permission check at issue time |
| Report numbers disagree with lists | Shared query definitions for dashboard and reports |
| Restore never tested | Restore is an acceptance item |

This design is sufficient to implement the requirements in Document 01 and the processes in Document 02.
