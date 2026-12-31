# CASEC Career Services Platform
## Development Plan

| Field | Value |
|---|---|
| Document ID | CASEC-DP-004 |
| Title | Development Plan |
| Version | 1.0 |
| Status | Implementation plan for the rewrite |
| Date | 31 December 2026 |
| Covers | Document 01 Requirements; Document 02 Workflows; Document 03 System Design |

This plan turns the agreed specification into sequenced build work. It covers every in-scope requirement, workflow, and design decision. It does not start implementation by itself.

The three specification documents remain the source of truth for what the product is. This plan is the source of truth for how the product is built, in what order, and how completion is proved.

---

## 1. Purpose

Build the CASEC rewrite as a secure, customisable, per-school career platform on Railway, Postgres, Cloudflare R2, Better Auth, and Resend.

The current CASEC application is a reference for career-centre purpose and campus language. It is not the codebase to harden in place. Authorization, file privacy, and several agreed modules are not production-ready there.

## 2. Planning assumptions

| Item | Assumption |
|---|---|
| Team | 3 engineers: one platform/backend, one product/frontend, one full-stack who also owns QA automation. One part-time reviewer for accessibility and acceptance. |
| Start | After this plan is accepted |
| Duration | 28 calendar weeks to first-school production, including hardening and acceptance |
| Delivery model | Template repository plus school overlay. First live copy is CASEC |
| Environments | Local, school testing, school production |
| Data | CSV import if source files exist; otherwise seed configuration and start clean |
| Out of scope | SSO, NDA live sync, SMS, WhatsApp, event registration/waitlist/check-in, employer badges/reviews, low-data PWA, alumni referral lane, multi-tenant hosting |

If the team is smaller, keep the phase order and extend the calendar. Do not skip kernel, authorisation, or private files to reach screens earlier.

## 3. Build principles

1. Kernel before features. Sessions, permissions, settings, audit, files, and jobs exist before career modules.
2. Server enforcement on every restricted read and write.
3. School names, colours, and department lists stay in the overlay.
4. Verification and listing-approval modes are built in full and controlled by settings.
5. A module is unfinished until its workflow, notifications, audit, permissions, and tests pass.
6. Public pages never expose profiles, CVs, matric numbers, applications, or case notes.
7. Each phase ends with a working vertical slice on the testing environment, not only local screens.

## 4. Workstreams

| Workstream | Owns |
|---|---|
| Platform | Repository, overlay loader, Railway, Postgres, Better Auth, R2, Resend, jobs, backups, deploy |
| Identity | Registration, verification, roles, account lifecycle, staff invite |
| Career core | Profiles, employers, opportunities, applications, interviews, search |
| Engagement | Notifications, saved jobs, recommendations, counselling, case notes, CV tools |
| Campus processes | SIWES, trainee seasons, alumni, mentoring, outcomes, readiness |
| Operations | Dashboard, reports, CMS, import, customiser, privacy requests |
| Quality | Tests, accessibility, performance, restore, acceptance |

Workstreams run in parallel after Phase 1. Feature workstreams do not merge to testing until the kernel gates in Phase 1 are green.

## 5. Phase overview

| Phase | Weeks | Name | Outcome |
|---|---|---|---|
| P0 | 1 | Mobilise | Repo, environments, seed overlay, decision log for open items |
| P1 | 2–5 | Kernel | Auth, RBAC, settings, audit, private files, jobs, overlay theme |
| P2 | 5–7 | Identity and verification | All account workflows, optional verification fully built |
| P3 | 7–8 | Profiles and documents | Student/alumni profiles, completeness, private packs |
| P4 | 8–10 | Employers and opportunities | CAC review, listing modes, public browse and search |
| P5 | 10–12 | Applications and recruitment | Apply, statuses, interviews, CASEC oversight |
| P6 | 12–14 | Notifications, saved jobs, recommendations | Closed communication and discovery loop |
| P7 | 14–16 | Counselling, case notes, CV tools | Guidance operations |
| P8 | 16–19 | SIWES, seasons, alumni, outcomes, readiness | Campus differentiators |
| P9 | 19–22 | Content, dashboard, reports, customiser, import | Centre operations complete |
| P10 | 22–25 | Hardening | Security, accessibility, performance, backup restore |
| P11 | 25–28 | First-school acceptance and launch | CASEC production on its domain |

