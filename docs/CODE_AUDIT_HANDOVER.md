# Beauty CRM code audit handover

## Revision and deployment

- Repository: `RadamirSS/Beauty_crm_v1`, branch `feature/professional-workspace`.
- Synchronized remote/local base before this handover: `9ee38f50fd721d9c5997413722f3ab6ab34117f3`.
- Latest tested application source and deployed image revision: `98868de2911e61ba6cf28a760d1bcd24ea47bf0e`.
- At the handover base, the diff from deployed source to GitHub contained only QA report edits. This handover adds documentation and an opt-in release-smoke test; no application implementation source changes are pending deployment.
- Deployed container OCI revision labels and `/studio/api/health` matched `98868de…`. SHA-256 checks matched local/GitHub source to the running images for gateway `server.mjs`, `business-modules.mjs`, `workspace-auth.mjs`, public `booking.js`, and the generated React workspace bundle. Runtime containers have persistent data volumes only; they do not bind-mount hidden application source.

## Architecture and source map

| Area | Source paths | Responsibility |
|---|---|---|
| Public website and booking | `site/demo.html`, `site/landing.js`, `site/style.css`, `site/prenota.html`, `site/booking.js`, `site/client.js`, `site/i18n*.js`, `site/messages.json` | Static Italian-first multilingual site, CRM catalog/slot display, booking, cancellation/reschedule, waitlist request. |
| Chat simulator and demo navigation | `site/chat.html`, `site/chat.js`, `site/demo.html`, `site/demo.js`, `site/lab.html`, `site/lab.js` | Shared-availability WhatsApp-style text simulator, demo center, simulated automation laboratory. |
| Professional workspace frontend | `site/workspace/index.html`, `workspace-ui/package.json`, `workspace-ui/package-lock.json`, `site/workspace/workspace.js`, `professional.js`, `locale.js`, CSS and helpers | React 18 workspace entry and module rendering. Docker builds `workspace-ui/dist/workspace.bundle.js` with pinned esbuild; generated `dist/` is intentionally ignored. |
| Gateway and APIs | `gateway/server.mjs`, `edge.mjs`, `workspace.mjs`, `business-modules.mjs`, `workspace-auth.mjs`, `workspace-store.mjs`, `automation-jobs.mjs`, `booking-constraints.mjs` | Node 22 server, protected edge, API routing, permissions, availability checks, business operations and persistent metadata/jobs. |
| Provider integrations | `gateway/connectors.mjs`, `connected-services.mjs`, `vendor-adapters.mjs`, `messaging-adapters.mjs` | CRM source configuration and external provider adapters, with explicit capability/runtime limits below. |
| CRM runtime / build overlays | `infra/Dockerfile`, `config.php`, `apache.conf`, `localize-runtime.php`, `patch-vendor.php`, `php-deps/composer.json`, `composer.lock` | Easy!Appointments runtime image, Apache perimeter, runtime localization/email guard, patched locked PHP vendor packages. |
| Installation, demo data, QA | `scripts/setup.sh`, `bootstrap.mjs`, `seed.mjs`, `new-business.mjs`, `smoke.mjs`, `e2e.mjs`, `scripts/qa/`, `gateway/*.test.mjs` | Local setup and guarded fictional seed scripts; native unit, API, browser, security, concurrency, load and recovery test sources. |
| Upstream CRM source | `upstream/easyappointments/`, `.gitmodules` | Pinned upstream source submodule, retained intact for inspection and licensing. |

## Runtime, APIs and authentication

Docker Compose runs `crm` (Easy!Appointments/PHP-Apache), `gateway` (Node 22), and `db` (MySQL 8.4). `compose.yaml` binds app/edge/webhook ports 8080/8081/8082 to loopback; MySQL has no published host port. Only the protected edge at 8081 is routed by the local Cloudflare Quick Tunnel. The tunnel LaunchAgent and URL live in ignored `.local/` and are intentionally host-specific.

The edge in `gateway/edge.mjs` permits public site files and an explicit gateway API allowlist. It protects staff/technical routes, rejects direct remote native Easy!Appointments APIs and native writes, and rate-limits API methods. Gateway routes are mounted as `/studio/api/*` externally:

- Public read: `GET /health`, `/catalog`, `/slots`, `/profile`, `/site-content`.
- Public booking: `POST /book`, `/manage`, `/waitlist`, `/chat`.
- Workspace: `/workspace/login`, `/workspace/logout`, `/workspace/session`, `/workspace/snapshot`, then action-specific workspace routes.
- Owner-only infrastructure and connector operations: `/owner/*`; these require the separate configured owner token at the edge.

Owner workspace authentication uses the configured administrator credentials. Additional manager, reception, professional and accountant accounts are stored in SQLite with scrypt password hashes. Server-side action authorization and role-filtered snapshots enforce access; workspace sessions use HttpOnly/SameSite cookies, CSRF checks and an eight-hour expiry. The demonstrated owner sees 14 sections; reception sees four. Do not copy credentials from local configuration into the audit.

## Storage and business integrity

