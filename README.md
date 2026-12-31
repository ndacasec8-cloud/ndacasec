# Career portal template

Per-school career services platform. Each school copy uses this template plus a `school/` overlay.

The previous prototype was reference-only and is no longer stored in this repository. Do not revive that codebase.

## Local run

1. Copy `.env.example` to `.env.local` and fill `DATABASE_URL` and `BETTER_AUTH_SECRET`.
2. For local work without R2 or Resend, set `OBJECT_STORE=memory` and `EMAIL_TRANSPORT=memory`.
3. Install dependencies: `npm install`
4. Apply schema: `npm run db:migrate`
5. Seed settings and categories: `npm run db:seed`
6. Create the first system administrator: set the `BOOTSTRAP_ADMIN_*` variables, then `npm run bootstrap-admin`
7. Start the worker in a second terminal: `npm run worker`
8. Start the app: `npm run dev`
9. Open `http://localhost:3000`

The public shell reads school name, navigation, and colours from the overlay. Core pages must not hardcode a school name or campus colour.

## Testing environment

- Railway project: `casec-careers-testing`
- Database: Railway Postgres in that project
- Files: private Cloudflare R2 bucket `casecbucket`
- Secrets live in Railway or `.env.local`, never in git

Deploy the empty shell by connecting this repository to the Railway testing project, setting the environment variables from `.env.example`, running `npm run db:migrate` and `npm run db:seed`, then `npm run bootstrap-admin`. Start `npm run worker` as a second process in the same project.

## Document 01 open-item defaults

Until the school confirms otherwise, see `docs/DECISIONS.md`. Summary:

- Legal notice text remains draft
- Alumni counselling is off
- Employer organisation teams are off
- Guest counselling booking is off
- Report titles follow Document 01
- Hosting is Railway plus R2
- CGPA is optional on profiles
- If migration files are absent, start clean

## Current phase

P0 mobilise and P1 kernel: CI, overlay, authentication, roles, settings, audit, private files, and jobs.

Public student, alumni, and employer registration is P2.
