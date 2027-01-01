# CASEC Career Services Platform
## Document 2 of 3 — Workflows and Processes

| Field | Value |
|---|---|
| Document ID | CASEC-WF-002 |
| Title | Workflows and Processes |
| Version | 1.0 |
| Status | Agreed process specification for the rewrite |
| Date | 31 December 2026 |
| Companion documents | 01 Requirements Specification; 03 Software Engineering and System Design |

This document describes how work moves through the portal. Each workflow names the actors, preconditions, main path, alternate paths, exceptions, resulting states, and notifications. Requirement IDs refer to Document 01.

---

## 1. How to read a workflow

- **Actor** is the person or system that starts or decides a step.
- **Precondition** must be true before the workflow starts.
- **Main path** is the successful route.
- **Alternate path** is a valid variation.
- **Exception** is a refusal, failure, or recovery path.
- **Postcondition** is the state after success.
- Notifications follow FR-NTF rules: one notice per event and recipient, with no secrets or case-note text in the message.

System settings that change a path are named in the workflow. The two settings that change the most paths are student verification and opportunity approval mode.

## 2. Shared process rules

1. Restricted workflows start only after email verification and an active account.
2. Suspended or deactivated accounts stop at sign-in.
3. Server-side permission checks run on every step that reads or writes a protected record.
4. Every approval, rejection, status change, and settings change writes an audit record with actor and time.
5. Private files are opened only through an authorised, short-lived link.
6. If a module is off for the school, its workflows are unavailable and absent from navigation.
7. Confirmation is shown on screen for important transactions, and the matching notification is queued.

## 3. Account and identity workflows

### 3.1 Student registration

**Actors:** Student; system; CASEC Administrator when verification is on and matching fails.  
**Preconditions:** Public student registration is available.  
**Requirements:** FR-ACC-01, FR-ACC-05, FR-VER-01 to FR-VER-10, BR-01, BR-16, BR-17.

**Main path, verification off**

1. Student opens registration and chooses the Student tab.
2. Student enters full name, email, and password, and accepts the privacy notice.
3. System validates uniqueness of email, password policy, and required fields.
4. System creates the account in unverified state and emails a 6-digit verification code.
5. Student enters the code on the verification screen.
6. System marks email verified, signs the student in, and opens profile completion.
7. Student completes academic details and the document pack. If the profile shows current study and verification is off, the account is active. Gated functions open when the account is active and the profile is complete.

**Main path, verification on**

1. Steps 1 to 6 are the same.
2. After profile completion, the system matches matric number and name to the imported student list.
3. If the row matches, the student becomes verified.
4. If the row does not match, the account becomes pending verification. The student uploads identity evidence.
5. CASEC reviews the evidence and approves or rejects.
6. Approval opens gated functions. Rejection keeps them closed and records the reason.

**Alternate paths**

- Student resends the verification code after the cooldown.
- Administrator imports a corrected student list. A previously unmatched student can be rematched.
- An unverified student who signs in later returns to the code screen.

**Exceptions**

- Duplicate email or matric number: registration is refused with a clear message.
- Expired or locked verification code: student requests a new code after the lock or cooldown.
- Verification on and no student list imported: new students remain pending until a list or manual review exists.

**Postcondition:** Account is active, or pending, or rejected. Audit records exist for creation and verification.

**Notifications:** Registration received; verification code email; verification approved or rejected.

### 3.2 Alumni registration and conversion

**Actors:** Graduate; student becoming alumni; CASEC Administrator; system.  
**Requirements:** FR-ALU-01 to FR-ALU-06, FR-VER-11.

**Classification from the student profile**

1. The person registers on the Student tab, verifies the email code, and completes the profile.
2. If academic status is graduated, or the graduation year is in the past, the system classifies the account for alumni verification.
3. If alumni verification is on, the system matches the alumni list.
4. Unmatched graduates, and graduates when list verification is off, upload graduation proof and wait for review.
5. Approval converts the account to alumni through the conversion service.

**Conversion from student**

1. CASEC selects verified students who have graduated, or runs conversion from an imported graduate list. Profile classification can also start this path.
2. System changes the role from student to alumni.
3. Student-only actions close. Career access, outcomes, directory, and mentoring remain available.
4. The former student receives notice of the role change.

