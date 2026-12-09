# Beauty CRM v1

Local, single-studio pilot based on upstream Easy!Appointments **1.6.1**. The CRM is the only source of truth for appointments, clients and availability. No live client data or credentials belong in this repository.

## Start locally (Mac or Linux with Docker Compose)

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
- `site/`: lightweight Italian landing and booking page; embeds the official booking flow with a full-screen fallback. No fake availability, no duplicated database and no API keys in the browser.
- `docs/`: implementation scope, API and acceptance checks.
- MySQL and CRM storage persist in named volumes. MySQL is not exposed to the host. HTTP binds to loopback only. This is not a production deployment.

To stop without removing data: `docker compose down`. Do not use `down -v` unless deliberately resetting the pilot.

## Upstream and licensing

Easy!Appointments is by Alex Tselegidis; upstream code GPL-3.0 and upstream content CC BY 3.0. See the upstream LICENSE and README. Source: https://github.com/alextselegidis/easyappointments/tree/1.6.1 ; release: https://github.com/alextselegidis/easyappointments/releases/tag/1.6.1 . Preserve attribution and satisfy corresponding-source and license obligations when distributing covered code. The separate landing page is not a fork of the CRM. No new license is asserted for our own code here.

## Status

Initial repository scaffold, pinned source and local deployment configuration. Runtime build, installation, UI and end-to-end booking are not yet verified. No public deployment, WhatsApp, migration, reminders or live data.