Phases overlap by one week where the next phase depends only on completed kernel or identity pieces.

```text
P0 Mobilise
 └─ P1 Kernel
     ├─ P2 Identity
     │   └─ P3 Profiles
     │       └─ P4 Employers and opportunities
     │           └─ P5 Applications
     │               └─ P6 Notifications and recommendations
     ├─ P7 Counselling and CV tools     (after P2 gates)
     ├─ P8 Campus processes            (after P3–P5 as needed)
     └─ P9 Operations                  (after modules it reports on)
         └─ P10 Hardening
             └─ P11 Launch
```

## 6. Phase plans

### P0 — Mobilise (week 1)

**Goal:** A deployable empty template with school overlay and environments.

**Work**

- Create the template repository and folder layout from Document 03 section 5.
- Add TypeScript, Next.js, Tailwind, lint, and test runners.
- Create local Postgres, and Railway testing project with Postgres.
- Create a private R2 bucket for testing.
- Create Resend testing sender.
- Add `school/` overlay for the first CASEC copy: name, placeholder logo, colours, departments, module flags.
- Add environment variable documentation. No secrets in git.
- Record defaults for Document 01 open items until CASEC confirms them.
- Write the first deploy and local-run notes.

**Requirements covered:** NFR-DEP-01, NFR-DEP-02, NFR-DEP-04, NFR-MNT-02, FR-CUS-10, FR-CUS-11 (skeleton).

**Exit criteria**

- A developer can run the app locally and deploy the empty shell to Railway testing.
- Overlay values render school name. Core files contain no CASEC/RUN colour literals.
- Testing secrets are only in the environment.

### P1 — Kernel (weeks 2–5)

**Goal:** Secure platform services that every later module uses.

**Work**

- Better Auth email/password, email verification, password reset, password change, session cookies, logout, session expiry.
- Password policy, login rate limit, and lockout.
- `accounts` roles: student, alumni, employer, counsellor, CASEC administrator, system administrator.
- Permission matrix and server guards. No client-trusted role cookie.
- Settings service for every switch in Document 01 section 7.
- Module registry: off modules disappear and are refused by the server.
- Append-only audit service.
- Document service: type/size/signature checks, R2 signed upload and download, access logging.
- Job table, worker, idempotent notification enqueue, Resend adapter.
- Configuration service reading overlay plus database settings.
- Root layout, theme tokens, public shell, role layout shells, labelled form primitives, table/pagination primitives.
- Health endpoint, structured logs without secrets.
- Seed first system administrator by invitation or secure bootstrap command.

**Requirements covered:** FR-ACC-04 to FR-ACC-07, FR-ACC-16, FR-ACC-17, FR-RBAC-01 to FR-RBAC-04, FR-RBAC-09 to FR-RBAC-11, FR-DOC-01 to FR-DOC-04, FR-DOC-07 to FR-DOC-10, FR-AUD-01, FR-AUD-07 to FR-AUD-10, FR-CFG-02, FR-CFG-03, FR-CFG-08, FR-NTF-08, FR-NTF-09, FR-NTF-11, NFR-SEC-01 to NFR-SEC-09, NFR-SEC-12 to NFR-SEC-16, NFR-INT-01 to NFR-INT-03, NFR-LOG-01, NFR-LOG-07.

**Workflows covered:** Document 02 sections 3.4, 4.2, 11 (mechanism), 2 (shared rules).

**Exit criteria**

- Sign-in, verification, reset, and logout work.
- A student session cannot open an admin route or API.
- A private file cannot be downloaded without permission.
- Changing a setting is audited.
- Email sends from the job worker.

### P2 — Identity and verification (weeks 5–7)

**Goal:** Every account path in Document 02 section 3 works, including verification switched off and on.

**Work**

