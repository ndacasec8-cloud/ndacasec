# Decision log

Recorded defaults for Document 01 open items and survey gaps. These apply until the school confirms otherwise.

| ID | Topic | Decision | Source |
|---|---|---|---|
| D-01 | Rewrite or extend the prototype | Rewrite on this template. `CASEC-main/` was reference-only and is removed from the repository after P10 because the rewrite no longer needs the prototype tree. | Survey §6.1; Document 04 |
| D-02 | Repository layout | GitHub `main` template at the repo root. Do not revive a local rearrangement. | Survey §6.2 |
| D-03 | Legal notice text and retention | Draft notice marked as draft. Conservative retention until P9/P11 text is confirmed. | Document 01 §14; Document 04 §13 |
| D-04 | Alumni counselling | Off | Document 04 §13 |
| D-05 | Employer organisation teams | Off | Document 04 §13 |
| D-06 | Guest counselling booking | Off | Document 04 §13 |
| D-07 | Report titles | Names in Document 01 reports section | Document 04 §13 |
| D-08 | Hosting and data residency | Railway for the app and Postgres; private Cloudflare R2 for files | Document 01 §6; Document 04 §13 |
| D-26 | Railway service settings | The live Railway services do not use config-as-code. Dashboard settings are the source of truth. Web: start `npm run start`, pre-deploy `npm run predeploy`, healthcheck `/api/health`, restart `ON_FAILURE`. Worker: same start, healthcheck, and restart, with `SERVICE_ROLE=worker` and no pre-deploy. `railway.toml` is removed so it cannot be mistaken for the live settings. | Live Railway deploy, 31 December 2026 |
| D-09 | CGPA on profiles | Optional. Used for eligibility when present. | Document 04 §13 |
| D-10 | Migration files | None found. Start clean with seed configuration. | Survey §6.10 |
| D-11 | Application drafts | Off | Survey §6.11 |
| D-12 | Booking auto-confirm | Off. Bookings start pending. | Survey §6.11 |
| D-13 | Outcome survey window | 60 days | Survey §6.11 |
| D-14 | Readiness weights | Equal weights | Survey §6.11 |
| D-15 | Password policy | At least 10 characters, with upper case, lower case, digit, and symbol, plus a common-password check. | NFR-SEC-09; survey §6.11 |
| D-16 | Public self-registration | Closed in P1. Opened in P2 for student, alumni, and employer roles. Staff roles remain invitation-only. | Document 04 P1 vs P2 |
| D-17 | Better Auth credential table | Stored as `auth_accounts` so the portal `accounts` table can hold role and status. | Document 03 §8.2 naming vs Better Auth |
| D-18 | Session lifetime defaults | Idle 30 minutes; absolute 12 hours. System Administrator may change these within 15 minutes–8 hours idle and 1 hour–7 days absolute. | Document 01 §7 |
| D-19 | Login lockout | Five failed attempts lock the email for 15 minutes, in addition to Better Auth rate limits. | FR-ACC-17 |
| D-20 | File size defaults | 10 MB for PDF/DOCX; 2 MB for JPEG/PNG/WebP. | Document 03 §13 |
| D-21 | Local file and email adapters | Tests and local runs without R2 or Resend keys use in-memory adapters selected by `OBJECT_STORE=memory` and `EMAIL_TRANSPORT=memory`. Production requires R2 and Resend. | P1 environment constraint |
| D-22 | Testing project names | Railway testing project `casec-careers-testing`; R2 bucket `casecbucket`. Secrets stay in the environment. | Template README |
| D-23 | Application withdrawal cut-off | Withdrawal is allowed while `applicationWithdrawalAllowed` is on, until the application is selected, rejected, or already withdrawn. | Document 02 §5.4 |
| D-24 | Application drafts | Drafts stay off (`applicationDraftsEnabled` false). Applicants submit in one step after reviewing the profile snapshot. | D-11 |
| D-25 | Counselling notice period | Users may cancel or request reschedule until 24 hours before the slot start. | FR-CNS-09 |
| D-38 | Centre administration navigation | Centre administrators and system administrators share one grouped sidebar: Overview; Career services management; Communication and resources; Reporting. System administrators also see System administration. Menu items follow the signed-in permissions and the module switches. Students and graduates have their own list, separate from Users. Older addresses such as `/admin/profiles` still open the matching page. A saved sidebar keeps a custom label only when that page is still in the menu; retired pages are dropped and new pages use the default label. System administrators can do the centre administrator's operational work as well as configuration. | Owner request, 2 January 2027 |
| D-40 | Footer heading contrast | Footer column headings use a light colour derived from the footer text, and the colour stays at least 4.5:1 against the footer background. The heading can be set in the customiser, and Auto keeps that contrast. The old audience heading “For Students / For Employers” is shown as “Get Started” so it stays on one line. | Owner request, 2 January 2027 |
| D-39 | Public footer and newsletter | The public footer shows the uploaded logo, centre and school names, quick links, audience links from the navigation, contact details, and optional office hours and social links. The customiser can hide each footer column, office hours, and social links. The newsletter stores an address only after consent, and the address is confirmed by email before it counts as subscribed. Staff with content permission can list and export subscribers. The copyright year is the current year. The designed-by line can be edited or cleared in the customiser. | Owner request, 2 January 2027 |
| D-37 | Automatic dependent colours | Dependent colours (primary dark, header, nav hover and active, Login button, button hover, focus ring, links, page banner) default to Auto and are derived from the base colour in HSL. Hover darkens the base by 8 lightness points, active by 14, and primary dark by 18. Text on those surfaces is white or dark. If neither reaches WCAG AA on the base colour, the Auto surface is darkened, keeping the same hue, until the text does. A published or draft overlay with no `theme.colourAuto` map was saved before this rule, so every dependent colour is treated as Auto even if an older hex was stored. The live header then follows the current primary colour. After this release, turning Auto off stores a manual value and that value is kept. | Owner request, 2 January 2027 |

