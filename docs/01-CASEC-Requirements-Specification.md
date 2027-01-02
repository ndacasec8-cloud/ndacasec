# CASEC Career Services Platform
## Document 1 of 3 — Requirements Specification

| Field | Value |
|---|---|
| Document ID | CASEC-RQ-001 |
| Title | Requirements Specification |
| Version | 1.0 |
| Status | Agreed product specification for the rewrite |
| Date | 31 December 2026 |
| Companion documents | 02 Workflows and Processes; 03 Software Engineering and System Design |
| Product | CASEC career services portal, delivered as a per-school template |

This document is the full product requirement set for the rewrite. It covers identity, career operations, selected career-centre features, selected differentiators, non-functional quality, business rules, and acceptance. Documents 02 and 03 describe how those requirements behave over time and how the system is built.

---

## 1. Purpose

CASEC (Career and Employability Centre) needs a production career portal that a school can operate for students, graduates, alumni, employers, counsellors, and administrators.

The rewrite replaces the current CASEC application with a secure, customisable platform. Each school receives its own website, its own copy of the codebase, and its own hosting. The same product core serves every school. School identity, branding, campus language, and module switches live in a school overlay.

This specification is the source of truth for what the platform shall do.

## 2. Scope

### 2.1 In scope

The platform shall provide:

- Public discovery of opportunities, events, resources, and centre information
- Account registration, email verification, login, logout, password recovery, and account lifecycle
- Role-based access for students, alumni, employers, counsellors, CASEC administrators, and system administrators
- Optional student verification with CSV import, matric and name matching, document review, and pending-account gates
- Student and alumni professional profiles, document packs, and profile completeness
- Employer registration with CAC documents and CASEC review
- Career opportunity publication, configurable listing approval, search, expiry, and withdrawal
- Applications, recruitment, interview scheduling, and status history
- Saved jobs, deadline alerts, and job recommendations
- Counselling slot calendar, bookings, reminders, case notes, and at-risk flags
- Career resources, videos, announcements, and informational content
- Event listings without registration, waitlist, or check-in
- A real CV builder and a staff-reviewed CV clinic
- Full SIWES / industrial training lifecycle
- Graduate-trainee seasons
- Department readiness scores
- Six-month and twelve-month outcome tracking
- Live alumni directory and mentoring
- In-app and email notifications
- Administrative dashboard, analytics, and CSV/PDF reports
- Private document storage, NDPA consent, audit trail, and administrator configuration
- Per-school UI and content customisation
- CSV data migration when source files exist

### 2.2 Out of scope for this release

The following remain outside this release. The architecture in Document 03 keeps later addition possible.

- Single sign-on and NDA or other institutional identity login
- Live integration with NDA student, identity, or graduation systems
- SMS and phone one-time passwords
- WhatsApp alerts
- Event registration, waitlist, and check-in
- Public employer badges and student reviews of employers
- Low-data installable progressive web app as a distinct product
- Alumni referral lane for posting openings
- Multi-tenant shared hosting of several schools on one deploy

### 2.3 Delivery model

Each school:

- Receives a duplicated copy of the platform codebase
- Runs that copy on its own Railway project with its own Postgres database
- Stores files in its own private Cloudflare R2 bucket
- Uses its own domain, SSL certificate, and email sender identity

The product is a template plus a school overlay. Core pages, APIs, schema, and security stay shared. School-specific names, colours, copy, departments, and module flags do not live in core page code.

## 3. Definitions

| Term | Meaning |
|---|---|
| CASEC | The career and employability centre operating the portal for a school |
| School | The institution that owns one portal copy |
| Student | A currently registered learner of the school |
| Alumni | A verified graduate. Alumni keep career access. Student-only actions close after conversion |
| Employer | An organisation or recruiter approved, or awaiting approval, to use the portal |
| Counsellor | CASEC staff who deliver appointments, case notes, and CV clinic review |
| CASEC Administrator | Centre staff who manage users, employers, opportunities, applications, content, and reports |
| System Administrator | Technical staff who manage roles, permissions, system settings, and operational configuration |
| Opportunity | A published or pending career opening: job, internship, graduate programme, trainee place, or other approved category |
| Application | A student's or alumnus's submission to one opportunity |
| SIWES / IT | Industrial training placement, including request, placement, logbook, review, and evaluation |
| Trainee season | A time-bounded recruitment window, typically bank, telco, or FMCG graduate-trainee hiring |
| Readiness score | A department-level employability indicator derived from profile, CV, SIWES, engagement, and applications |
| Overlay | School-owned configuration, theme, content, and assets |
| Pending gate | Restricted access while verification or approval is incomplete |
| Signed URL | A short-lived private link used to view or download a stored file |

## 4. Stakeholders and user classes

| User class | Primary goals |
|---|---|
| Public visitor | Discover the centre, browse public opportunities, events, and resources, and start registration |
| Student | Build a profile, find and apply for opportunities, book counselling, complete SIWES, track outcomes |
| Alumni | Maintain a graduate profile, apply, appear in the directory if they opt in, offer or receive mentoring, report outcomes |
| Employer | Register the organisation, publish opportunities after approval, review applicants, schedule interviews, evaluate SIWES students |
| Counsellor | Manage availability, run appointments, keep case notes, flag at-risk students, review CVs |
| CASEC Administrator | Operate the centre: verification, approvals, content, monitoring, reports, interventions |
| System Administrator | Configure the portal, roles, permissions, categories, and technical settings |
| School IT | Deploy, back up, monitor, and restore the school's copy |

A person holds one primary portal role. System Administrator may also grant additional staff permissions where the permission matrix allows it.

## 5. Product perspective

The current CASEC application is a Next.js career portal with student, employer, and admin screens. It already presents jobs, applications, bookings, events, resources, and industrial-training forms. Authorization, file privacy, alumni data, CV tooling, notifications, and reporting are incomplete for production.

The rewrite is a new platform. It keeps the career-centre purpose and the useful current modules, and it implements the agreed product in full.

## 6. Constraints and assumptions

1. Authentication is email and password on the portal. SSO is deferred.
2. Student verification is fully built and optional. A system setting turns it on or off.
3. Opportunity posting is configurable: automatic approval after the employer is verified, or CASEC review of each listing.
4. Communication uses email and in-portal notifications.
5. Each school is isolated. No school reads another school's database or files.
6. Hosting is Railway for the application and Postgres, Cloudflare R2 for files, Better Auth for sessions, and Resend for email.
7. Expected scale is one campus: thousands of users, with room to grow to a large university population on the same architecture.
8. Target availability is 99.5 percent monthly, subject to the approved hosting environment.
9. Personal data handling follows the Nigeria Data Protection Act 2023.
10. If migration files are unavailable, the school starts with an empty operational dataset plus seed configuration.

## 7. System settings that change behaviour

These settings are first-class product requirements. Changing them does not require a code change.