- Student, alumni, and employer registration with privacy consent.
- Staff invitation for counsellor, CASEC administrator, and system administrator.
- Account update, preferences, suspend, deactivate, reactivate, role change.
- Admin user search, filter, pagination.
- Student and alumni CSV import, templates, row errors, import history.
- Matric and name matching.
- Pending evidence upload and CASEC review queue.
- Verification setting on/off behaviour and gated functions.
- Alumni as a separate role. Conversion can be stubbed until P8 if the role and gates exist now.
- Account and verification notifications.
- Security audit events for account lifecycle.

**Requirements covered:** FR-ACC-01 to FR-ACC-03, FR-ACC-08 to FR-ACC-15, FR-VER-01 to FR-VER-11, FR-ALU-01, FR-ALU-03, FR-PRV-02, FR-PRV-04, FR-EMP-01, FR-EMP-02 (registration start), BR-01, BR-16, BR-17, BR-27.

**Workflows covered:** Document 02 sections 3.1, 3.2 (registration), 3.3 (registration start), 3.5, 10.4.

**Exit criteria**

- Verification off: verified student reaches the dashboard.
- Verification on: matched student proceeds; unmatched student is pending and blocked from gated actions; admin approve/reject works.
- Staff roles cannot be self-registered.
- Suspended user cannot use restricted functions.
- Document 02 scenario 2 passes with the setting on.

### P3 — Profiles and documents (weeks 7–8)

**Goal:** Students and alumni can complete private professional profiles.

**Work**

- Profile fields: personal, academic, professional.
- Completeness calculation and missing-item display.
- CV and supporting document upload, replace, remove.
- Admin profile search and filter.
- Profile privacy: no public profile reads.
- Campus lists from overlay: departments, levels, grading scale.

**Requirements covered:** FR-PRO-01 to FR-PRO-08, FR-PRO-10 to FR-PRO-12, FR-DOC-11 student/alumni packs, BR-02, BR-12, BR-28.

**Workflows covered:** Document 02 section 4.1.

**Exit criteria**

- Incomplete required profile is visible to the owner.
- Another student cannot read the profile or CV.
- Admin can find a profile by department and completeness.

### P4 — Employers and opportunities (weeks 8–10)

**Goal:** Verified employers can submit listings. Public users can browse approved open listings. Both approval modes work.

**Work**

- Employer organisation profile and CAC document pack.
- CASEC employer review: approve, reject, suspend, deactivate.
- Optional organisation team members behind the setting, default off until confirmed.
- Material identity change returns to review if enabled.
- Opportunity draft, submit, categories, questions, eligibility, deadline.
- Approval mode `school_review` and `auto_approve`. Auto-approve stores the listing as approved.
- Centre-owned listings.
- Pause, reject, withdraw, close, expire job.
- Public list and detail for approved unexpired listings.
- Search, filter, sort, pagination.
- Employer and opportunity notifications.
- Admin employer and listing queues.

**Requirements covered:** FR-EMP-01 to FR-EMP-11, FR-OPP-01 to FR-OPP-18, FR-PUB-02, FR-PUB-07, FR-SRC-01, FR-SRC-02, FR-SRC-04 to FR-SRC-07, FR-CFG-04, BR-03 to BR-05, BR-09, BR-13.

**Workflows covered:** Document 02 sections 3.3, 5.1, 5.2 (browse/search).

**Exit criteria**

- Unapproved employer cannot publish.
- School-review listing stays hidden until CASEC approves.
- Auto-approve listing is public and stored as approved.
- Expired listing leaves the open list.
- Document 02 scenario 3 reaches published listing.

### P5 — Applications and recruitment (weeks 10–12)

**Goal:** Eligible users can apply. Employers can recruit. CASEC can oversee.

**Work**

- Apply flow with profile review, questions, documents, validation.
- Gates: verification, completeness, eligibility, deadline, duplicate, listing status.
- Deadline exception by authorised staff.
- Snapshot of profile, answers, and files.
- Applicant list, status tracking, withdrawal.
- Employer application inbox, filter, sort, document view, internal notes hidden from applicants.
- Statuses and history.
- Interview schedule, reschedule, cancel.
- CASEC monitor, pause listing, centre note.
- Employer CSV export of own applications.
- Cross-organisation denial tests.

