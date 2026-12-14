# Beauty CRM v1

**Current developer handover:** [Beauty CRM master documentation](docs/BEAUTY_CRM_HANDOVER.md) — product scope, showroom and real backend architecture, API contracts, remaining implementation, AI assistant and acceptance. Historical status sections below describe earlier pilot revisions.

Local, single-studio pilot based on upstream Easy!Appointments **1.6.1**. The CRM is the only source of truth for appointments, clients and availability. No live client data or credentials belong in this repository.

## Expanded local pilot — start here

Clone with submodules, then run `bash scripts/setup.sh` (generates DB passwords only if .env does not exist). If Docker Desktop is not installed, install and start it first. The CRM wizard at http://localhost:8080/ is still required. Create the admin, enable an API key in Settings, put it into EA_API_KEY in .env, and run `docker compose up -d --force-recreate gateway`. Configure a provider with Europe/Rome timezone, services in EUR, and required name/phone with email optional. `node scripts/seed.mjs` can seed an EMPTY services/providers demo database; if the installer added defaults, configure via the UI instead. Use fictional data only.

| URL | Purpose |
| --- | --- |
| http://localhost:8080/studio/ | Demo studio website; live service catalog |
| http://localhost:8080/studio/prenota.html | Custom booking, cancellation and move (session token) |
| http://localhost:8080/studio/chat.html | WhatsApp-like local chat simulator |
| http://localhost:8080/studio/owner.html | Owner portal / CRM integrations (local token) |
| http://localhost:8080/studio/lab.html | Simulated notification outbox and waitlist check |
| http://localhost:8080/index.php/calendar | CRM staff calendar |
| http://localhost:8082/webhook | Optional dedicated Meta webhook (off by default) |

Tests: `TZ=Europe/Rome node --test gateway/core.test.mjs`, `node --check gateway/server.mjs`, `node scripts/smoke.mjs` (requires running CRM). For a write smoke test on an isolated demo only: `CONFIRM_DEMO=yes node scripts/e2e.mjs`. See [acceptance](docs/acceptance.md), [WhatsApp testing](docs/whatsapp.md), [integration](docs/integration.md), [status](STATUS.md).

## CRM integrations

Use the owner portal to configure the local EA API key or test an operator-approved external EA instance. SimplyBook.me and Setmore currently support read-only connection checks, not bookings. See [CRM connectors](docs/crm-connectors.md). Run setup.sh to generate owner credentials; no real client data.

## Manual start (alternative)

```sh
git clone --recurse-submodules https://github.com/RadamirSS/Beauty_crm_v1.git
cd Beauty_crm_v1
cp .env.example .env
```

Set unique, strong DB_PASSWORD and DB_ROOT_PASSWORD in .env (e.g. generate each with `openssl rand -hex 24`). Then:

```sh
docker compose config --quiet
docker compose up -d --build
docker compose logs -f crm
```

- CRM setup / booking: http://localhost:8080/
- Staff calendar: http://localhost:8080/index.php/calendar
- Italian demo landing page: http://localhost:8080/studio/
- Booking page: http://localhost:8080/studio/prenota.html

Complete the CRM installation wizard, create a test provider, configure Europe/Rome timezone and working hours, add EUR services, assign those services to the provider, and enable the booking page. Configure which customer fields are mandatory (especially phone). Use fictional customers only. Test through the demo booking page and verify the booking in the staff calendar.

If already cloned without submodules: `git submodule update --init --recursive`.

## Design

- `upstream/easyappointments`: pinned source submodule at release 1.6.1 (d30cba6d90772e3a76dcba358322e55746704339).
- `infra/`: local Docker runtime, loading the official release archive (prebuilt assets and dependencies), not a custom fork. Archive and source correspond to the same release; archive integrity still needs independent verification.
- `site/`: Italian site and custom booking, chat and lab; native booking is a separate fallback. No fake availability or browser API keys.
- `gateway/`: single-instance Node server, persistent local tracking metadata, CRM API proxy, simulated outbox, optional Meta test webhook.
- `docs/`: implementation scope, API and acceptance checks.
- MySQL and CRM storage persist in named volumes. MySQL is not exposed to the host. HTTP binds to loopback only. This is not a production deployment.

To stop without removing data: `docker compose down`. Do not use `down -v` unless deliberately resetting the pilot.

## Upstream and licensing

Easy!Appointments is by Alex Tselegidis; upstream code GPL-3.0 and upstream content CC BY 3.0. See the upstream LICENSE and README. Source: https://github.com/alextselegidis/easyappointments/tree/1.6.1 ; release: https://github.com/alextselegidis/easyappointments/releases/tag/1.6.1 . Preserve attribution and satisfy corresponding-source and license obligations when distributing covered code. The separate landing page is not a fork of the CRM. No new license is asserted for our own code here.

## Status

Expanded local pilot: code and infrastructure prepared; runtime build, installation and end-to-end booking remain unverified. Simulated reminders only. No public deployment, live migration or real client data. Do not deploy publicly: see production blockers in docs/acceptance.md.

## Professional Workspace (feature branch)

Owner-only workspace: `http://localhost:8081/studio/workspace/` (or existing protected HTTPS edge). Uses existing administrator edge credentials; not the shared demo master credential. Keep `main` running until acceptance. Review [workspace scope and rollout](docs/workspace-v2.md) before merging. Existing native CRM is retained as a technical console. This branch adds SQLite business metadata in the existing gateway volume; do not delete or copy a live SQLite database without its WAL or a consistent backup. Node 22.13+ required for node:sqlite.