| Setting | Default | Effect when on or set |
|---|---|---|
| Student verification required | Off until the school enables it | Unmatched or unreviewed students remain pending and cannot use gated functions |
| Opportunity approval mode | School review | `auto_approve`: verified employers publish immediately and the listing is stored as approved. `school_review`: each listing waits for CASEC |
| Public employer self-registration | On | Employers can start registration from the public site |
| Profile required before apply | On | Incomplete required profile fields block application |
| Application withdrawal allowed | On, until a configured recruitment stage | Applicants can withdraw while the opportunity rules allow it |
| Deadline exception | Off unless an authorised exception exists | A named exception can reopen applications after the published deadline |
| Alumni directory opt-in | On | Alumni choose whether they appear in the directory |
| Mentoring enabled | Follows alumni module | Alumni can offer mentoring slots |
| SIWES module | On for schools that run industrial training | Placement lifecycle is available |
| Trainee seasons module | On | Seasonal trainee recruitment is available |
| CV clinic module | On | Students can submit CVs for staff review |
| Outcomes module | On | Graduates are asked for 6-month and 12-month destinations |
| Readiness scores | On | Department scores are calculated and shown to authorised staff |
| Module visibility | Per module | Hidden modules disappear from navigation, dashboards, and public pages |
| Opportunity categories | School-managed list | Administrators maintain approved categories |
| Application status labels | School-managed list with required core statuses | Core workflow states remain; labels can follow campus language |
| Session lifetime | Configured by System Administrator within security limits | Idle and absolute expiry |
| Deadline alert windows | 7 days and 48 hours before deadline | Saved-job reminders |
| File size and type limits | PDF and DOCX for career documents; images for logos | Uploads outside the policy are rejected |

## 8. Functional requirements

Requirement IDs use the form `FR-<area>-<number>`. Priority is Must unless marked Should.

### 8.1 Public portal

| ID | Requirement |
|---|---|
| FR-PUB-01 | The portal shall present a branded public site with home, about, contact, opportunities, events, resources, and legal pages, using the school overlay. |
| FR-PUB-02 | Visitors shall browse approved, unexpired opportunities without an account. Applying requires a signed-in eligible account. |
| FR-PUB-03 | Visitors shall browse published events and resources without an account. |
| FR-PUB-04 | The public site shall show institutional information about CASEC and the school, including contact details and legal notices. |
| FR-PUB-05 | Public pages shall hide modules that the school has turned off. |
| FR-PUB-06 | The public site shall provide clear calls to register or sign in. |
| FR-PUB-07 | Opportunity detail pages shall show title, organisation, category, location, requirements, qualifications, deadline, and application instructions for approved listings. |

### 8.2 User registration and account management

| ID | Requirement |
|---|---|
| FR-ACC-01 | Students shall create accounts with full name, email, password, and privacy consent. Matric number, department, level, and other academic details are collected during profile completion. |
| FR-ACC-02 | Graduates shall not self-register as alumni. A student account is classified as alumni from the completed profile when academic status is graduated or the graduation year is in the past. |
| FR-ACC-03 | Employers shall create accounts with organisation name, email, phone number, password, and privacy consent. Contact person, CAC number, address, and organisation documents are collected during profile completion. |
| FR-ACC-04 | The portal shall provide secure login and logout. |
| FR-ACC-05 | The portal shall require email verification by a 6-digit one-time code before a new account can use restricted functions. |
| FR-ACC-06 | Users shall recover a forgotten password by email. |
| FR-ACC-07 | Signed-in users shall change their password after confirming the current password. |
| FR-ACC-08 | Users shall update account information and preferences that belong to them, excluding role and account status. |
| FR-ACC-09 | CASEC or System Administrators shall activate, suspend, and deactivate accounts. |
| FR-ACC-10 | Suspended and deactivated accounts shall not sign in to restricted functions. |
| FR-ACC-11 | Administrators shall view, search, filter, and manage registered users. |
| FR-ACC-12 | The portal shall record account creation, verification, suspension, deactivation, reactivation, and sign-in relevant security events. |
| FR-ACC-13 | Registration shall capture privacy notice acknowledgement and the consents required for the role. |
| FR-ACC-14 | The portal shall prevent self-assignment of staff or administrator roles. |
| FR-ACC-15 | Staff accounts shall be created or invited by an authorised administrator. |
| FR-ACC-16 | The portal shall apply the configured password policy at registration, reset, and change. |
| FR-ACC-17 | Failed login attempts shall be rate-limited. Repeated failures shall trigger temporary lockout or equivalent abuse protection. |

### 8.3 Roles and access control

| ID | Requirement |
|---|---|
| FR-RBAC-01 | The portal shall assign each user an appropriate role and permission set. |
| FR-RBAC-02 | Access to functions shall follow the assigned role and permissions. |
| FR-RBAC-03 | Administrative functions shall be unavailable without authorisation. |
| FR-RBAC-04 | Authorised administrators shall assign or modify user roles. Role changes shall be recorded. |
| FR-RBAC-05 | Students and alumni shall access only their own profiles, applications, documents, bookings, SIWES records, CV clinic cases, and outcome responses, except where a later requirement grants a defined staff or employer view. |
| FR-RBAC-06 | Employers shall access only their organisation, their opportunities, applications to those opportunities, and SIWES evaluations assigned to them. |
| FR-RBAC-07 | Counsellors shall access appointment calendars, assigned or centre bookings, case notes, at-risk flags, and CV clinic reviews according to permission. |
| FR-RBAC-08 | CASEC Administrators shall manage users, employers, opportunities, applications, content, counselling operations, SIWES, seasons, outcomes, and reports. |
| FR-RBAC-09 | System Administrators shall manage system configuration, roles, permissions, categories, and technical administration. |
| FR-RBAC-10 | The server shall enforce authorisation on every restricted read and write. Browser state and cookies that the client can edit shall not be the source of role or session truth. |
| FR-RBAC-11 | Permission and role changes shall be written to the audit trail with actor, time, previous value, and new value. |

Default role responsibilities:

| Role | Main responsibilities |
|---|---|
| Student | Create a profile, explore opportunities, apply, book counselling, complete SIWES, use CV tools |
| Alumni | Maintain a graduate profile, apply, report outcomes, opt into the directory, mentor if enabled |
| Employer | Register the organisation, publish opportunities, manage applications and interviews, complete SIWES evaluations |
| Counsellor | Run appointments, keep case notes, flag at-risk students, review CV clinic submissions |
| CASEC Administrator | Manage users, employers, opportunities, applications, content, and portal activities |
| System Administrator | Manage configuration, access permissions, and technical administration |

### 8.4 Student verification

This feature shall be fully implemented even when a school leaves it switched off.

| ID | Requirement |
|---|---|
| FR-VER-01 | System Administrators shall turn student verification on or off in system settings. |
| FR-VER-02 | When verification is off, a student who has verified email and completed required registration fields shall proceed without matric-list matching. |
| FR-VER-03 | When verification is on, the portal shall match registering students against an imported student list using matric number and name. |
| FR-VER-04 | CASEC Administrators shall import and replace student lists from CSV, with a downloadable template, row-level error reporting, and an import history. |
| FR-VER-05 | A matched student shall become verified automatically after email verification. |
| FR-VER-06 | An unmatched student shall enter pending verification and shall upload the configured evidence, including student identity evidence. |
| FR-VER-07 | CASEC Administrators shall review pending students and approve or reject them, with a reason on rejection. |
| FR-VER-08 | Pending or rejected students shall not apply, book counselling, start SIWES placement, or submit CV clinic cases. |
| FR-VER-09 | The portal shall notify the student of verification approval or rejection. |
| FR-VER-10 | Verification decisions, imports, and status changes shall be audited. |
| FR-VER-11 | The same import and review service shall support alumni-list matching for graduate registration. |

### 8.5 Alumni accounts

| ID | Requirement |
|---|---|
| FR-ALU-01 | Alumni shall be a separate role from students. |
| FR-ALU-02 | A verified student account shall be convertible to alumni after graduation, by administrator action or by a controlled graduation conversion using available graduate records. |
| FR-ALU-03 | A student whose profile shows graduated status or a past graduation year shall enter alumni verification: alumni-list match when verification is on, otherwise graduation-proof upload and review. Approval converts the account through the alumni conversion service. |
| FR-ALU-04 | Alumni shall keep access to opportunities, applications, CV tools, mentoring, directory, and outcome reporting. |
| FR-ALU-05 | Student-only actions, including SIWES placement for current learners and current-student counselling rules that the school restricts, shall close after conversion. |
| FR-ALU-06 | Alumni shall update graduation details, employment or further-study status, and contact information. |