**Requirements covered:** FR-APP-01 to FR-APP-16, FR-REC-01 to FR-REC-12, FR-PRO-09, FR-DOC-05, FR-DOC-06, FR-RBAC-05, FR-RBAC-06, FR-SRC-08, BR-06 to BR-08, BR-10, BR-22.

**Workflows covered:** Document 02 sections 5.3, 5.4, 5.5.

**Exit criteria**

- Late apply is blocked unless an exception exists.
- Employer A cannot open employer B applications.
- Status change is historised and applicant-visible where required.
- Document 02 scenarios 1 and 3 complete through interview and selected status.

### P6 — Notifications, saved jobs, recommendations (weeks 12–14)

**Goal:** Users receive one correct notice per event, and discovery features work.

**Work**

- Complete notification catalogue from FR-NTF.
- In-app history, read state, preferences for non-essential mail.
- Duplicate prevention.
- Saved jobs and unsave.
- Deadline alerts at configured windows; stop conditions.
- Recommendation matcher, reasons, dismissals, eligibility filter.
- Email branding from overlay.

**Requirements covered:** FR-NTF-01 to FR-NTF-15, FR-SAV-01 to FR-SAV-04, FR-JRM-01 to FR-JRM-04, FR-CUS-08, BR-15, BR-25.

**Workflows covered:** Document 02 sections 5.2, 11.

**Exit criteria**

- Application submit creates one applicant notice and one employer notice.
- Saved job alert fires once per window.
- Recommendations exclude applied, expired, and ineligible listings.

### P7 — Counselling, case notes, CV tools (weeks 14–16)

**Goal:** Career guidance operations work, with private staff records.

**Work**

- Availability slots, booking, approve/reject/reschedule/cancel/complete.
- Double-booking prevention, reminders, optional guest booking behind setting (default off until confirmed).
- Alumni counselling behind setting (default off until confirmed).
- Case notes, follow-up tasks, manual and automatic at-risk flags.
- CV builder: sections, templates, preview, PDF export, default CV.
- CV clinic: submit, claim, comment, needs revision, resubmit, accept.
- Counsellor dashboard shell.
- Module-off behaviour for counselling and clinic.

**Requirements covered:** FR-CNS-01 to FR-CNS-10, FR-CASE-01 to FR-CASE-07, FR-CV-01 to FR-CV-07, FR-CLC-01 to FR-CLC-06, FR-RBAC-07, BR-19, BR-21.

**Workflows covered:** Document 02 sections 6.1, 6.2, 6.3.

**Exit criteria**

- Two users cannot take the same slot.
- Student cannot read case notes.
- Clinic resubmission keeps history.
- Document 02 scenario 4 passes.

### P8 — Campus processes (weeks 16–19)

**Goal:** SIWES, trainee seasons, alumni directory, mentoring, outcomes, and readiness all work.

**Work**

- SIWES request, review, placement, logbook, mid-point, final report, employer evaluation, completion.
- Private SIWES files and assigned-evaluator access.
- Campus label for SIWES/IT from overlay.
- Trainee season create, eligibility, attach listings, close.
- Alumni conversion from student, close student-only actions, alumni profile fields.
- Directory opt-in, field visibility, search, moderation.
- Mentoring request, accept/decline, reminders.
- Outcome surveys at 6 and 12 months, staff summaries.
- Readiness calculation, student view, department roll-up, employer denial.
- Module flags for each of these areas.

**Requirements covered:** FR-SIW-01 to FR-SIW-12, FR-TRN-01 to FR-TRN-07, FR-ALU-02, FR-ALU-04 to FR-ALU-06, FR-DIR-01 to FR-DIR-09, FR-OUT-01 to FR-OUT-06, FR-RDY-01 to FR-RDY-06, BR-18, BR-20.

**Workflows covered:** Document 02 sections 3.2 (conversion), 7, 8.

**Exit criteria**

