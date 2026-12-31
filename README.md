# Career portal template

Per-school career services platform. Each school copy uses this template plus a `school/` overlay.

The previous prototype remains in `CASEC-main/` for reference only. Do not deploy that prototype.

## Local run

1. Copy `.env.example` to `.env.local`.
2. Install dependencies: `npm install`
3. Start the app: `npm run dev`
4. Open `http://localhost:3000`

The public shell reads school name, navigation, and colours from the overlay. Core pages must not hardcode a school name or campus colour.

## Testing environment

- Railway project: `casec-careers-testing`
- Database: Railway Postgres in that project
- Files: private Cloudflare R2 bucket `casecbucket`
- Secrets live in Railway or `.env.local`, never in git

## Document 01 open-item defaults

Until the school confirms otherwise:

- Legal notice text remains draft
- Alumni counselling is off
- Employer organisation teams are off
- Guest counselling booking is off
- Report titles follow Document 01
- Hosting is Railway plus R2
- CGPA is optional on profiles
- If migration files are absent, start clean

## Current phase

P0 mobilise: template, overlay, and public shell.
P1 kernel starts after this shell runs.
