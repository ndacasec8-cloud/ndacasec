# Deferred checks

Owned quality-gate and role-audit items on this stream are cleared on `main` as of 2 January 2027 (Africa/Lagos).

Intentionally still skipped (owner budget rules — no live emails / no new live accounts):

- Playwright `playwright.live.config.ts` suite against the production host
- Live email sends
- Screenshots / browser visual pass / axe against production

Local gate coverage for this stream: lint, typecheck, unit/integration tests, and local Playwright (`dashboard`, `customiser`, `admin-filters`).