- Document 02 scenarios 5 and 6 pass.
- Closed season rejects new applications.
- Employer cannot see readiness scores.
- Directory shows only opted-in live records.

### P9 — Content, operations, customiser, import (weeks 19–22)

**Goal:** CASEC can run the centre from the portal, and a school copy can be branded and loaded.

**Work**

- Public home, about, contact, legal pages from overlay and CMS.
- Events listing, including past-event summary fields. No registration.
- Resources and videos.
- Announcements and guidance pages.
- Role dashboards and CASEC dashboard queues and figures.
- Reports: users, employers, opportunities, applications, interviews, appointments, SIWES, seasons, clinic, readiness, outcomes.
- Filters, charts, tables, CSV and PDF export.
- System settings screens, category management, status labels, overlay customiser: brand, copy, nav, modules, campus language, dashboard labels, auth screens, email branding, section order, custom CSS, dark mode.
- Privacy export, correction, deletion request handling.
- Migration imports: students, employers, opportunities, alumni; application history only if usable.
- Invitation to set password for imported users.

**Requirements covered:** FR-PUB-01, FR-PUB-03 to FR-PUB-06, FR-EVT-01 to FR-EVT-04, FR-RES-01, FR-RES-02, FR-CMS-01 to FR-CMS-05, FR-DSH-01 to FR-DSH-09, FR-RPT-01 to FR-RPT-11, FR-CFG-01, FR-CFG-05 to FR-CFG-07, FR-CFG-09, FR-CUS-01 to FR-CUS-09, FR-PRV-01, FR-PRV-03, FR-PRV-05 to FR-PRV-08, FR-MIG-01 to FR-MIG-05, FR-SRC-03, FR-AUD-02 to FR-AUD-06, FR-AUD-11, NFR-INT-05.

**Workflows covered:** Document 02 sections 9, 10, 12, 13 (overlay and import parts).

**Exit criteria**

- Admin publishes an announcement without a code change.
- Dashboard figures match the filtered source list.
- Report export respects permissions.
- Customiser changes logo, colour, and a module flag on the testing deploy.
- A sample CSV import produces an error report and invited users.
- Document 02 scenario 7 passes.

### P10 — Hardening (weeks 22–25)

**Goal:** Non-functional requirements are proved, not assumed.

**Work**

- Authorisation test pack for every role and cross-organisation case.
- Direct object reference tests for profiles, applications, files, case notes.
- CSRF, XSS, injection, and header checks.
- Rate-limit checks on auth endpoints.
- Accessibility pass on core flows to WCAG 2.2 AA target.
- Responsive pass on phone, tablet, desktop.
- Browser pass on Chrome, Edge, Firefox, Safari.
- Performance measurement against 3-second page and 2-second search targets.
- Index review for lists, dashboards, reports.
- Backup configuration, restore procedure, restore test including R2 key check.
- Monitoring and alert wiring.
- Log redaction review.
- Licence inventory.
- Update Documents 01–03 if implementation required a recorded design change.

**Requirements covered:** all NFR-SEC, NFR-PER, NFR-AVL, NFR-USE, NFR-ACC, NFR-CMP, NFR-SCL, NFR-DAT, NFR-PRI, NFR-MNT, NFR-BKP, NFR-LOG, NFR-LEG, NFR-DEP items not already closed.

**Workflows covered:** Document 02 sections 14.1, 14.2.

**Exit criteria**

- Restore test completed and recorded.
- No critical authorisation defect remains open.
- Core flows work on supported browsers and mobile width.
- Performance targets measured on the testing environment that matches production shape.

### P11 — First-school acceptance and launch (weeks 25–28)

**Goal:** CASEC accepts the portal and it runs on the school domain.

**Work**

- Fill production overlay with confirmed CASEC brand, copy, departments, legal text.
- Provision production Railway, Postgres, R2, Resend, domain, TLS.
- Separate production secrets.
- Import production source files if they exist.
- Seed production system administrator and CASEC administrators.
- Run Document 01 acceptance table and Document 02 scenarios 1–8.
- Train CASEC staff on queues, verification, settings, reports.
- Soft launch, then production open.
- Record backup schedule and restore owner.