### 8.6 Student and alumni profile management

| ID | Requirement |
|---|---|
| FR-PRO-01 | Students and alumni shall create and maintain professional profiles. |
| FR-PRO-02 | Profiles shall capture personal and contact information. |
| FR-PRO-03 | Profiles shall capture academic information: programme, department, level or graduation details, qualification, matric number, and CGPA where the school collects it. |
| FR-PRO-04 | Profiles shall capture professional information: skills, interests, career objectives, biography, and relevant links. |
| FR-PRO-05 | Users shall upload CVs and other supporting documents allowed for their role. |
| FR-PRO-06 | Users shall update their profiles and manage uploaded documents, including replacement and removal of their own files. |
| FR-PRO-07 | Administrators shall view and manage student and alumni profiles. |
| FR-PRO-08 | Authorised personnel shall search and filter profiles by department, level or graduation year, verification status, and completeness. |
| FR-PRO-09 | Applicants shall review profile information before submitting an application. The application shall store a snapshot of the submitted profile and documents. |
| FR-PRO-10 | The portal shall indicate incomplete required profile information. |
| FR-PRO-11 | Profile completeness shall be calculated from required fields and every required document in the role pack, and displayed to the owner and to authorised staff. A profile reaches 100% only when both the fields and the pack are complete. |
| FR-PRO-12 | Profiles shall not be publicly readable. Employer access to applicant profile data shall occur only through an application to that employer's opportunity. |

### 8.7 Employer and organisation management

| ID | Requirement |
|---|---|
| FR-EMP-01 | Employers and organisations shall register. |
| FR-EMP-02 | Employer signup shall capture organisation name, email, and phone. Profile completion shall capture contact person, CAC number, industry, address or location, and the CAC document pack before CASEC approval. |
| FR-EMP-03 | Employers shall maintain an organisation profile, including description, website, and hiring contact. |
| FR-EMP-04 | Employers shall submit required organisation documents: CAC certificate, company profile, and contact-person identification. The school may require extra documents for defence-sensitive recruitment. |
| FR-EMP-05 | CASEC Administrators shall review employer registrations. |
| FR-EMP-06 | CASEC Administrators shall approve, reject, suspend, or deactivate employer accounts, with a reason where the decision is adverse. |
| FR-EMP-07 | Unapproved, rejected, suspended, or deactivated employers shall not publish opportunities or view applicant documents. |
| FR-EMP-08 | Administrators shall view, search, and filter employer records by status, industry, and date. |
| FR-EMP-09 | The portal shall keep employer registration, document, and verification records. |
| FR-EMP-10 | Employers shall update organisation information. Material identity changes may return the account to review if the school enables that rule. |
| FR-EMP-11 | Approved employers shall add additional recruiter users under the same organisation if the school enables organisation teams. Additional users inherit organisation approval and cannot exceed employer permissions. |

### 8.8 Career opportunity management

| ID | Requirement |
|---|---|
| FR-OPP-01 | Verified employers shall create and submit career opportunities. |
| FR-OPP-02 | Opportunities shall support approved categories, including employment, internship, graduate programme, trainee place, and other school-approved categories. |
| FR-OPP-03 | An opportunity shall capture title, description, requirements, qualifications, location, application instructions, category, and optional salary or stipend text. |
| FR-OPP-04 | Employers shall set an application deadline. |
| FR-OPP-05 | Employers shall attach custom application questions of type text, long text, dropdown, yes/no, multiple choice, or file. |
| FR-OPP-06 | Employers shall set eligibility rules where relevant, including department, level, CGPA, and graduation year. |
| FR-OPP-07 | Employers shall update or withdraw their opportunities, subject to status and permission. A published listing that already has applications shall be withdrawn or closed rather than silently deleted. |
| FR-OPP-08 | When approval mode is school review, CASEC Administrators shall review submitted opportunities and approve, reject, publish, or remove them. Rejection shall include a reason. |
| FR-OPP-09 | When approval mode is auto-approve, a submission from a verified employer shall be stored as approved and published, and shall still be removable by CASEC. |
| FR-OPP-10 | Only approved, unexpired, unwithdrawn opportunities shall appear to eligible students and alumni as open for application. |
| FR-OPP-11 | Students and alumni shall browse available opportunities. |
| FR-OPP-12 | Users shall search and filter opportunities by category, organisation, location, and other relevant criteria, and shall sort results. |
| FR-OPP-13 | The portal shall display opportunity details and application requirements. |
| FR-OPP-14 | The portal shall mark opportunities expired when the deadline passes, and expired opportunities shall stop accepting applications unless an authorised exception exists. |
| FR-OPP-15 | The portal shall keep records of pending, approved, published, rejected, withdrawn, closed, and expired opportunities. |
| FR-OPP-16 | CASEC Administrators shall pause or unpublish a listing, including during a sensitive review. |
| FR-OPP-17 | CASEC Administrators shall create centre-owned listings. Those listings may publish immediately. |
| FR-OPP-18 | Eligibility rules shall be enforced at application time. Ineligible users shall see the reason they cannot apply. |

### 8.9 Application management

| ID | Requirement |
|---|---|
| FR-APP-01 | Eligible students and alumni shall apply for open opportunities. |
| FR-APP-02 | Applicants shall submit required information and supporting documents. |
| FR-APP-03 | The portal shall validate required application fields and files before submission. |
| FR-APP-04 | The portal shall block applications after the deadline unless an authorised exception is configured for that applicant or listing. |
| FR-APP-05 | The portal shall confirm successful submission on screen and by notification. |
| FR-APP-06 | Applicants shall view their submitted applications and monitor status. |
| FR-APP-07 | Applicants shall withdraw applications where the school rule permits. Withdrawal shall be recorded. |
| FR-APP-08 | A user shall hold at most one active application per opportunity. |
| FR-APP-09 | Employers shall view applications submitted to their opportunities, including applicant information and submitted documents. |
| FR-APP-10 | Employers shall update application status. |
| FR-APP-11 | Application statuses shall include at least submitted, under review, shortlisted, interview scheduled, rejected, selected, and withdrawn. |
| FR-APP-12 | CASEC Administrators shall monitor application activity across the portal. |
| FR-APP-13 | The portal shall keep application history and every status change, with actor and time. |
| FR-APP-14 | Employers shall not view applications submitted to other organisations. |
| FR-APP-15 | Applicants shall see appropriate status updates. Internal employer notes shall remain hidden from applicants. |
| FR-APP-16 | Application submission shall snapshot profile, answers, and document references so later profile edits do not rewrite the submitted record. |

### 8.10 Recruitment and interview management

| ID | Requirement |
|---|---|
| FR-REC-01 | Employers shall see an organised list of applications received for each opportunity. |
| FR-REC-02 | Employers shall review applicant profiles, answers, and CVs. |
| FR-REC-03 | Employers shall filter and sort applications by status, date, department, and other relevant fields. |
| FR-REC-04 | Employers shall shortlist applicants. |
| FR-REC-05 | Employers shall reject applications and may record a decision reason for internal use. |
| FR-REC-06 | Employers shall update recruitment progress and record recruitment decisions. |
| FR-REC-07 | Employers shall schedule interviews for shortlisted applicants, including date, time, mode, location or meeting link, and instructions. |
| FR-REC-08 | Applicants shall view interview invitations and details for their own applications. |
| FR-REC-09 | Employers shall reschedule or cancel interviews. Affected applicants shall be notified. |
| FR-REC-10 | Applicants shall receive status updates where the status is applicant-visible. |
| FR-REC-11 | CASEC Administrators shall monitor recruitment activities and outcomes, and shall intervene by pausing a listing or recording a centre note. |
| FR-REC-12 | Employers shall export applications for their own opportunities to CSV. |