Easy!Appointments/MySQL is authoritative for customer, service, provider and appointment records. Its upstream installation/migration system initializes the MySQL schema. This project has no separate MySQL migration chain. `gateway/workspace-store.mjs` creates additive SQLite `businesses` and `records` tables at runtime; gateway JSON checkpoint state and SQLite/WAL state persist in the `gateway_data` volume. CRM files persist in `crm_storage`; MySQL persists in `mysql_data`. QA uses separately named `beautyqa` volumes in `compose.qa.yaml`.

All supported booking channels call one gateway booking operation. It validates live CRM availability and working hours, provider/resource conflicts, buffers and booking metadata; serializes writes within the single gateway process; performs a fresh authoritative availability check before the CRM create; and persists idempotency/pending intent. An uncertain upstream response fails closed and needs owner reconciliation rather than an automatic duplicate retry. Edge rules block public direct writes to the native API. Do not run multiple gateway writers or direct native writers in parallel with gateway bookings.

Payments are a separate SQLite ledger, not the upstream appointment paid field. A durable request ID and payload fingerprint make retries idempotent; net payments cannot exceed a known agreed price, refunds cannot exceed recorded payments, and new cash entries are blocked after cash close. Unknown historical prices remain unknown.

## Integration status

- Easy!Appointments + MySQL: verified local authoritative booking engine.
- WhatsApp simulator: working simulation using shared CRM availability; no connected WhatsApp Business number.
- Meta WhatsApp: disabled; real test-number credentials unavailable.
- Setmore / SimplyBook.me: adapter connection/read probes only; not complete authoritative booking engines.
- Google Calendar: read-only design, real credentials/connectivity not verified.
- Stripe: live keys are rejected; real test checkout credentials unavailable. Simulated ledger is not a real payment.
- Instagram: local SQLite/signature/replay protocol tests only; no live account.
- OpenAI: classifier boundary mock-tested; real provider disabled and autonomous receptionist not implemented.

See `docs/qa/INTEGRATION_STATUS.md` and `docs/qa/KNOWN_LIMITATIONS.md` for precise scope; never describe simulations or probes as live integrations.

## Build and verification

- Frontend: `npm --prefix workspace-ui ci && npm --prefix workspace-ui run build`.
- QA tooling: `npm --prefix scripts/qa ci`.
- Gateway unit/contract tests (Node 22): `node --test gateway/*.test.mjs` (the reproducible isolated command and QA environment requirements are in `scripts/qa/README.md`).
- Isolated regression runner: `node scripts/qa/run.mjs`; requires a pre-provisioned isolated `beautyqa` environment, `.local/qa/env`, restored fictional QA data, and Playwright browsers. Never point it at production.
- Sustained/load tests are separate, bounded commands described in `scripts/qa/README.md`; they were not run during this Git synchronization task.
- Opt-in HTTPS release smoke: `scripts/qa/release-smoke.mjs`; requires `CONFIRM_RELEASE_SMOKE=yes` plus `RELEASE_BASE_URL`, `RELEASE_OWNER_USER/PASSWORD`, and `RELEASE_TESTER_USER/PASSWORD`. It creates and cancels one fictional booking. It was added as a sanitized reusable test source during this handover and was not executed here.

Sanitized final results: `QA_STATUS.md`, `docs/qa/TEST_REPORT.md`, `docs/qa/TEST_MATRIX.md`, `docs/qa/PERFORMANCE_REPORT.md`, `docs/qa/DEFECTS.md`, `docs/qa/SECURITY_REPORT.md`, `docs/qa/PILOT_CHECKLIST.md`, and `docs/qa/TESTER_GUIDE_RU.md` / `docs/qa/TESTER_GUIDE_IT.md`. The final executed suite totals and reused evidence are reported there; this handover did not repeat QA.

## Submodule and artifact provenance

`git submodule status --recursive` pins `upstream/easyappointments` to `d30cba6d90772e3a76dcba358322e55746704339`. That commit is present locally and is an ancestor of the currently advertised upstream `origin/main` (`b81e68d…`), so recursive clones can fetch it. The Dockerfile does not build the CRM from that checkout: it downloads the official Easy!Appointments 1.6.1 release archive, then applies the tracked `infra/` configuration/runtime overlays and locked PHP dependency patches. Review the distinction between the source submodule and the runtime archive when auditing upstream correspondence. No downloaded `vendor`, `node_modules` or built bundle is committed.

## Sensitive/local-only materials and documentation caveats

`.env`, `.local/` (credentials, local URL/tunnel config, backups, SQLite/MySQL state, raw QA reports and authenticated screenshots/traces), `node_modules`, and `workspace-ui/dist` are ignored. They contain operator-specific secrets/data or reproducible generated dependencies/artifacts and are not missing application source. `.env.example` contains blank placeholders only. The local one-off HTTPS smoke was replaced by the environment-driven, opt-in `scripts/qa/release-smoke.mjs`; no credentials were copied.

`docs/acceptance.md`, some older README sections and earlier chronological entries in `STATUS.md` describe pre-deployment milestones. The latest status in `STATUS.md`, `QA_STATUS.md`, and `docs/qa/` supersedes those historical readiness claims.