**Exceptions:** A current student cannot self-select alumni if the school requires conversion or alumni-list evidence. Duplicate matric numbers across active student and alumni accounts are refused.

### 3.3 Employer registration and approval

**Actors:** Employer; CASEC Administrator.  
**Requirements:** FR-EMP-01 to FR-EMP-10, BR-03, BR-04.

**Main path**

1. Employer opens registration, chooses the Employer tab, and enters organisation name, email, phone, password, and privacy consent.
2. Employer verifies the email code and is signed in.
3. Employer completes contact person, CAC number, address, industry, and uploads CAC certificate, company profile, and contact identification.
4. Employer submits the pack. Organisation status becomes pending review. CASEC administrators are notified.
5. CASEC reviews documents and organisation details.
6. CASEC approves or rejects the employer, with a reason on rejection. The employer is notified.
7. Until approval, the employer sees a pending-approval state and cannot publish. After approval, the employer can create opportunities, subject to listing-approval mode.

**Alternate paths**

- CASEC rejects the registration with a reason. The employer may correct documents and resubmit if the school allows resubmission.
- CASEC later suspends or deactivates an approved employer. Publishing and applicant-document access stop immediately.
- Material identity change returns the employer to review when that setting is on.

**Exceptions:** Missing required documents keep the account in incomplete registration. Public employer signup can be disabled in the overlay; then CASEC creates the employer account.

**Notifications:** Registration received; documents received; approved, rejected, suspended.

### 3.4 Sign-in, session, logout, and password recovery

**Actors:** Any registered user; system.  
**Requirements:** FR-ACC-04 to FR-ACC-07, NFR-SEC-01, NFR-SEC-08, NFR-SEC-12.

**Sign-in**

1. User enters email and password.
2. System checks credentials, email verification, and account status.
3. System creates a server session and opens the role dashboard.
4. Pending students see a verification waiting screen and allowed profile or document actions only.

**Logout:** User signs out. System invalidates the session.

**Password recovery**

1. User requests a reset.
2. System sends a time-limited reset email if the account exists. The screen response does not reveal whether the email is registered.
3. User sets a new password that meets policy.
4. Existing sessions are invalidated.

**Exceptions:** Failed attempts are rate-limited. Suspended users receive a refusal without access to dashboards.

### 3.5 Account administration

**Actors:** CASEC Administrator; System Administrator.  
**Requirements:** FR-ACC-09 to FR-ACC-12, FR-RBAC-04.

1. Administrator searches for the user.
2. Administrator activates, suspends, deactivates, or reactivates the account, or changes a staff role.
3. System records the previous and new values.
4. Suspended or deactivated users lose restricted access on the next request.

Staff accounts are invited. The invited person sets a password and verifies email. Self-registration cannot create counsellor, CASEC Administrator, or System Administrator roles.

## 4. Profile and document workflows

### 4.1 Student or alumni profile completion

**Actors:** Student or alumni.  
**Requirements:** FR-PRO-01 to FR-PRO-12, BR-02.

1. User opens the profile.
2. User enters personal, academic, and professional information.
3. User uploads or generates a CV and any other allowed documents.
4. System recalculates completeness and shows missing required items.
5. User saves. Incomplete required items remain visible.
6. When required items are complete, apply and other profile-gated actions open.

**Alternate path:** User builds a CV in the CV builder, exports PDF, and attaches it as the default CV.

**Exception:** Invalid file type or size is rejected. The previous valid file remains in place.

### 4.2 Private document access

**Actors:** Document owner; employer reviewing an application; authorised staff.  
**Requirements:** FR-DOC-01 to FR-DOC-11, BR-26.

1. Caller requests a document from a screen they are allowed to open.
2. System checks that the caller owns the record, owns the opportunity, or holds staff permission.
3. System issues a short-lived download link.
4. System writes an access record for sensitive documents.

**Exception:** A guessed file identifier with no permission returns refusal. The file store itself is not public.

## 5. Opportunity and application workflows

### 5.1 Opportunity submission and publication

**Actors:** Employer; CASEC Administrator; system.  
**Requirements:** FR-OPP-01 to FR-OPP-18, BR-05, BR-09, BR-13.  
**Setting:** Opportunity approval mode.

