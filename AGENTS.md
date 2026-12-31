# Agent rules for the career portal rewrite

These rules apply to every later implementation run. Documents 01–04 in `docs/` remain the source of truth for product, workflow, design, and phase order.

## Product and architecture

- Build the rewrite on this template. The former prototype is reference-only and is not part of this repository. Do not reuse its architecture, Supabase client, or Vercel assumptions.
- Stack: Next.js App Router, React, TypeScript, Tailwind, Postgres, Better Auth, Cloudflare R2, Resend, database-backed jobs.
- One school per deploy. Core code stays shared. School name, colours, departments, copy, and module flags live in `school/` or database settings.
- Core files under `app/`, `server/`, `modules/`, `ui/`, and `db/` must not hardcode a school name, campus colour, or department list.
- The browser talks only to this Next.js application. Never expose database URLs, R2 keys, or email API keys to the client.

## Phase discipline

- Implement only the phase named in the current task. Do not start later phases.
- Kernel services (sessions, permissions, settings, audit, files, jobs) must stay intact when later modules are added.
- A requirement in scope is done only when main and exception paths work, with server-side permission checks. Do not stub, fake, or leave TODO items for in-scope IDs.

## Authorisation and data

- Deny by default. Check permission, then ownership or organisation scope, then account status and module flags.
- Never trust a client-writable role cookie or browser state as the source of role or session truth.
- Use parameterised queries. Validate and sanitise input on the server.
- Private files are opened only through short-lived authorised links. Possession of a document identifier is not authorisation.
- Audit rows are append-only. Ordinary users cannot update or delete them.
- Settings changes, role changes, and sensitive document access write audit records with actor and time.

## Code quality

- TypeScript throughout application code. Server-only modules for database, secrets, and file signing.
- One service owns each business transaction. Routes do not contain SQL.
- No dead code, debug pages, mock data in production paths, duplicate components, commented-out blocks, or unused dependencies.
- Shared UI primitives live in `ui/`. Do not copy the same control into a second folder.
- Logs are structured and must not contain passwords, session tokens, reset tokens, or document contents.
- Never commit secrets. Document environment variables in `.env.example`.

## Tests and checks

- Each module has unit tests. Combined behaviour is covered by integration tests against real Postgres.
- Permission tests prove that a role cannot open another role’s routes or APIs.
- Before finishing a phase: `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` must pass.
- Open-item defaults live in `docs/DECISIONS.md` until the school confirms them.
