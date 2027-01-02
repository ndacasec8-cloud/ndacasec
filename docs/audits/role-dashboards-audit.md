# Role and dashboard audit

Hands-on audit of every non-admin experience on the CASEC careers portal. Admin screens were opened only to confirm that students, alumni, employers, and counsellors cannot reach them.

| Field | Value |
|---|---|
| Date | 2 January 2027 |
| Hands-on baseline | `main` at `871e984` |
| Later `main` during the write-up | `fda144a` (admin and counsellor FilterToolbar only) |
| In-flight user-feature work | [PR 36](https://github.com/ndacasec8-cloud/ndacasec/pull/36) `cursor/p1-p3-portal-features-8811` |
| Method | Local Postgres, `OBJECT_STORE=memory`, `EMAIL_TRANSPORT=memory`, Playwright at 1366×768 and 390×844 |
| Live sites | Public GET only. No live accounts and no live email |

This audit scores the product against Document 01, Document 02, `docs/DECISIONS.md`, and `docs/DEFERRED-CHECKS.md`. A gap is marked **B** when PR 36 already changes that screen, **A** when it belongs with admin or P0 work, and **neither** when neither stream currently owns it.

## How the walk was run

The local database was migrated and seeded, then filled with realistic records: four approved listings and one pending listing, applications in submitted, under review, shortlisted, interview scheduled, selected, rejected, and withdrawn, saved jobs, recommendations, counselling slots and bookings, a CV and clinic case, a SIWES request, an open trainee season, an opted-in alumni mentor, closed outcome windows for a 2024 graduate, announcements, events, a resource, an enquiry, and a privacy export request.

Accounts used:

| Role | Account | State |
|---|---|---|
| Student | `browser-student@example.edu` | Active, profile 100% |
| Incomplete student | `audit-student-incomplete@example.edu` | Active, profile incomplete |
| Graduate-classified student | `audit-graduate-student@example.edu` | Pending alumni verification |
| Alumni | `browser-alumni@example.edu` | Active, directory and mentoring on |
| Employer, approved | `browser-employer@example.edu` | Northstar Digital |
| Employer, pending | `audit-employer-pending@example.edu` | Submitted, not approved |
| Employer, incomplete | `audit-employer-incomplete@example.edu` | Pack incomplete |
| Counsellor | `browser-counsellor@example.edu` | Active |
| Fresh signup | Created during the walk | Student and employer OTP paths |

Password for seeded accounts: `Campus#Portal9`. OTP codes were read from the local email job queue. The worker was paused only while those codes were read.

Public comparison used `https://www.casec.com.ng/` and public pages on `https://nda.casec.com.ng/`.

## Counts

Counts are scored checks, not raw crawler hits. A check is **works** when the required page or action succeeded, **broken** when it errored or returned the wrong result, and **missing** when the required control, widget, or readable presentation was absent. Confusing but functioning screens are listed in the role notes and counted as missing when the requirement is a usable control or a readable date.

| Role | Works | Broken | Missing |
|---|---:|---:|---:|
| Guest | 10 | 0 | 3 |
| Student | 16 | 0 | 13 |
| Alumni / graduate | 7 | 0 | 6 |
| Employer, pending approval | 4 | 1 | 1 |
| Employer, approved | 8 | 0 | 3 |
| Counsellor | 7 | 0 | 3 |
| **Total** | **52** | **1** | **29** |

No cross-role permission leak was found. Guests were sent to login. Students, alumni, employers, and counsellors who opened another role’s home or an admin route were returned to their own home. A pending employer and an approved employer who opened another organisation’s applicant inbox received 404.

## Guest

Public pages that opened and rendered: `/`, `/about`, `/contact`, `/opportunities`, `/events`, `/resources`, `/faq`, `/privacy`, `/terms`, `/alumni-connect`, `/login`, `/register`, `/forgot-password`, `/verify-email`, `/newsletter/confirm`.

| Check | Result | Notes | IDs | Owner |
|---|---|---|---|---|
| Home, about, FAQ, legal pages | Works | Overlay copy and footer render | FR-PUB-01, FR-PUB-04 | — |
| Contact details and enquiry form | Works | Guest enquiry confirmed on screen | FR-PUB-04, D-43 | — |
| Browse approved jobs without an account | Works | Four seeded listings shown | FR-PUB-02, FR-OPP-10 | — |
| Search jobs | Works | “Intern” returned the internship | FR-SRC-01 | — |
| Filter and sort jobs | Missing | Search box only. Server already accepts category, location, and sort | FR-OPP-12, FR-SRC-05 | B |
| Job detail | Works | Title, organisation, location, requirements, qualifications, instructions | FR-PUB-07, FR-OPP-13 | — |
| Readable deadline on detail | Missing | Detail shows `2027-01-23T10:00:00.000Z` | NFR-USE-02, FR-OPP-13 | B |
| Events and resources | Works | Upcoming event, past event with recording, one resource | FR-PUB-03, FR-EVT-03, FR-RES-02 | — |
| Event RSVP | Missing | No RSVP control. Document 01 §2.2 keeps registration out of scope | FR-EVT-04 | neither |
| Register, with student and employer tabs | Works | No alumni tab. Password hint states the policy | FR-ACC-01, FR-ACC-03, D-29 | — |
| Newsletter subscribe with consent | Works | Footer form accepted an address | D-39 | — |
| Signed-out private routes | Works | `/student`, `/account`, `/cv`, `/admin` redirect to login | FR-RBAC-03, BR-01 | — |
| Apply while signed out | Works | Detail page asks the visitor to sign in by omitting apply | FR-PUB-02 | — |

### Baseline comparison

`https://www.casec.com.ng/` still presents the older public shell. Home and about load. `/jobs` stays on “Finding the best opportunities for you...”. `/events` stays on “Discovering latest events...”. `/contact`, `/opportunities`, and `/faq` return 404. Login and register exist; register still says the password must be at least 6 characters.

The rewrite’s public pages are ahead of that baseline: jobs, events, resources, contact, FAQ, and enquiry all render. The rewrite still uses the baseline jobs path `/opportunities` rather than `/jobs`. PR 36 adds a `/jobs` redirect.

`https://nda.casec.com.ng/` public pages already show the rewrite shell. Home, opportunities, events, resources, about, contact, FAQ, login, and register returned 200. Opportunities currently say no active listings. Contact shows the enquiry form and says the form does not send a reply email.

## Student

Sign-in opened `/student`. An incomplete student was sent to `/student/complete-profile`. A fresh signup reached OTP, then profile completion. After the required fields and the three pack uploads, completeness reached 100%.

Dashboard widgets: Available Jobs, Upcoming Events, My Bookings, My Applications, Recent Appointments, Recent Applications, Recommended Opportunities, Upcoming events.

Sidebar: Dashboard, Appointments, Find Jobs, My Applications, Events, Resources, CV builder, Industrial training, Trainee seasons, My Profile. Account is only the header name on desktop, and is absent from the mobile header.

| Check | Result | Notes | IDs | Owner |
|---|---|---|---|---|
| Login, logout, password change | Works | Weak password refused with the policy message | FR-ACC-04, FR-ACC-07, D-15 | — |
| Signup, OTP, profile completion to 100% | Works | Upload rows are present. Invalid files are rejected | FR-ACC-05, FR-PRO-11, D-30, D-31 | — |
| Incomplete profile gate | Works | Apply stays blocked until the pack is complete | BR-02, FR-PRO-10 | — |
| Graduate derivation | Works | Graduated status moved the account to pending verification and closed gated actions | FR-ACC-02, FR-ALU-03, D-31 | — |
| Graduation evidence upload | Works | “Evidence received. The centre will review it.” | FR-VER-06, FR-ALU-03 | — |
| Dashboard figures | Works | Counts matched the seeded records | FR-DSH-09 | — |
| Readiness score and missing actions | Missing | Profile page description mentions readiness; no score is shown | FR-RDY-03 | neither |
| Browse, save, recommend, apply, track | Works | Apply preview showed the profile snapshot and questions | FR-OPP-11, FR-SAV-01, FR-JRM-01, FR-APP-01, FR-APP-06 | — |
| Withdraw | Works | Submitted application has Withdraw application | FR-APP-07, D-23 | — |
| Application list dates | Missing | Submitted column shows raw ISO timestamps | NFR-USE-02 | neither |
| Yes/no application question | Missing | Yes/no question renders as a plain text field | FR-OPP-05 | neither |
| Counselling book | Works | Open slots can be booked with purpose and details | FR-CNS-02, FR-CNS-03 | — |
| Counselling cancel and reschedule | Missing | API exists. The student page has no cancel or reschedule control | FR-CNS-09, D-25 | B |
| Counselling dates | Missing | Slots and bookings show raw ISO timestamps | NFR-USE-02 | B |
| CV builder | Missing | Table of title, template, and default only. No create, edit, preview, or PDF | FR-CV-01 to FR-CV-05 | B |
| CV clinic | Missing | History table only. No submit or resubmit | FR-CLC-01, FR-CLC-04 | B |
| SIWES request and status | Works | Request form, upload, and current placement status | FR-SIW-01, FR-SIW-09 | — |
| Trainee seasons | Works | Open season and deadline in campus time | FR-TRN-04 | — |
| Events and resources while signed in | Works | Same public lists, still inside the public shell | FR-EVT-03, FR-RES-02 | — |
| Directory and mentoring | Works | Student can request mentoring and report a concern | FR-DIR-03, FR-DIR-06, FR-DIR-08 | — |
| Directory search and filters | Missing | API accepts query and department. The page has no search | FR-DIR-03 | neither |
| Directory in the sidebar | Missing | Page works if the address is typed | FR-DIR-03, NFR-USE-03 | B |
| Saved jobs, recommendations, CV clinic in the sidebar | Missing | Pages exist. Dashboard cards are the only path | NFR-USE-03, FR-SAV-02 | B |
| Notifications | Works | Account history, mark as read, and preferences | FR-NTF-09, FR-NTF-10, FR-NTF-15 | — |
| Notification bell | Missing | Header has the name and Sign out only | FR-NTF-09 | B |
| Privacy self-service | Missing | Account page has no export, correction, or deletion request | FR-PRV-05, FR-PRV-06 | B |
| Signed-in jobs header | Missing | Public header still shows Login | NFR-USE-03 | neither |
| Admin and other role routes | Works | Redirected to `/student` | FR-RBAC-02, FR-RBAC-05 | — |
| Mobile layout | Works | Menu opens, no horizontal overflow on the walked pages | NFR-USE-09, NFR-CMP-02 | — |

Empty states on the dashboard say the student has not booked or applied, but they do not offer a next-step button. Saved jobs and recommendations are reachable from the dashboard, not from the sidebar.

## Alumni and graduate

Alumni sign-in opened `/alumni`. SIWES redirected back to `/alumni`, which matches the student-only rule.

Dashboard widgets: My Applications, My Bookings, Open roles, Recent Applications.

Sidebar: Dashboard, Find Jobs, My Applications, Alumni Connect, Trainee seasons, Outcomes, My Profile.

| Check | Result | Notes | IDs | Owner |
|---|---|---|---|---|
| Alumni dashboard | Works | Application count and recent application render | FR-DSH-09, FR-ALU-04 | — |
| Bookings widget while alumni counselling is off | Missing | Widget shows 0 and points at a service the school has turned off | D-04, FR-CUS-04 | B |
| Jobs, applications, seasons, profile | Works | Same career loop as students | FR-ALU-04 | — |
| CV builder and clinic | Missing | `/cv` opens and is empty. Neither item is in the alumni sidebar | FR-ALU-04, FR-CV-01, FR-CLC-01 | B |
| Events, resources, saved jobs, recommendations | Missing | Pages open. Alumni sidebar omits them | FR-ALU-04, NFR-USE-03 | B |
| Directory opt-in and mentoring decision | Works | Preference form, accept, and decline are present | FR-DIR-01, FR-DIR-06 | — |
| Directory search | Missing | No search or filter controls | FR-DIR-03 | neither |
| Outcomes | Works | Closed 6-month and 12-month windows are listed for the 2024 graduate | FR-OUT-01, FR-OUT-03 | — |
| Outcome dates | Missing | Windows print raw ISO timestamps | NFR-USE-02 | B |
| Counselling while the setting is off | Missing | Page still offers Book slot. Submit returns “Alumni counselling is turned off.” | D-04, FR-CNS-02 | neither |
| SIWES closed after conversion | Works | `/siwes` returns the alumni home | FR-ALU-05, BR-18 | — |
| Privacy and notification bell | Missing | Same account gap as students | FR-PRV-05, FR-NTF-09 | B |
| Other role and admin routes | Works | Redirected to `/alumni` | FR-RBAC-05 | — |

PR 36 adds Appointments to the alumni sidebar. While `alumniCounsellingEnabled` stays off, that item should stay hidden.

## Employer, pending approval

The pending employer landed on `/employer` and saw “Pending approval. You cannot publish listings until the centre approves this organisation.”

| Check | Result | Notes | IDs | Owner |
|---|---|---|---|---|
| Signup, OTP, complete-profile redirect | Works | Fresh employer landed on `/employer/complete-profile` at 22% | FR-EMP-01, D-31 | — |
| Incomplete pack | Works | Checklist, uploads, and Submit for approval stay closed until 100% | FR-EMP-02, FR-EMP-04, D-31 | — |
| Pending banner | Works | Overview states that publishing is closed | FR-EMP-07, BR-04 | — |
| Applicant inbox | Works | Own listing inbox returned 404 | FR-EMP-07, FR-APP-09 | — |
| Publish while pending | Broken | The full Submit listing form is shown. Submit returns “Request failed.” The server message is “Only approved employers can publish opportunities.” | FR-EMP-07, NFR-USE-06 | neither |
| Evaluations empty state | Missing | “No placements are assigned to you yet.” No next step | NFR-USE-04 | B |

## Employer, approved

| Check | Result | Notes | IDs | Owner |
|---|---|---|---|---|
| Overview | Works | Posted, active, and awaiting-review counts matched the seed | FR-DSH-09 | — |
| Create and submit a listing | Works | Form covers title, category, description, requirements, qualifications, location, instructions, deadline | FR-OPP-01, FR-OPP-03, FR-OPP-04 | — |
| Eligibility, questions, salary | Missing | Form has none of these fields | FR-OPP-05, FR-OPP-06, FR-OPP-03 | neither |
| Listing deadlines | Missing | Table prints raw ISO timestamps | NFR-USE-02 | neither |
| Applicant inbox, filters, sort | Works | Name, status, department, and sort worked on the internship | FR-REC-01, FR-REC-03 | — |
| CSV export | Works | Export CSV is on the inbox | FR-REC-12 | — |
| Review, shortlist, interview | Works | Shortlisted application shows Update status and Schedule interview. Documents download | FR-REC-02, FR-REC-04, FR-REC-07, FR-DOC-05 | — |
| Other organisation’s applicants | Works | 404 | FR-APP-14, BR-08 | — |
| SIWES evaluations | Works | Page opens. Empty state has no next step | FR-SIW-07 | — |
| Account, bell, privacy | Missing | Same shell gaps as other roles | FR-ACC-07, FR-NTF-09, FR-PRV-05 | B |
| Admin routes | Works | Redirected to `/employer` | FR-RBAC-06 | — |

## Counsellor

| Check | Result | Notes | IDs | Owner |
|---|---|---|---|---|
| Overview | Works | Pending bookings and clinic queue counts | FR-DSH-09 | — |
| Publish a slot | Works | Start and end fields and Publish slot | FR-CNS-01 | — |
| Approve, reject, reschedule, complete | Works | Pending booking shows meeting link, staff note, and the decision buttons | FR-CNS-05, D-45 | — |
| Slot times | Missing | Slot table prints raw ISO timestamps | NFR-USE-02 | A |
| Case notes, follow-ups, at-risk | Works | Seeded note, follow-up, and empty-profile flag are visible. Save case note is present | FR-CASE-01, FR-CASE-03, FR-CASE-04 | — |
| Follow-up due dates | Missing | Due column prints raw ISO timestamps | NFR-USE-02 | A |
| CV clinic claim | Works | Claim moved the seeded case to Claimed and offered Needs revision and Accept | FR-CLC-03 | — |
| Generated CV review | Missing | Queue says “Generated CV, not exported yet.” The counsellor cannot open the CV | FR-CLC-03, D-42 | B |
| Student case-note privacy | Works | Students have no case-note route | FR-CASE-02, BR-19 | — |
| Admin routes | Works | Redirected to `/counsellor` | FR-RBAC-07 | — |

Later `main` added FilterToolbar to counsellor bookings, cases, and clinic. Slot times on `/counsellor/bookings` still use `toISOString()`.

## Design-system notes

These showed up across roles:

- Several user tables still print `toISOString()` even though `formatDate` and `formatDateTime` exist and the application detail page already uses them.
- Opportunity titles on saved jobs, applications, and season pages are underline text links rather than the shared button or linked-cell pattern.
- Public job search and the employer listing form still use one-off controls. The employer inbox already uses the shared filter bar, badges, and formatted dates.
- Profile and employer packs use the shared upload row. SIWES and verification also use the upload component.
- Account notification links are underline text. There is no header bell.
- Mobile student layout stacked the stat cards and kept the menu usable. The header name and account link disappear below the `sm` breakpoint.

## Top issues

| # | Role | Route | Problem | Owner |
|---|---|---|---|---|
| 1 | Student, alumni | `/cv` | CV builder cannot create, edit, preview, or export a CV | B |
| 2 | Student, alumni | `/cv-clinic` | Clinic cannot submit or resubmit a CV | B |
| 3 | Student | `/counselling` | Bookings cannot be cancelled or rescheduled from the page | B |
| 4 | All signed-in roles | header | No notification bell | B |
| 5 | All signed-in roles | `/account` | No privacy export, correction, or deletion request | B |
| 6 | Guest, student, alumni | `/opportunities` | No category, location, organisation, or sort filters | B |
| 7 | Student, alumni | sidebar | Saved jobs, recommendations, CV clinic, directory, and account are missing or incomplete | B |
| 8 | Alumni | `/alumni`, `/counselling` | Counselling is offered and counted while the school setting is off | neither |
| 9 | Employer | `/employer/opportunities` | Listing form cannot set eligibility, questions, or salary | neither |
| 10 | Pending employer | `/employer/opportunities` | Publish form stays available and fails with “Request failed.” | neither |
| 11 | Student | `/student` | No readiness score or missing-action list | neither |
| 12 | Student, alumni, guest | several lists | Raw ISO timestamps on jobs, applications, counselling, outcomes, and clinic | B for counselling and outcomes; neither for the rest |
| 13 | Counsellor | `/counsellor/clinic` | Generated CV cannot be opened | B |
| 14 | Signed-in user | `/opportunities` | Public header still says Login | neither |
| 15 | Student, alumni | `/directory` | No search or filter, although the API supports both | neither |

## Prioritised fix list

Build these in order. Each item is a user-facing change with a server check already expected by the requirements.

1. **Finish the CV builder.** On `/cv`, add create, template choice, section editing, preview, PDF export, default CV, and attach-to-profile. Keep files private. Cover FR-CV-01 to FR-CV-07. Owner B.
2. **Finish the CV clinic for students and counsellors.** Students need submit and resubmit with a note. Counsellors need to open a generated CV, not only an uploaded file. Cover FR-CLC-01 to FR-CLC-06 and D-42. Owner B.
3. **Finish student counselling.** Show slot times in campus time. Add cancel and reschedule, and enforce the 24-hour notice on the page. Cover FR-CNS-06, FR-CNS-09, and D-25. Owner B.
4. **Add the notification bell and privacy self-service.** Bell in the signed-in header, with unread count and a path to history. Account page needs export, correction, and deletion requests. Cover FR-NTF-09, FR-NTF-10, FR-PRV-05, and FR-PRV-06. Owner B.
5. **Add job filters and readable deadlines.** Category, location, organisation, and sort on `/opportunities`. Format every public and applicant date with `formatDate` or `formatDateTime`. Cover FR-OPP-12 and FR-SRC-05. Owner B.
6. **Repair role navigation.** Student sidebar needs saved jobs, recommendations, CV clinic, directory, and account. Alumni sidebar needs CV, clinic, events, resources, saved jobs, recommendations, and account, and must hide counselling while the setting is off. Employer sidebar needs account. Cover FR-ALU-04, FR-DSH-09, and NFR-USE-03. Owner B.
7. **Hide counselling from alumni while the setting is off.** Remove the bookings widget, and make `/counselling` explain that alumni counselling is closed instead of offering Book slot. Cover D-04. Owner: neither, unless B’s alumni dashboard work takes it.
8. **Complete the employer listing form.** Add salary text, eligibility for department, level, CGPA, and graduation year, and custom questions of the required types. Hide the form until the organisation is approved, and show the server refusal text. Cover FR-OPP-03, FR-OPP-05, FR-OPP-06, and FR-EMP-07. Owner: neither.
9. **Show student readiness.** Put the score and the missing actions on the student dashboard or profile. Cover FR-RDY-03. Owner: neither.
10. **Add directory search.** Search and filter by department and graduation year. Cover FR-DIR-03. Owner: neither.
11. **Show the signed-in state on public pages.** Replace Login with the role home and sign out. Cover NFR-USE-03. Owner: neither.
12. **Render yes/no questions as yes/no controls** on the apply form. Cover FR-OPP-05. Owner: neither.
13. **Format counsellor slot and follow-up times** with the shared date helpers. Cover NFR-USE-02. Owner A if it stays on the counsellor pages; otherwise neither.
14. **Give empty states a next step.** Saved jobs, recommendations, evaluations, clinic, and counselling should link to the next action. Cover NFR-USE-04. Owner B for the user dashboards.
15. **Leave event RSVP unbuilt** unless the school reopens FR-EVT-04. The current events pages match the agreed listing-only scope.

## What this audit did not re-test

- Admin queues, except as permission checks from non-admin accounts.
- Live Railway, R2, or Resend.
- PR 36 in the browser. Its file list was read only to assign owners.
- Counsellor pages after the FilterToolbar commits, except by reading the new source. Slot timestamps were still raw in that source.