**Main path, school review**

1. Verified employer creates a draft with category, title, description, requirements, deadline, location, instructions, optional eligibility, and optional questions.
2. Employer submits the listing.
3. Status becomes pending review.
4. CASEC reviews and approves.
5. Status becomes approved and published if the deadline is still open.
6. Eligible students and alumni can browse and apply.

**Main path, auto-approve**

1. Verified employer submits a complete listing.
2. System stores the listing as approved and published.
3. CASEC can still pause or remove it.

**Alternate paths**

- Employer saves a draft and returns later.
- Employer edits a pending or published listing. In school-review mode, a material edit to a published listing returns it to pending review.
- Employer withdraws or closes the listing. Existing applications remain.
- CASEC rejects with a reason. Employer may revise and resubmit.
- CASEC creates a centre-owned listing and publishes it immediately.
- Deadline passes. System marks the listing expired. New applications stop.

**Exceptions**

- Unverified employer cannot submit.
- Deadline in the past is refused at submission.
- Category not in the school list is refused.

**Notifications:** Submitted for review; approved; rejected; paused; expired reminder to employer if configured.

```text
draft -> pending_review -> approved/published -> expired
                     \-> rejected -> draft (revise)
published -> paused -> published
published -> withdrawn
published -> closed
auto-approve: draft -> approved/published
```

### 5.2 Browse, search, save, and recommend

**Actors:** Public visitor; student; alumni.  
**Requirements:** FR-PUB-02, FR-OPP-10 to FR-OPP-13, FR-SAV-01 to FR-SAV-04, FR-JRM-01 to FR-JRM-04, FR-SRC-01.

1. User searches or filters open approved opportunities.
2. User opens a listing and reads requirements.
3. Signed-in eligible user saves the listing.
4. System schedules deadline alerts for saved listings.
5. System shows recommendations that match profile and eligibility.
6. User dismisses a recommendation or applies.

Public visitors can browse and search. Save, recommend, and apply require sign-in.

### 5.3 Application submission

**Actors:** Student or alumni; system.  
**Requirements:** FR-APP-01 to FR-APP-08, FR-APP-16, FR-PRO-09, BR-02, BR-06, BR-07, BR-13.

**Preconditions:** Active verified account; complete required profile; opportunity approved and open; user eligible; no existing active application.

**Main path**

1. Applicant starts apply from the listing.
2. System checks verification, profile completeness, eligibility, deadline, and duplicate application.
3. Applicant reviews profile snapshot, answers custom questions, and attaches required documents.
4. Applicant confirms submission.
5. System stores the application as submitted, with snapshot and files.
6. Applicant sees confirmation.

**Alternate path:** Applicant saves a draft if the school enables drafts, then submits later while the listing is still open.

**Exceptions**

- Incomplete profile: apply is blocked, with a link to missing items.
- Ineligible: apply is blocked, with the failed rule.
- Deadline passed: apply is blocked unless an authorised exception exists.
- Duplicate: system opens the existing application.
- Upload failure: submission does not complete until required files are stored.

**Notifications:** Applicant confirmation; employer notice of a new application; administrator notice if that alert is enabled.

### 5.4 Application withdrawal

**Actors:** Applicant.  
**Requirements:** FR-APP-07.

1. Applicant opens the application.
2. If withdrawal is allowed at the current status, applicant confirms withdrawal.
3. Status becomes withdrawn. History is kept.
4. Employer is notified.

Withdrawal is refused after the configured cut-off, for example after selected, unless CASEC reopens it.

### 5.5 Employer recruitment and interviews

**Actors:** Employer; applicant; CASEC Administrator.  
**Requirements:** FR-REC-01 to FR-REC-12, FR-APP-09 to FR-APP-15, BR-08, BR-10.

**Main path**

1. Employer opens applications for one of the organisation's opportunities.
2. Employer filters, sorts, and opens an application.
3. Employer reviews snapshot, answers, and documents.
4. Employer sets under review, then shortlisted or rejected.
5. For shortlisted applicants, employer schedules an interview with time, mode, and instructions.
6. Applicant sees the interview and status.
7. Employer records the later decision: selected or rejected.
8. Each status change is stored with actor and time.

**CASEC oversight**