### 8.11 Saved jobs, deadline alerts, and recommendations

| ID | Requirement |
|---|---|
| FR-SAV-01 | Students and alumni shall save and unsave opportunities. |
| FR-SAV-02 | Users shall view their saved opportunities. |
| FR-SAV-03 | The portal shall send deadline alerts for saved opportunities at the configured windows, by in-app notification and email. |
| FR-SAV-04 | Alerts shall stop when the opportunity expires, is withdrawn, or the user unsaves it or already applied. |
| FR-JRM-01 | Students and alumni shall receive recommended opportunities based on profile department, skills, interests, eligibility, and recent activity. |
| FR-JRM-02 | Recommendations shall include only approved, open opportunities that the user is eligible for and has not already applied to. |
| FR-JRM-03 | Recommendation reasons shall be understandable, for example matching skills or department. |
| FR-JRM-04 | Users shall dismiss a recommendation. Dismissed items shall not immediately reappear. |

### 8.12 Search and information retrieval

| ID | Requirement |
|---|---|
| FR-SRC-01 | The portal shall provide search for career opportunities. |
| FR-SRC-02 | Students and alumni shall search available opportunities. |
| FR-SRC-03 | Authorised administrators shall search user records. |
| FR-SRC-04 | Administrators shall search employer and organisation records. |
| FR-SRC-05 | Search results shall support filtering and sorting. |
| FR-SRC-06 | Results shall be displayed in an organised list or table with the fields needed to identify the record. |
| FR-SRC-07 | Large result sets shall use pagination or an equivalent navigation method. |
| FR-SRC-08 | Authorised staff shall search applications, SIWES records, appointments, and alumni directory entries within their permission. |
| FR-SRC-09 | Search shall not return records the caller is not allowed to read. |

### 8.13 Notifications and communication

| ID | Requirement |
|---|---|
| FR-NTF-01 | The portal shall notify users of successful registration. |
| FR-NTF-02 | The portal shall send account verification messages. |
| FR-NTF-03 | The portal shall notify applicants when an application is submitted. |
| FR-NTF-04 | The portal shall notify applicants of applicant-visible status changes and interview events. |
| FR-NTF-05 | The portal shall notify employers when applications are received. |
| FR-NTF-06 | The portal shall notify employers of opportunity approval or rejection. |
| FR-NTF-07 | The portal shall notify administrators of relevant registration, verification, and submission activities. |
| FR-NTF-08 | Important portal activities shall support email notification. |
| FR-NTF-09 | The portal shall provide in-portal notifications. |
| FR-NTF-10 | Users shall view notification history and mark notifications as read. |
| FR-NTF-11 | The portal shall avoid duplicate notifications for the same event and recipient. |
| FR-NTF-12 | Notification messages shall omit confidential details that the channel should not carry, including passwords, tokens, full document contents, and case-note text. |
| FR-NTF-13 | The portal shall notify users of counselling booking outcomes, reminders, CV clinic decisions, SIWES status changes, verification decisions, and outcome-survey requests. |
| FR-NTF-14 | Email templates shall use the school brand, sender name, and support address from the overlay. |
| FR-NTF-15 | Users shall set notification preferences for non-essential messages. Security, verification, and legally required messages shall still be sent. |

### 8.14 Counselling appointments

| ID | Requirement |
|---|---|
| FR-CNS-01 | Counsellors and CASEC Administrators shall publish availability slots. |
| FR-CNS-02 | Eligible students, and alumni where the school allows, shall book an available slot. |
| FR-CNS-03 | A booking shall capture purpose and relevant details. |
| FR-CNS-04 | Bookings shall move through pending, approved, rejected, rescheduled, cancelled, and completed. |
| FR-CNS-05 | Staff shall approve, reject, or reschedule bookings and may add a meeting link and staff note. |
| FR-CNS-06 | Users shall see their own bookings and status. |
| FR-CNS-07 | The portal shall send confirmation and reminder notifications before an approved appointment. |
| FR-CNS-08 | A slot shall not be double-booked. |
| FR-CNS-09 | Users shall cancel or request reschedule according to a configured notice period. |
| FR-CNS-10 | Guest booking is allowed only if the school enables it. Guest bookings shall be claimable after the guest later creates an account with the same email. |

### 8.15 Counsellor case notes and at-risk flags

| ID | Requirement |
|---|---|
| FR-CASE-01 | Counsellors shall create private case notes against a student or alumni record. |
| FR-CASE-02 | Case notes shall be visible to the author and to CASEC staff with case-note permission. Students, alumni, and employers shall not see case notes. |
| FR-CASE-03 | Counsellors shall create follow-up tasks with due dates. |
| FR-CASE-04 | Counsellors and CASEC Administrators shall flag a student as at risk, with a reason category such as empty profile, no applications, missed appointments, or staff judgement. |
| FR-CASE-05 | The portal shall also raise automatic at-risk indicators from configured rules, including incomplete profile after a set period and no applications in an active recruitment period. |
| FR-CASE-06 | At-risk lists shall be visible only to authorised CASEC staff. |
| FR-CASE-07 | Case-note access and at-risk flag changes shall be audited. |

### 8.16 Events, resources, and guidance content

| ID | Requirement |
|---|---|
| FR-EVT-01 | CASEC Administrators shall create, update, publish, cancel, and archive events. |
| FR-EVT-02 | Events shall capture title, description, date, location, category, organiser, and optional recording or summary after the event. |
| FR-EVT-03 | Users shall browse upcoming and past events. |
| FR-EVT-04 | This release shall list events. Event registration, waitlist, and check-in are out of scope. |
| FR-RES-01 | CASEC Administrators shall publish career resources and videos, including title, description, category, and file or external link. |
| FR-RES-02 | Users shall browse and open published resources. Download counts may be recorded for reporting. |
| FR-CMS-01 | Authorised administrators shall create and update informational content, including home, about, FAQs, and career guidance pages. |
| FR-CMS-02 | Administrators shall publish announcements and notices. |
| FR-CMS-03 | The portal shall display institutional CASEC information. |
| FR-CMS-04 | Content changes shall not require a source-code change. |
| FR-CMS-05 | Announcements may target a role or the public site. |

### 8.17 CV builder

| ID | Requirement |
|---|---|
| FR-CV-01 | Students and alumni shall create and edit a structured CV in the portal. |
| FR-CV-02 | The builder shall capture personal details, education, experience, skills, projects, and other standard CV sections. |
| FR-CV-03 | Users shall choose from available CV templates. |
| FR-CV-04 | Users shall preview the CV and export it as PDF. |
| FR-CV-05 | Users shall save more than one CV version if needed, and shall mark one CV as the default for applications. |
| FR-CV-06 | Users shall attach a generated or uploaded CV to their profile and to applications. |
| FR-CV-07 | Generated CV files shall be stored privately. |

### 8.18 CV clinic

