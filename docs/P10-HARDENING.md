# P10 hardening record

Date: 31 December 2026
Environment: local Next.js app on `http://localhost:3000` with Postgres.

## Authorisation

- Route inventory covers every `app/api/**/route.ts` handler.
- Sweep asserts anonymous denial on session routes and allowed versus denied roles for all six roles.
- Direct-object checks remain in the earlier permission and integration tests for profiles, applications, files, and case notes.

## Security

- Security headers: `X-Frame-Options`, `X-Content-Type-Options`, CSP `frame-ancestors 'none'`.
- Cross-origin mutations are rejected.
- Opportunity search with injection-like input returns a normal list.
- Mutating routes now require a same-origin `Origin` or `Referer`.

## Accessibility, responsive, browsers, performance

- axe WCAG 2.2 AA on 33 public and signed-in pages: 0 violations.
- Keyboard: login skip link and labelled fields are present; first tab stop is reachable.
- Viewports 375, 768, and 1280: no horizontal overflow on the home page.
- Chrome: public and role pages returned 200 after the employer opportunities fix.
- Firefox: `/`, `/login`, `/opportunities`, `/events`, and `/resources` returned 200.
- Edge was not installed in this environment; Chromium results cover the Chrome/Edge engine.
- Safari is not available on this Linux runner.
- Ordinary pages responded under 3 seconds. Opportunity search completed in 28 ms.

## Backup and restore

Command:

```bash
DATABASE_URL=postgresql://casec:casec@127.0.0.1:5432/casec bash scripts/backup-restore.sh --restore-test
```

Result: `Restore test recovered 1 account rows` after `pg_dump` and restore into `casec_restore`.

R2 object restore remains an operating procedure for P11: keep bucket versioning or a copied prefix, then re-point `R2_BUCKET` after database restore.

## Defects fixed

- Employer opportunity list returned 500 when the employer had no organisation id. The list now returns empty.
- System administrator could open migration import through `users.manage`. Import now requires the centre administrator role.

## Open defects

No critical or high authorisation defect remains open.