1. CASEC monitors applications across employers.
2. CASEC can pause the listing or add a centre note.
3. CASEC does not replace the employer's recruitment decision unless the listing is centre-owned.

**Exceptions:** Employer cannot open another organisation's applications. Applicant cannot see internal notes. Interview time clash for the same employer user is refused.

**Notifications:** Status change where applicant-visible; interview invitation, change, or cancellation.

```text
submitted -> under_review -> shortlisted -> interview_scheduled -> selected
                         \-> rejected
any active state -> withdrawn (by applicant, if allowed)
```

## 6. Counselling, case notes, and CV clinic

### 6.1 Counselling booking

**Actors:** Counsellor or CASEC Administrator; student; alumni if allowed.  
**Requirements:** FR-CNS-01 to FR-CNS-10.

1. Staff publish availability slots.
2. Eligible user selects a free slot and enters purpose.
3. Booking is created as pending, or as approved if the school uses auto-confirm.
4. Staff approve, reject, or propose a new time.
5. Approved bookings receive confirmation and a reminder before the start time.
6. After the meeting, staff mark the booking completed, or cancelled if it did not occur.

**Alternate path:** User cancels within the notice period. The slot returns to available.

**Exceptions:** Taken slot is refused. Pending verification blocks booking when student verification is on. Guest booking, if enabled, can later be claimed by a new account with the same email.

**Notifications:** Request received; approved; rejected; rescheduled; reminder; cancelled.

### 6.2 Case notes and at-risk handling

**Actors:** Counsellor; CASEC Administrator; system.  
**Requirements:** FR-CASE-01 to FR-CASE-07, BR-19.

1. Counsellor opens a student or alumni record.
2. Counsellor writes a private case note and optional follow-up task.
3. Counsellor sets or clears an at-risk flag with a reason.
4. System also raises automatic at-risk indicators from configured rules.
5. Staff work the at-risk list and record follow-up.

Students, alumni, and employers never see this workflow. Access is audited.

### 6.3 CV builder and CV clinic

**Actors:** Student or alumni; counsellor or reviewer.  
**Requirements:** FR-CV-01 to FR-CV-07, FR-CLC-01 to FR-CLC-06.

**Builder**

1. User creates a CV from a template.
2. User completes sections and previews.
3. User exports PDF and may set the CV as default.

**Clinic**

1. User submits a CV to the clinic.
2. Reviewer claims the case and records comments.
3. Reviewer marks needs revision or accepted.
4. User revises and resubmits if needed.
5. History remains available to the user and authorised reviewers.

## 7. SIWES / industrial training workflow

**Actors:** Student; CASEC Administrator; host employer.  
**Requirements:** FR-SIW-01 to FR-SIW-12.  
**Setting:** SIWES module on. Campus label comes from the overlay.

**Main path**

1. Eligible student submits a placement request.
2. CASEC reviews and approves or rejects the request.
3. Student records secured placement details and documents.
4. CASEC confirms the placement.
5. Student writes logbook entries during the placement.
6. Mid-point check is completed by student and reviewer.
7. Student submits the final report.
8. Host employer submits an evaluation. If the employer is not on the portal, CASEC records the evaluation from the received form.
9. CASEC marks the placement complete or incomplete, with remarks.

```text
requested -> request_approved -> placement_submitted -> placement_confirmed
         -> in_progress -> midpoint_done -> final_submitted -> evaluated -> completed
requested or placement_submitted -> rejected
```

**Exceptions:** Unverified students cannot start SIWES when verification is on. Missing required documents block the next stage. Only the owning student, assigned evaluator, and authorised staff can open SIWES files.

**Notifications:** Request decision; placement confirmation; mid-point due; report received; evaluation received; completion.

## 8. Trainee seasons, readiness, outcomes, alumni

### 8.1 Graduate-trainee season

**Actors:** CASEC Administrator; employer; student or alumni.  
**Requirements:** FR-TRN-01 to FR-TRN-07.

1. CASEC creates a season with dates, employers, and eligibility rules.
2. Employers attach or create opportunities in the season.
3. Listings follow the normal approval path.
4. Eligible users see the season and apply.
5. Ineligible users see the failed rule.
6. CASEC closes the season. New applications stop. Reports remain available.

### 8.2 Readiness score

