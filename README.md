# Career portal template

Per-school career services platform. Each school copy uses this template plus a `school/` overlay.

The previous prototype was reference-only and is no longer stored in this repository. Do not revive that codebase.

## Local run

1. Copy `.env.example` to `.env.local` and fill `DATABASE_URL` and `BETTER_AUTH_SECRET`.
2. For local work without R2 or Resend, set `OBJECT_STORE=memory` and `EMAIL_TRANSPORT=memory`.
3. Install dependencies: `npm install`
4. Apply schema: `npm run db:migrate`
5. Seed settings and categories: `npm run db:seed`
6. Create the first system administrator: set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_NAME`, then `npm run bootstrap-admin`. The administrator receives a one-time setup link.
7. Start the worker in a second terminal: `npm run worker`
8. Start the app: `npm run dev`
9. Open `http://localhost:3000`

The public shell reads school name, navigation, and colours from the overlay. Core pages must not hardcode a school name or campus colour.

## Testing environment

- Railway project: `casec-careers-testing`
- Database: Railway Postgres in that project
- Files: private Cloudflare R2 bucket `casecbucket`
- Secrets live in Railway or `.env.local`, never in git

Deploy by connecting this repository to the Railway testing project and setting the environment variables from `.env.example`. The Node version is pinned to 22 in `.node-version` and `package.json`. Railpack uses its default Node install, which copies the application files and runs `npm install` with development dependencies kept for `npm run build`. `next build` does not need runtime secrets; those are validated when the process starts and during pre-deploy.

The live Railway services do not read config-as-code. Set these on the services themselves:

- Web: start `npm run start`, pre-deploy `npm run predeploy`, healthcheck `/api/health`, restart `ON_FAILURE`
- Worker: start `npm run start`, healthcheck `/api/health`, restart `ON_FAILURE`, and `SERVICE_ROLE=worker`. Do not set a pre-deploy command on the worker.

Pre-deploy applies migrations, seeds settings, and bootstraps the system administrator once. `SERVICE_ROLE=worker` makes `npm run start` run the job worker and answer `/api/health` on `$PORT`. Leave `SERVICE_ROLE` unset, or set it to `web`, for the Next.js service.

Live end-to-end accounts default to two roles. Create them with `npm run e2e:accounts -- create --confirm-live` and remove them with `npm run e2e:accounts -- cleanup --confirm-live`. Pass `--full` only when a run needs every role. The browser suite is `BASE_URL=... E2E_ACCOUNTS=... npm run e2e:live`. That default run skips new sign-ups and any step that needs a role missing from the accounts file. Set `E2E_FULL=1` only for a full six-role run. A live run may create at most two accounts and send at most five emails. Do not commit the accounts file.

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