| ID | Requirement |
|---|---|
| FR-CLC-01 | Students and alumni shall submit a CV to the clinic for review. |
| FR-CLC-02 | A submission shall include the CV file or generated CV and an optional note. |
| FR-CLC-03 | Counsellors or authorised reviewers shall claim a submission, record comments, and mark it as needs revision or accepted. |
| FR-CLC-04 | Students shall see review comments, revise the CV, and resubmit. |
| FR-CLC-05 | The portal shall keep clinic history for the student and for authorised staff. |
| FR-CLC-06 | Clinic files and comments shall remain private to the student and authorised reviewers. |

### 8.19 SIWES / industrial training lifecycle

| ID | Requirement |
|---|---|
| FR-SIW-01 | Eligible students shall create a SIWES placement request with organisation, proposed dates, and required forms. |
| FR-SIW-02 | Students shall record placement details, including organisation, supervisor, and dates, once a place is secured. |
| FR-SIW-03 | CASEC Administrators shall review, approve, or reject placement requests and placement records. |
| FR-SIW-04 | Students shall keep a logbook of activities during the placement. |
| FR-SIW-05 | The portal shall support a mid-point check by the student and by CASEC or the assigned reviewer. |
| FR-SIW-06 | Students shall submit a final report and supporting documents. |
| FR-SIW-07 | The host employer, or CASEC if the employer is not on the portal, shall submit an evaluation of the student. |
| FR-SIW-08 | CASEC shall record completion status for the placement. |
| FR-SIW-09 | Students shall view their own SIWES status and history. |
| FR-SIW-10 | Administrators shall search and filter SIWES records by department, status, and session. |
| FR-SIW-11 | SIWES documents shall be stored privately and shared only with the student, assigned employer evaluator, and authorised CASEC staff. |
| FR-SIW-12 | Module label shall follow campus language, for example SIWES, IT, or the school's industrial-training name. |

### 8.20 Graduate-trainee seasons

| ID | Requirement |
|---|---|
| FR-TRN-01 | CASEC Administrators shall create a trainee season with name, window, participating employers, and eligibility rules. |
| FR-TRN-02 | Eligibility shall support level, CGPA, graduation year, department, and alumni or student status. |
| FR-TRN-03 | Opportunities may be attached to a season. |
| FR-TRN-04 | Eligible users shall see open seasons and the opportunities inside them. |
| FR-TRN-05 | Applications to seasonal opportunities shall use the standard application workflow plus season eligibility. |
| FR-TRN-06 | Administrators shall close a season. Closed seasons shall stop new applications. |
| FR-TRN-07 | Reports shall include season participation and outcomes. |

### 8.21 Department readiness scores

| ID | Requirement |
|---|---|
| FR-RDY-01 | The portal shall calculate a readiness score for each student from configured components: profile completeness, CV presence, SIWES status where applicable, counselling or event engagement where recorded, and application activity. |
| FR-RDY-02 | The portal shall roll scores up by department and, where faculty exists in campus data, by faculty. |
| FR-RDY-03 | Students shall see their own score and the missing actions that would improve it. |
| FR-RDY-04 | CASEC Administrators shall see department and school roll-ups. |
| FR-RDY-05 | Score rules shall be documented in system settings so staff can explain the number. |
| FR-RDY-06 | Readiness scores shall not be visible to employers. |

### 8.22 Alumni directory and mentoring

| ID | Requirement |
|---|---|
| FR-DIR-01 | Verified alumni shall opt in or out of the live alumni directory. |
| FR-DIR-02 | Directory entries shall show only fields the alumnus has allowed, such as name, graduation year, department, sector, and mentoring availability. |
| FR-DIR-03 | Signed-in students and alumni shall search and filter the directory. |
| FR-DIR-04 | Directory entries shall not expose private contact details unless the alumnus has allowed contact through the portal. |
| FR-DIR-05 | Alumni shall offer mentoring by publishing available slots or accepting requests. |
| FR-DIR-06 | Students and alumni shall request mentoring. The mentor shall accept or decline. |
| FR-DIR-07 | Confirmed mentoring sessions shall support reminders. |
| FR-DIR-08 | CASEC Administrators shall moderate directory visibility and mentoring abuse reports. |
| FR-DIR-09 | The directory shall use live portal records. Placeholder or mock alumni records shall not appear in production. |

### 8.23 Outcome tracking

| ID | Requirement |
|---|---|
| FR-OUT-01 | The portal shall ask alumni, and graduates converted from student accounts, to report destination at 6 months and at 12 months after graduation. |
| FR-OUT-02 | Destination categories shall include employed, NYSC, further study, unemployed, and other, with optional employer or institution name. |
| FR-OUT-03 | Alumni shall submit and update their own outcome responses during the open survey window. |
| FR-OUT-04 | CASEC Administrators shall see response rates and destination summaries by department and graduation year. |
| FR-OUT-05 | Outcome requests shall be notified by email and in-portal message. |
| FR-OUT-06 | Outcome records shall feed reports and shall remain private to the alumnus and authorised staff. |

### 8.24 Administrative dashboard

| ID | Requirement |
|---|---|
| FR-DSH-01 | CASEC Administrators shall have a central dashboard. |
| FR-DSH-02 | The dashboard shall show totals for registered students, alumni, and employers. |
| FR-DSH-03 | The dashboard shall show published opportunities and listings awaiting review. |
| FR-DSH-04 | The dashboard shall show application statistics. |
| FR-DSH-05 | The dashboard shall show pending employer reviews, pending student verifications when that setting is on, counselling load, SIWES items awaiting review, and CV clinic queue where those modules are on. |
| FR-DSH-06 | The dashboard shall show recent portal activities. |
| FR-DSH-07 | The dashboard shall provide access to user, employer, opportunity, application, content, and report functions. |
| FR-DSH-08 | Dashboard figures shall match the underlying records for the same filters. |
| FR-DSH-09 | Role dashboards shall exist for students, alumni, employers, and counsellors, showing the work each role needs to do next. |
| FR-DSH-10 | Centre administration shall use a grouped sidebar. Centre administrators see Overview, Career services management, Communication and resources, and Reporting. System administrators also see System administration. Items appear only when the role has the matching permission. |
| FR-DSH-11 | Students and graduates shall be managed separately from staff and other accounts, with filters for department, level, graduation year, status, academic status, and profile completeness, a record page, verification queue export, and the related campus queues. |

### 8.25 Reports and analytics

| ID | Requirement |
|---|---|
| FR-RPT-01 | Authorised administrators shall generate reports on students and alumni. |
| FR-RPT-02 | Reports shall cover employers and organisations. |
| FR-RPT-03 | Reports shall cover opportunities. |
| FR-RPT-04 | Reports shall cover applications and recruitment outcomes. |
| FR-RPT-05 | Reports shall cover interviews, appointments, SIWES, trainee seasons, CV clinic, readiness, and graduate outcomes. |
| FR-RPT-06 | Reports shall filter by date range, department, category, and status. |
| FR-RPT-07 | Authorised administrators shall view reports and export them as CSV and PDF. |
| FR-RPT-08 | The portal shall present statistics through dashboard figures, tables, and charts. |
| FR-RPT-09 | Report figures shall be consistent with source records. |
| FR-RPT-10 | Report access shall follow permissions. |
| FR-RPT-11 | Exports shall include only fields the requesting role is allowed to see. |

### 8.26 Document and file management