**Actors:** System; student; CASEC Administrator.  
**Requirements:** FR-RDY-01 to FR-RDY-06, BR-20.

1. System recalculates a student's score when profile, CV, SIWES, engagement, or applications change.
2. Student sees the score and missing actions.
3. Staff see department and school roll-ups.
4. Employers do not see scores.

### 8.3 Outcome survey

**Actors:** Alumni; CASEC Administrator; system.  
**Requirements:** FR-OUT-01 to FR-OUT-06.

1. At 6 months and at 12 months after graduation, the system opens a survey and notifies the alumnus.
2. Alumni submit destination and optional organisation.
3. Alumni may update the response during the open window.
4. Staff view response rates and summaries by department and year.

### 8.4 Alumni directory and mentoring

**Actors:** Alumni; student; CASEC Administrator.  
**Requirements:** FR-DIR-01 to FR-DIR-09.

1. Alumni opt in and choose visible fields.
2. Signed-in students and alumni search the directory.
3. A student requests mentoring.
4. Mentor accepts or declines.
5. Confirmed sessions receive reminders.
6. CASEC can hide a directory entry or mentoring offer after a report.

Directory data comes from live alumni records.

## 9. Content, events, and resources

**Actors:** CASEC Administrator; public visitor; signed-in user.  
**Requirements:** FR-EVT-01 to FR-EVT-04, FR-RES-01, FR-RES-02, FR-CMS-01 to FR-CMS-05.

1. Administrator creates an event, resource, announcement, or guidance page.
2. Administrator publishes it to the public site or to a role.
3. Users browse published items.
4. After an event, administrator may add recording, summary, and gallery.

This release lists events. It does not register attendees, manage a waitlist, or check people in.

## 10. Administration, reporting, and configuration

### 10.1 Daily centre operations

**Actors:** CASEC Administrator.  
**Requirements:** FR-DSH-01 to FR-DSH-08.

1. Administrator opens the dashboard.
2. Dashboard shows user totals, pending employer reviews, pending listings, pending verifications if enabled, application statistics, counselling load, SIWES queue, clinic queue, and recent activity.
3. Administrator opens the matching work queue and completes the decision workflow.
4. Figures match the records behind the same filters.

### 10.2 Reporting

**Actors:** Authorised administrator.  
**Requirements:** FR-RPT-01 to FR-RPT-11.

1. Administrator selects a report, date range, and filters.
2. System calculates figures from source records.
3. Administrator views tables and charts.
4. Administrator exports CSV or PDF.
5. Export contains only permitted fields. The export action is audited.

### 10.3 System configuration

**Actors:** System Administrator.  
**Requirements:** FR-CFG-01 to FR-CFG-09, FR-CUS-01 to FR-CUS-11.

1. System Administrator opens settings.
2. Administrator changes a setting, category, role permission, or overlay value.
3. System validates the change.
4. System stores the change and writes an audit record.
5. The new behaviour applies to later requests. Existing records keep their history.

Turning student verification on does not delete accounts. Unverified students who do not match the list become pending for gated functions. Turning it off opens gated functions for email-verified students who meet the ordinary registration rules.

Changing listing approval from school review to auto-approve affects new submissions. Listings already pending remain pending until CASEC decides.

### 10.4 Student or alumni list import

**Actors:** CASEC Administrator.  
**Requirements:** FR-VER-04, FR-MIG-01 to FR-MIG-05.

1. Administrator downloads the CSV template.
2. Administrator uploads the file.
3. System validates rows and shows accepted and rejected rows.
4. Accepted rows become the matching list.
5. Import history stores actor, time, counts, and the error report.

The same pattern is used for migration of employers, open opportunities, and alumni.

## 11. Notification workflow

**Actors:** System; recipient.  
**Requirements:** FR-NTF-01 to FR-NTF-15, BR-15, BR-25.

1. A workflow reaches a notifiable event.
2. System creates one in-portal notification if one does not already exist for that event and recipient.
3. System queues email if the event requires email and the user has not opted out of a non-essential message.
4. Delivery failure is logged and retried. The original transaction stays successful.
5. User reads the in-portal notice and can open the related record.

Messages name the event and the record. They do not include passwords, tokens, case notes, or full document contents.

## 12. Privacy request workflow