## Credentials the owner must supply

- `DATABASE_URL` for Railway Postgres
- `BETTER_AUTH_SECRET` (at least 32 characters)
- `APP_URL`
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, and optional `R2_ENDPOINT`
- `RESEND_API_KEY`, `EMAIL_FROM`
- Bootstrap: `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME`. There is no bootstrap password.

Live end-to-end mail uses Resend test addresses `delivered+e2e-<role>-<run>@resend.dev`.

| D-27 | HTTPS session cookie | Better Auth sets `__Secure-better-auth.session_token` when `APP_URL` is HTTPS. The request proxy accepts that cookie and the local `better-auth.session_token` cookie before opening a protected page. | Live Railway login, 1 January 2027 |
| D-28 | Browser file transfer | The browser uploads and downloads documents through `/api/files/[id]/content` on the portal origin. Direct R2 signed URLs are not given to the browser, because the content security policy allows connections only to this application. | Live Railway upload check, 1 January 2027 |
| D-29 | Public signup fields | Overrides FR-ACC-01, FR-ACC-02, FR-ACC-03, FR-ALU-03, and FR-EMP-02 for self-registration. Signup has two tabs only. Student: full name, email, password, privacy consent. Employer: organisation name, email, phone, password, privacy consent. There is no alumni tab. Staff stay invitation-only. Matric number, department, level, academic status, organisation contact person, CAC number, address, and documents move to profile completion. | Owner requirement, 1 January 2027 |
| D-30 | Email verification by OTP | New signups verify email with a 6-digit one-time code. Codes are hashed at rest, expire in 10 minutes, are single-use, lock after 5 failed attempts, resend after 60 seconds, and are rate-limited and audited. The auth library's own OTP endpoints are disabled so every code passes through these limits, and the queued email is scrubbed of the code once sent. Success signs the user in and opens profile completion. Unverified users who sign in later return to the code screen. | Owner requirement, 1 January 2027 |
| D-31 | Profile-first onboarding and alumni classification | A verified user with an incomplete profile lands on Complete your profile. Student profiles record academic status. Graduated status, or a past graduation year, classifies the account for alumni verification and conversion. 100% completeness requires every required field and every document in the role pack. Employers press Submit for approval once organisation details and the CAC pack reach 100%; uploading the last document does not submit on its own. They then wait for CASEC approval before publishing. | Owner requirement, 1 January 2027 |
| D-32 | Brand image addresses | Every uploaded logo, browser icon and homepage image gets its own permanent address and is never overwritten. Drafts, the live site and earlier versions each keep their own picture, so nothing changes before Publish and a revert brings the old picture back. The older fixed addresses keep working. | Owner review of the admin side, 1 January 2027 |
| D-33 | Account protections | Nobody changes their own status or role. Only a system administrator manages, promotes to, or invites a system administrator. The last active system administrator cannot be suspended, deactivated or demoted. Status and role changes need a reason. Restoring an account returns it to the status it had before, so it cannot skip email confirmation or verification. A student becomes a graduate only through verification, not through a role change. | Owner review of the admin side, 1 January 2027 |
| D-34 | Review decisions | A decision is accepted only from a status where it makes sense, so an employer who has not submitted cannot be approved, and an unpublished opportunity stays unpublished. A rejected verification can later be approved, because the person has no way to submit again. Rejecting, suspending or deactivating an employer, and rejecting an opportunity or a verification, needs a typed reason that is sent to the person. Employers who are not approved lose access to applicants' details and documents, as FR-EMP-07 requires. | Owner review of the admin side, 1 January 2027 |
| D-35 | Who acted in the audit trail | New records with no account say why: the portal acted by itself, or nobody has that email. Older records without this are shown as "Not recorded" and are never changed. | Owner review of the admin side, 1 January 2027 |
| D-36 | Retention disposal | After the retention period, a deactivated account is retired: the person can no longer sign in, and the name, email, phone and profile contact details are replaced. Applications, opportunities and the audit trail stay. The audit trail is never updated or deleted. The worker runs this once a day, together with the other daily checks. | Document 01 retention; owner review of the admin side, 2 January 2027 |