| ID | Requirement |
|---|---|
| FR-DOC-01 | Users shall upload supported document formats. |
| FR-DOC-02 | Career documents shall support PDF and DOCX. Profile and organisation images shall support common image types. |
| FR-DOC-03 | The portal shall validate file type and file size before accepting an upload. |
| FR-DOC-04 | Users shall view or download documents they are permitted to access. |
| FR-DOC-05 | Employers shall access documents submitted with applications to their opportunities. |
| FR-DOC-06 | Administrators shall access documents required for verification, applications, SIWES, and clinic review. |
| FR-DOC-07 | Unauthorised users shall not access private documents. |
| FR-DOC-08 | Documents shall be stored privately. Access shall use short-lived authorised links. |
| FR-DOC-09 | Failed uploads shall return a clear error. |
| FR-DOC-10 | Unsafe or invalid files shall be rejected. |
| FR-DOC-11 | Student evidence, graduate proof, employer CAC packs, CVs, application files, SIWES files, and clinic files shall follow the role document packs in section 11. |

### 8.27 Administrative configuration and system management

| ID | Requirement |
|---|---|
| FR-CFG-01 | Authorised administrators shall manage portal users. |
| FR-CFG-02 | System Administrators shall manage roles and permissions. |
| FR-CFG-03 | System Administrators shall configure portal settings listed in section 7. |
| FR-CFG-04 | Administrators shall manage opportunity categories and other approved classification options. |
| FR-CFG-05 | Administrators shall manage application status labels where the core workflow still holds. |
| FR-CFG-06 | Authorised staff shall review relevant system activities. |
| FR-CFG-07 | System Administrators shall access system-level operational information needed to run the portal. |
| FR-CFG-08 | Configuration changes shall be controlled and audited. |
| FR-CFG-09 | School overlay settings for brand, copy, navigation, campus language, and modules shall be editable by authorised administrators without a code change. |

### 8.28 Audit trail and activity monitoring

| ID | Requirement |
|---|---|
| FR-AUD-01 | The portal shall record important user and administrative activities. |
| FR-AUD-02 | The portal shall record account creation and account status changes. |
| FR-AUD-03 | The portal shall record employer approval and rejection decisions. |
| FR-AUD-04 | The portal shall record opportunity publication, modification, pause, withdrawal, and removal. |
| FR-AUD-05 | The portal shall record application status changes. |
| FR-AUD-06 | The portal shall record administrative actions that affect important records, including verification, settings, role changes, and content publication. |
| FR-AUD-07 | Each audit record shall include date and time. |
| FR-AUD-08 | Each audit record shall identify the actor. |
| FR-AUD-09 | Access to audit records shall be restricted to authorised administrators. |
| FR-AUD-10 | Ordinary users shall not modify or delete audit records. |
| FR-AUD-11 | Access to sensitive documents shall be recorded. |

### 8.29 Privacy and data-subject functions

| ID | Requirement |
|---|---|
| FR-PRV-01 | The portal shall collect only information needed for its career-centre functions. |
| FR-PRV-02 | Users shall see how their information is collected and used. |
| FR-PRV-03 | Personal information shall be visible only according to role and purpose. |
| FR-PRV-04 | Registration shall present privacy notice and consent. |
| FR-PRV-05 | Users shall request export of their personal data. Authorised staff shall fulfil the request. |
| FR-PRV-06 | Users shall request correction or deletion, subject to retention rules for applications, audit, and legal holds. |
| FR-PRV-07 | The portal shall retain records according to configured retention periods and shall support secure disposal. |
| FR-PRV-08 | Staff procedures for data requests and incidents shall be supportable from admin records and audit logs. |

### 8.30 Customisation and per-school overlay

| ID | Requirement |
|---|---|
| FR-CUS-01 | Each school copy shall set centre name, logo, favicon, colours, fonts, header, and footer appearance. |
| FR-CUS-02 | Each school copy shall set public copy for home, about, contact, footer, and legal links. |
| FR-CUS-03 | Each school copy shall set navigation items and labels. |
| FR-CUS-04 | Each school copy shall turn modules on or off. Hidden modules shall leave navigation, dashboards, and public pages. |
| FR-CUS-05 | Each school copy shall set campus language: departments, levels, grading scale, and role labels. |
| FR-CUS-06 | Each school copy shall set dashboard titles, sidebar labels, and empty-state messages. |
| FR-CUS-07 | Each school copy shall brand login and registration screens and may disable public employer signup. |
| FR-CUS-08 | Each school copy shall brand email templates, sender name, and support address. |
| FR-CUS-09 | Each school copy shall support homepage section order, a custom CSS snippet, and dark mode. |
| FR-CUS-10 | Core pages shall not hardcode a school name, campus colour, or department list. |
| FR-CUS-11 | A new school copy shall be creatable from the template by filling overlay, provisioning hosting, and seeding an administrator. |

### 8.31 Data migration

| ID | Requirement |
|---|---|
| FR-MIG-01 | The portal shall import CSV files for current students, alumni, employers, and open opportunities when those files exist. |
| FR-MIG-02 | Import order shall be students, employers, open opportunities, then alumni. Application history shall be imported only if the source data is usable. |
| FR-MIG-03 | Each import type shall have a template, validation, error report, and import log. |
| FR-MIG-04 | If source files do not exist, the school shall start clean. |
| FR-MIG-05 | Imported users shall be invited to set a password rather than receiving a shared default password. |

## 9. Non-functional requirements

### 9.1 Security

| ID | Requirement |
|---|---|
| NFR-SEC-01 | The portal shall use secure authentication and server-verified sessions. |
| NFR-SEC-02 | The portal shall apply role-based access control on the server. |
| NFR-SEC-03 | Passwords shall be stored with a recognised password-hashing mechanism. |
| NFR-SEC-04 | Sensitive information in transit shall use HTTPS/TLS. |
| NFR-SEC-05 | Sensitive stored information shall be protected by access control, private storage, and least privilege. |
| NFR-SEC-06 | The portal shall protect against SQL injection, cross-site scripting, cross-site request forgery, and broken access control. |
| NFR-SEC-07 | User-submitted information shall be validated and sanitised. |
| NFR-SEC-08 | Session management shall be secure. Sessions shall expire. Logout shall invalidate the session. |
| NFR-SEC-09 | Password policy shall require a minimum length of 10 characters and a mix of character types, and shall reject commonly used passwords. |
| NFR-SEC-10 | Sensitive student, alumni, and employer information shall be restricted. |
| NFR-SEC-11 | Uploaded documents shall be inaccessible without authorisation. |
| NFR-SEC-12 | Login and password-reset endpoints shall resist automated abuse. |
| NFR-SEC-13 | Security logs shall be kept for relevant activities. |
| NFR-SEC-14 | Administrative functions shall be available only to authorised personnel. |
| NFR-SEC-15 | Secrets shall live in environment configuration. Source code and client bundles shall not contain database passwords, storage keys, or email API keys. |
| NFR-SEC-16 | The browser shall not receive storage credentials or database connection strings. |

### 9.2 Performance

| ID | Requirement |
|---|---|
| NFR-PER-01 | Ordinary pages shall respond within 3 seconds under agreed test conditions and normal campus load. |
| NFR-PER-02 | Routine search operations shall complete within 2 seconds under those conditions. |
| NFR-PER-03 | Registration, login, application submission, and booking shall complete without unnecessary delay. |
| NFR-PER-04 | The portal shall support concurrent campus use. |
| NFR-PER-05 | Document upload and download shall complete efficiently for files within the size policy. |
| NFR-PER-06 | Database queries for lists, dashboards, and reports shall be indexed and bounded. |
| NFR-PER-07 | The interface shall avoid unnecessary full page reloads where a partial update is sufficient. |
| NFR-PER-08 | Performance shall remain acceptable as records grow. |
| NFR-PER-09 | Long operations shall show progress or a processing state. |

### 9.3 Availability and reliability