**Requirements covered:** FR-CUS-11, NFR-DEP-03 to NFR-DEP-07, NFR-AVL-01, NFR-AVL-02, acceptance table in Document 01 section 12.

**Workflows covered:** Document 02 sections 13, 17.

**Exit criteria**

- Acceptance table passed or remaining items signed as deferred with owner and date.
- HTTPS on the school domain.
- Isolation confirmed: this deploy uses only this school’s database and bucket.
- Production smoke checks pass: home, sign-in, opportunity list, authorised document download.

## 7. Requirement coverage matrix

Every functional area is assigned a primary phase. Later phases may add notifications, reports, or dashboard counts for that area.

| Requirement area | IDs | Primary phase | Also completed in |
|---|---|---|---|
| Public portal | FR-PUB-01 to FR-PUB-07 | P4 for listings; P9 for full public site | P1 shell |
| Accounts | FR-ACC-01 to FR-ACC-17 | P2 | P1 auth core |
| Roles and access | FR-RBAC-01 to FR-RBAC-11 | P1 | Each module adds its permission checks |
| Student verification | FR-VER-01 to FR-VER-11 | P2 | P9 import polish |
| Alumni accounts | FR-ALU-01 to FR-ALU-06 | P2 role; P8 conversion and graduate profile | |
| Profiles | FR-PRO-01 to FR-PRO-12 | P3 | P5 snapshot on apply |
| Employers | FR-EMP-01 to FR-EMP-11 | P4 | P2 registration start |
| Opportunities | FR-OPP-01 to FR-OPP-18 | P4 | P8 season attachment |
| Applications | FR-APP-01 to FR-APP-16 | P5 | |
| Recruitment and interviews | FR-REC-01 to FR-REC-12 | P5 | |
| Saved jobs and alerts | FR-SAV-01 to FR-SAV-04 | P6 | |
| Recommendations | FR-JRM-01 to FR-JRM-04 | P6 | |
| Search | FR-SRC-01 to FR-SRC-09 | P4 opportunity search; remaining searches with each module | P9 admin search polish |
| Notifications | FR-NTF-01 to FR-NTF-15 | P6 catalogue | Each module emits its events from the phase that builds it |
| Counselling | FR-CNS-01 to FR-CNS-10 | P7 | |
| Case notes | FR-CASE-01 to FR-CASE-07 | P7 | |
| Events, resources, CMS | FR-EVT, FR-RES, FR-CMS | P9 | |
| CV builder | FR-CV-01 to FR-CV-07 | P7 | |
| CV clinic | FR-CLC-01 to FR-CLC-06 | P7 | |
| SIWES | FR-SIW-01 to FR-SIW-12 | P8 | |
| Trainee seasons | FR-TRN-01 to FR-TRN-07 | P8 | |
| Readiness | FR-RDY-01 to FR-RDY-06 | P8 | |
| Alumni directory and mentoring | FR-DIR-01 to FR-DIR-09 | P8 | |
| Outcomes | FR-OUT-01 to FR-OUT-06 | P8 | |
| Dashboard | FR-DSH-01 to FR-DSH-09 | P9 | Role shells earlier |
| Reports | FR-RPT-01 to FR-RPT-11 | P9 | |
| Documents | FR-DOC-01 to FR-DOC-11 | P1 mechanism; packs in P2–P8 | |
| Configuration | FR-CFG-01 to FR-CFG-09 | P1 settings core; P9 admin screens | |
| Audit | FR-AUD-01 to FR-AUD-11 | P1 mechanism; each module writes its events | |
| Privacy | FR-PRV-01 to FR-PRV-08 | P2 consent; P9 requests | P10 review |
| Customisation | FR-CUS-01 to FR-CUS-11 | P1 overlay loader; P9 customiser | P11 production overlay |
| Migration | FR-MIG-01 to FR-MIG-05 | P9 | P11 production import |

Business rules BR-01 to BR-28 are implemented in the same phases as the workflows they constrain, and are retested in P10 and P11.

## 8. Workflow coverage matrix