**Actors:** User; CASEC Administrator.  
**Requirements:** FR-PRV-05 to FR-PRV-08.

1. User submits an access, correction, or deletion request.
2. Administrator verifies the requester.
3. For access, administrator produces an export of the user's personal data.
4. For correction, administrator or the user updates allowed fields.
5. For deletion, administrator deactivates the account and removes or anonymises data that retention rules allow. Application history, audit records, and legal holds remain where required.
6. The request and outcome are recorded.

## 13. School onboarding and release workflow

**Actors:** Platform maintainer; school IT; System Administrator.  
**Requirements:** FR-CUS-11, NFR-DEP-01 to NFR-DEP-07.  
**Design:** Document 03.

1. Copy the platform template into the school's repository.
2. Fill school overlay: name, domain, theme, copy, departments, modules.
3. Create the school's Railway project, Postgres database, and environment secrets.
4. Create the school's private R2 bucket.
5. Run migrations and seed campus lists plus the first System Administrator.
6. Attach the custom domain. Confirm automatic TLS.
7. Configure Resend sender identity for the school.
8. Import source data if files exist.
9. School staff complete acceptance tests in Document 01.
10. Release to production.

Later core updates are pulled into the school repository. Overlay files stay local.

## 14. Incident and recovery workflows

### 14.1 Application error

1. User sees a clear error and a way to retry or return.
2. System logs the error without secrets.
3. Submitted records already committed remain stored.
4. Staff investigate from logs and audit records.

### 14.2 Restore

1. School IT identifies the last good backup.
2. IT restores Postgres according to the documented procedure.
3. IT confirms R2 objects required by restored records.
4. IT runs a smoke check: sign-in, opportunity list, one application read, one document download.
5. IT records the restore test or incident restore.

## 15. State catalogues

### 15.1 Account status

`unverified` → `active`  
`unverified` → `pending_verification` when student or alumni verification is on and matching fails  
`pending_verification` → `active` or `rejected`  
`active` → `suspended` → `active`  
`active` or `suspended` → `deactivated`

### 15.2 Employer status

`incomplete` → `pending_review` → `approved`  
`pending_review` → `rejected`  
`approved` → `suspended` or `deactivated`  
`approved` → `pending_review` after a material identity change, if that rule is on

### 15.3 Opportunity status

See section 5.1.

### 15.4 Application status

See section 5.5.

### 15.5 Booking status

`pending` → `approved` → `completed`  
`pending` → `rejected`  
`approved` → `rescheduled` → `approved`  
`pending` or `approved` → `cancelled`

### 15.6 SIWES status

See section 7.

### 15.7 CV clinic status

`submitted` → `in_review` → `needs_revision` → `submitted`  
`in_review` → `accepted`

## 16. Cross-workflow gates

| Gate | Blocks |
|---|---|
| Email unverified | All restricted functions |
| Account suspended or deactivated | Sign-in to restricted functions |
| Student verification on and account pending or rejected | Apply, counselling booking, SIWES start, CV clinic submit |
| Required profile incomplete | Apply |
| Employer not approved | Publish opportunities; view applicant documents |
| Opportunity not approved, expired, withdrawn, or closed | New applications |
| Applicant ineligible | Apply |
| Module off | That module's screens and actions |
| Caller lacks permission | The protected read or write |

## 17. End-to-end scenarios used for acceptance

1. **Student hire path:** register, verify, complete profile, receive a recommendation, save a job, apply, attend interview, receive selected status.
2. **Verification path:** setting on, unmatched student uploads evidence, CASEC approves, student applies.
3. **Employer path:** register, upload CAC pack, CASEC approves, submit listing, listing approved or auto-approved, review applicants, schedule interview.
4. **Counselling path:** staff publish slots, student books, staff approve, reminder is sent, counsellor writes a private case note.
5. **SIWES path:** request, placement, logbook, mid-point, final report, employer evaluation, completion.
6. **Alumni path:** convert or register, report 6-month outcome, opt into directory, accept a mentoring request.
7. **Admin path:** dashboard queues, approve employer, review listing, export a filtered report, inspect audit records.
8. **School copy path:** overlay brand and modules, custom domain with TLS, isolated data.

These scenarios cover the acceptance table in Document 01.