| ID | Requirement |
|---|---|
| NFR-AVL-01 | Authorised users shall reach the portal over the internet. |
| NFR-AVL-02 | The portal shall operate reliably during normal service periods, with a 99.5 percent monthly availability target. |
| NFR-AVL-03 | Planned maintenance shall be communicable to users. |
| NFR-AVL-04 | Service failures shall produce a clear error and shall preserve already submitted information. |
| NFR-AVL-05 | Temporary interruptions shall fail closed for security checks and shall recover without corrupting records. |
| NFR-AVL-06 | Application and infrastructure health shall be monitorable. |

### 9.4 Usability

| ID | Requirement |
|---|---|
| NFR-USE-01 | The interface shall be simple and consistent for students, alumni, employers, and staff. |
| NFR-USE-02 | Language shall be clear. Campus labels shall come from the overlay. |
| NFR-USE-03 | Navigation and repeated interface elements shall stay consistent. |
| NFR-USE-04 | Common tasks shall avoid unnecessary steps. |
| NFR-USE-05 | Registration, profile completion, and application shall include clear instructions. |
| NFR-USE-06 | Success, warning, and error messages shall be meaningful. |
| NFR-USE-07 | Validation messages shall appear next to the relevant fields. |
| NFR-USE-08 | The portal shall work for users with varying digital literacy. |
| NFR-USE-09 | Layout shall work across phone, tablet, and desktop sizes. |
| NFR-USE-10 | Branding shall follow the school overlay. |

### 9.5 Accessibility

| ID | Requirement |
|---|---|
| NFR-ACC-01 | Text shall use readable sizes and WCAG 2.2 Level AA contrast. |
| NFR-ACC-02 | Important functions shall be usable by keyboard. |
| NFR-ACC-03 | Form fields and controls shall have labels. |
| NFR-ACC-04 | Meaningful images shall have alternative text. |
| NFR-ACC-05 | Important information shall not rely on colour alone. |
| NFR-ACC-06 | Pages shall use clear, consistent structure and landmarks. |
| NFR-ACC-07 | Errors and validation feedback shall be available to assistive technologies. |
| NFR-ACC-08 | Interactive targets shall be large enough for touch use. |

### 9.6 Compatibility and responsiveness

| ID | Requirement |
|---|---|
| NFR-CMP-01 | The portal shall work on current Chrome, Edge, Firefox, and Safari. |
| NFR-CMP-02 | Layouts shall be responsive for tablets and smartphones. |
| NFR-CMP-03 | Core functions shall remain usable across common screen resolutions and current desktop operating systems. |
| NFR-CMP-04 | Supported documents shall open or download in their standard formats. |

### 9.7 Scalability

| ID | Requirement |
|---|---|
| NFR-SCL-01 | The portal shall support growth in students, alumni, employers, opportunities, and applications for one school. |
| NFR-SCL-02 | Database capacity shall be expandable. |
| NFR-SCL-03 | Concurrent use shall be scalable by adding application capacity in the school's Railway project. |
| NFR-SCL-04 | New modules shall be addable without redesigning the whole system. |
| NFR-SCL-05 | A second school shall be a new copy and a new hosting project, not a shared tenant in the first school's database. |

### 9.8 Data integrity and consistency

| ID | Requirement |
|---|---|
| NFR-DAT-01 | User records shall remain accurate and consistent. |
| NFR-DAT-02 | Submissions shall be validated before acceptance. |
| NFR-DAT-03 | Duplicate accounts, duplicate active applications, and duplicate matric identities shall be prevented. |
| NFR-DAT-04 | Users, employers, opportunities, and applications shall remain correctly related. |
| NFR-DAT-05 | Important records shall be preserved during updates. Application snapshots and audit history shall remain intact. |
| NFR-DAT-06 | Unauthorised modification or deletion shall be prevented. |
| NFR-DAT-07 | Dashboard and report figures shall match source records. |
| NFR-DAT-08 | The database shall enforce keys, uniqueness, and required relationships. |

### 9.9 Privacy and data protection

| ID | Requirement |
|---|---|
| NFR-PRI-01 | Collection shall be limited to portal purposes. |
| NFR-PRI-02 | Users shall be informed of collection and use. |
| NFR-PRI-03 | Access to personal information shall follow permissions. |
| NFR-PRI-04 | Student, alumni, and employer information shall be protected from unauthorised disclosure. |
| NFR-PRI-05 | Privacy notices and consent shall be provided. |
| NFR-PRI-06 | Retention and disposal shall be defined and supportable. |
| NFR-PRI-07 | Access to sensitive information shall be recordable. |
| NFR-PRI-08 | The portal shall operate in accordance with the Nigeria Data Protection Act 2023. |

### 9.10 Maintainability

| ID | Requirement |
|---|---|
| NFR-MNT-01 | Authorised technical personnel shall be able to maintain the application. |
| NFR-MNT-02 | Architecture shall be documented and organised. Document 03 is the design record. |
| NFR-MNT-03 | Defects shall be correctable without unnecessary disruption. |
| NFR-MNT-04 | Updates shall be releasable in a controlled way. |
| NFR-MNT-05 | Technical documentation shall be maintained with the product. |
| NFR-MNT-06 | Errors and performance shall be monitorable. |
| NFR-MNT-07 | Application functions and school configuration shall remain separated. |
| NFR-MNT-08 | School copies shall pull core updates from the platform template without overwriting the school overlay. |

### 9.11 Backup and disaster recovery

| ID | Requirement |
|---|---|
| NFR-BKP-01 | Each school database shall have a backup arrangement. |
| NFR-BKP-02 | Backups shall be protected against unauthorised access. |
| NFR-BKP-03 | Database backups shall run at least daily. |
| NFR-BKP-04 | Restoration shall be documented and periodically tested. |
| NFR-BKP-05 | Essential portal information shall be recoverable after failure. |
| NFR-BKP-06 | Uploaded documents shall be covered by backup or equivalent recovery, including R2 durability and a documented restore path. |
| NFR-BKP-07 | Recovery objectives shall be agreed with the school. Until a tighter target is signed, the operating target is recovery of the last daily backup and restoration of service within one business day. |

### 9.12 Interoperability

| ID | Requirement |
|---|---|
| NFR-INT-01 | The portal shall integrate with the approved services for this release: Railway, Cloudflare R2, and Resend. |
| NFR-INT-02 | External exchanges shall use secure standard protocols. |
| NFR-INT-03 | Information received from external services shall be validated. |
| NFR-INT-04 | The design shall allow later institutional integration after approval. This release does not include NDA system integration or SSO. |
| NFR-INT-05 | CSV import and export are the supported institutional data-exchange method in this release. |

### 9.13 Monitoring and logging

| ID | Requirement |
|---|---|
| NFR-LOG-01 | Application errors shall be recorded. |
| NFR-LOG-02 | Service availability shall be monitored. |
| NFR-LOG-03 | Important operations shall be monitored. |
| NFR-LOG-04 | Administrative and security activities shall be logged. |
| NFR-LOG-05 | Logs shall support investigation of errors and unusual activity. |
| NFR-LOG-06 | Access to system logs shall be restricted. |
| NFR-LOG-07 | Logs shall not contain passwords, session tokens, reset tokens, or document contents. |

### 9.14 Legal and regulatory compliance

| ID | Requirement |
|---|---|
| NFR-LEG-01 | The portal shall comply with applicable Nigerian data-protection requirements. |
| NFR-LEG-02 | Privacy and user-facing legal notices shall be published. |
| NFR-LEG-03 | Personal information shall receive the security controls in this specification. |
| NFR-LEG-04 | Access shall be authorised and accountable. |
| NFR-LEG-05 | Third-party software shall be used in line with its licence. |
| NFR-LEG-06 | Processing shall stay consistent with the portal's stated career-centre purposes. |