| Document 02 workflow | Phase |
|---|---|
| 2 Shared process rules | P1, enforced thereafter |
| 3.1 Student registration | P2 |
| 3.2 Alumni registration and conversion | P2 registration; P8 conversion |
| 3.3 Employer registration and approval | P2 start; P4 approval |
| 3.4 Sign-in, session, logout, recovery | P1 |
| 3.5 Account administration | P2 |
| 4.1 Profile completion | P3 |
| 4.2 Private document access | P1, used by later packs |
| 5.1 Opportunity submission and publication | P4 |
| 5.2 Browse, search, save, recommend | P4 browse; P6 save and recommend |
| 5.3 Application submission | P5 |
| 5.4 Application withdrawal | P5 |
| 5.5 Recruitment and interviews | P5 |
| 6.1 Counselling booking | P7 |
| 6.2 Case notes and at-risk | P7 |
| 6.3 CV builder and clinic | P7 |
| 7 SIWES lifecycle | P8 |
| 8.1 Trainee season | P8 |
| 8.2 Readiness score | P8 |
| 8.3 Outcome survey | P8 |
| 8.4 Directory and mentoring | P8 |
| 9 Content, events, resources | P9 |
| 10.1 Daily centre operations | P9 |
| 10.2 Reporting | P9 |
| 10.3 System configuration | P1 service; P9 screens |
| 10.4 List import | P2 verification lists; P9 full migration |
| 11 Notification workflow | P1 mechanism; P6 complete catalogue |
| 12 Privacy request | P9 |
| 13 School onboarding and release | P0 skeleton; P11 production |
| 14 Incident and recovery | P10 |
| 15 State catalogues | Implemented with each owning phase |
| 16 Cross-workflow gates | P1–P5, retested in P10 |
| 17 Acceptance scenarios | P11, with earlier phase rehearsals |

## 9. Design coverage matrix

| Document 03 section | Phase |
|---|---|
| 2–4 Context, stack, modular monolith | P0–P1 |
| 5 Repository and overlay | P0, completed in P9/P11 |
| 6 Module map and flags | P1 registry; modules in later phases |
| 7 Runtime configuration | P0–P1 |
| 8 Data design | Schema introduced per phase; integrity from first table |
| 9 Authentication and sessions | P1 |
| 10 Authorisation | P1, extended per module |
| 11 Application services | One service per module as that module is built |
| 12 Interfaces and file sequence | P1 files; screens per module |
| 13 File storage | P1 |
| 14 Jobs and notifications | P1 worker; P6 catalogue |
| 15 Recommendations and readiness | P6 and P8 |
| 16 Reporting | P9 |
| 17 Customisation engine | P1 loader; P9 customiser |
| 18 Security | P1 baseline; P10 proof |
| 19 Privacy | P2 and P9 |
| 20 Performance | Indexes per module; P10 measurement |
| 21 Availability, backup, recovery | P10–P11 |
| 22 Deployment | P0 testing; P11 production |
| 23 Observability | P1 health/logs; P10 alerts |
| 24 Testing | Continuous; P10–P11 gates |
| 25 Migration | P9–P11 |
| 26 Maintainability | All phases |
| 27 Deferred adapters | Not built; no SSO/NDA/SMS work in this plan |
| 28 Implementation sequence | This plan expands that sequence |

## 10. Schema introduction order

Tables are added in the phase that first needs them. Foreign keys are created with the tables, not later.

| Phase | Tables |
|---|---|
| P1 | users, sessions, accounts, settings, categories, documents, audit_logs, notifications, notification_jobs |
| P2 | verification_lists, verification_cases, organisations, employer_profiles, privacy consent fields |
| P3 | student_profiles, alumni_profiles |
| P4 | opportunities, opportunity_questions |
| P5 | applications, application_answers, application_events, interviews |
| P6 | saved_opportunities, recommendations |
| P7 | availability_slots, bookings, case_notes, at_risk_flags, cvs, cv_clinic_cases |
| P8 | siwes_placements, siwes_log_entries, siwes_evaluations, trainee_seasons, mentoring_requests, outcome_surveys |
| P9 | events, resources, content_pages, privacy_requests, import_jobs |