### 9.15 Portability and deployment

| ID | Requirement |
|---|---|
| NFR-DEP-01 | Each school copy shall deploy to that school's approved Railway environment. |
| NFR-DEP-02 | Development, testing, and production shall be separable. |
| NFR-DEP-03 | Application updates shall be released in a controlled way. |
| NFR-DEP-04 | Deployment procedures shall be documented. |
| NFR-DEP-05 | Authorised technical personnel shall manage production configuration and secrets. |
| NFR-DEP-06 | A school copy shall be movable to another approved environment where technically feasible. |
| NFR-DEP-07 | Each school shall attach a custom domain. TLS certificates shall be issued and renewed automatically. |

## 10. Business rules

| ID | Rule |
|---|---|
| BR-01 | A user must have a valid, email-verified account to access restricted portal functions. |
| BR-02 | Students and alumni must complete required profile information before applying. |
| BR-03 | Employers must register before publishing career opportunities. |
| BR-04 | Employer accounts require CASEC approval, including CAC review, before publishing opportunities. |
| BR-05 | Only approved opportunities are available for applications. Automatic approval still stores the listing as approved. |
| BR-06 | Applications must be submitted within the application period, unless an authorised exception exists. |
| BR-07 | Applicants may access only their own application records. |
| BR-08 | Employers may access only applications for their organisation's opportunities. |
| BR-09 | Only authorised personnel may approve, reject, pause, or remove career opportunities. In auto-approve mode, publication is allowed only for verified employers, and CASEC retains remove and pause rights. |
| BR-10 | Application status changes must be recorded. |
| BR-11 | Administrative functions are restricted by assigned permissions. |
| BR-12 | Sensitive personal information is not publicly accessible. |
| BR-13 | Expired opportunities no longer accept applications. |
| BR-14 | Administrative actions that affect important records must be traceable. |
| BR-15 | Users must receive confirmation when registration, verification, application submission, booking, and other important transactions complete. |
| BR-16 | When student verification is on, pending or rejected students cannot use gated functions. |
| BR-17 | When student verification is off, email verification and required registration fields are sufficient for student access. |
| BR-18 | Alumni are a separate role. Conversion closes student-only actions. |
| BR-19 | Case notes and at-risk flags are invisible to students, alumni, and employers. |
| BR-20 | Readiness scores are invisible to employers. |
| BR-21 | A slot, interview, or mentoring time cannot be double-booked for the same provider. |
| BR-22 | Withdrawn or closed opportunities keep historical applications. |
| BR-23 | Suspended users and employers lose restricted access immediately after the status change. |
| BR-24 | School overlay values control brand and labels. Core workflow rules stay the same across schools. |
| BR-25 | Notification sending for one event and recipient happens once, unless a later distinct event occurs. |
| BR-26 | Document access follows the record the document belongs to. Possession of a file identifier is not authorisation. |
| BR-27 | Staff roles cannot be self-registered. |
| BR-28 | Public pages may show approved opportunity summaries. They shall not show applicant data, CVs, matric numbers, or case information. |

## 11. Document packs

| Role | Required at registration | Required before full gated access |
|---|---|---|
| Student | Full name, matric number, department, level, email | If verification is on: match to the student list, or student identity evidence if unmatched |
| Alumni | Full name, matric number, graduation year, email | If verification is on: match to the alumni list, or graduation certificate or statement of result |
| Employer | Organisation name, CAC number, official email, contact person | CAC certificate, company profile, contact identification, and CASEC approval |
| Counsellor and administrators | Staff invitation and official email | Account activation by System or CASEC Administrator |

Application packs include the CV and any files required by the opportunity. SIWES packs include placement forms, logbook evidence, final report, and employer evaluation. Clinic packs include the submitted CV and review comments.

## 12. Acceptance criteria

| Area | Expected result |
|---|---|
| Registration | Students, alumni, and employers can register, verify email, and sign in. Staff accounts are invited. |
| Student verification | With the setting off, matched-list checks are skipped. With the setting on, CSV import, matching, pending gates, and manual review all work. |
| Access control | Each role can use only permitted functions. Cross-role and cross-organisation access is refused. |
| Profiles | Students and alumni can create, update, and complete profiles, and can see missing required items. |
| Employers | Employers can register and upload CAC documents. Administrators can approve, reject, suspend, or deactivate them. Unapproved employers cannot publish. |
| Opportunities | Verified employers can submit listings. School-review mode holds them for CASEC. Auto-approve mode publishes them as approved. Expiry, withdrawal, search, and eligibility all work. |
| Applications | Eligible users can apply, receive confirmation, track status, and withdraw where permitted. Late applications are blocked unless an exception exists. |
| Recruitment | Employers can review, filter, shortlist, reject, schedule interviews, and update progress. Other organisations' applications stay hidden. |
| Saved jobs and recommendations | Users can save jobs, receive deadline alerts, and see eligible recommendations. |
| Counselling | Slots can be published and booked without double-booking. Reminders are sent. Case notes stay private. |
| CV tools | Users can build, export, and submit CVs. Clinic review and resubmission work. |
| SIWES | Request, placement, logbook, mid-point check, final report, evaluation, and completion all work. |
| Trainee seasons | Seasons can be opened with eligibility rules and closed. |
| Alumni | Directory opt-in, search, and mentoring work with live records. |
| Outcomes | 6-month and 12-month requests and reports work. |
| Readiness | Students see their score. Staff see department roll-ups. Employers do not. |
| Notifications | Configured events produce one in-app and email notice, without confidential leakage. |
| Content | Administrators can publish announcements, resources, events, and guidance pages without a code change. |
| Administration | CASEC staff can manage users, employers, opportunities, applications, and reports from the dashboard. |
| Documents | Valid files upload to private storage. Invalid files are rejected. Unauthorised download is refused. |
| Audit | Required actions appear in the audit trail with actor and time. Ordinary users cannot edit audit records. |
| Customisation | A school copy can change brand, copy, navigation, modules, campus language, auth screens, and email branding. |
| Security | Session, role, password, HTTPS, and abuse protections operate as specified. |
| Privacy | Consent is captured. Personal data is role-restricted. Export can be produced for a requesting user. |
| Compatibility | Core functions work on supported desktop and mobile browsers. |
| Performance | Ordinary pages meet the 3-second target and routine searches meet the 2-second target under agreed test conditions. |
| Backup and recovery | Backup and restoration procedures are documented and a restore test has been completed. |
| Isolation | One school's deploy cannot read another school's database or files. |

## 13. Requirement traceability to design

| Requirements | Design location |
|---|---|
| Functional and non-functional requirements in this document | Document 03, architecture, data, security, and module design |
| Behaviour over time, states, and exceptions | Document 02, workflows and processes |
| Settings in section 7 | Document 03, configuration model |
| Out-of-scope items in section 2.2 | Document 03, deferred integration points |

## 14. Open items that do not block specification

These items need school confirmation during implementation. Defaults in this document apply until confirmation.

1. Exact legal notice text and retention periods for the first school.
2. Whether alumni may book counselling.
3. Whether employer organisation teams are enabled at first launch.
4. Whether guest counselling booking is enabled at first launch.
5. Final report titles required by CASEC leadership.
6. Hosting approval and data-residency confirmation for the first school.
7. Whether CGPA is mandatory on student profiles for the first school.

Until those confirmations arrive, the portal shall implement the defaults in sections 6, 7, and 11.