## 11. Testing plan

Testing runs inside every phase. A phase exit includes the tests for that phase.

| When | Test |
|---|---|
| Every pull request | Unit tests for the changed rule; typecheck; lint |
| Every phase exit | Integration tests for the new services; permission tests for new routes |
| P1 | Session, role denial, signed URL denial, secret absence in client bundle |
| P2 | Verification on and off; pending gates |
| P4 | Both listing-approval modes; expiry |
| P5 | Cross-organisation application denial; deadline; snapshot |
| P7 | Slot uniqueness; case-note denial |
| P8 | Season close; readiness hidden from employers |
| P9 | Report totals versus source lists; export permissions |
| P10 | Full authorisation pack, accessibility, browsers, performance, restore |
| P11 | Document 01 acceptance table and Document 02 scenarios 1–8 |

Do not run the full acceptance pack while a phase is still building. Run the phase pack at phase exit, then the full pack in P10 and P11.

## 12. Environments and release

| Environment | Purpose |
|---|---|
| Local | Developer work |
| Testing | Phase exits, CASEC review, import rehearsal |
| Production | Live school portal |

Release to testing happens at each phase exit. Production release happens only in P11, then for later controlled updates.

Each production release: backup, migrate, deploy, smoke check, watch errors.

School copies after the first launch follow Document 02 section 13. The template remote remains the upgrade path.

## 13. Open items and when they must close

Defaults in Document 01 apply until confirmation. These dates are the latest useful confirmation points.

| Open item | Default until confirmed | Needed by |
|---|---|---|
| Legal notice text and retention | Placeholder notice marked draft; conservative retention | P9 for CMS; P11 for production text |
| Alumni counselling | Off | P7 |
| Employer organisation teams | Off | P4 if wanted at launch; otherwise after launch |
| Guest counselling booking | Off | P7 |
| Report titles | Names in Document 01 reports section | P9 |
| Hosting approval and data residency | Railway + R2 as agreed for the rewrite | P0 for testing; P11 for production |
| CGPA mandatory on profile | Optional field, used when present for eligibility | P3 |
| First-school domain and DNS access | Testing uses Railway domain | P11 |
| Source migration files | Start clean if absent | P9 rehearsal; P11 production |

## 14. Risks and responses

| Risk | Response |
|---|---|
| Feature screens start before kernel security | Phase 1 exit is a hard gate |
| Verification blocks launch cohort | Feature is built in P2; setting can stay off; import tools exist before launch |
| Overlay ignored and school names enter core | Review rule in every phase: no school literals in core |
| Email delays hide product bugs | On-screen confirmation does not wait for email; job failures are visible |
| Report numbers drift | Dashboard and reports share query definitions in P9 |
| Restore untested | P10 cannot exit without a restore record |
| Scope returns to deferred items | SSO, SMS, NDA sync, event registration stay out unless a new signed change is made |
| Current app secrets and public files leak into the rewrite | Rewrite starts clean; current keys are rotated separately by the owner |

## 15. Definition of done

A work item is done when:

1. The requirement IDs it claims are implemented.
2. The matching Document 02 path, including the main exception, works.
3. Server permission checks exist.
4. Audit and notification events for that path exist where the spec requires them.
5. Files, if any, are private.
6. Overlay labels are used where the UI shows campus language.
7. Tests for the item pass.
8. The testing deploy shows the behaviour.

A phase is done when its exit criteria pass on testing.

The rewrite is done for first launch when P11 exit criteria pass.

## 16. Change control

A change to scope, a deferred item, or a business rule is written against Document 01 first, then this plan is updated. Implementation does not silently add SSO, SMS, NDA sync, or event registration.

## 17. Immediate next actions

1. Accept this plan and the three specification documents.
2. Confirm team and week-1 access to Railway, Cloudflare, Resend, and the first-school domain owner.
3. Start P0: template repository, overlay, and testing environment.
4. Keep Document 01 open items on the decision log with the defaults in section 13.

No application rewrite work is included in this planning step. Implementation starts at P0 after the plan is accepted.
