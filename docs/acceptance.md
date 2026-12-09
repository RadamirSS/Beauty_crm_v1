# Pilot acceptance checklist

Status: not executed. The repository has been prepared via GitHub API; Docker is not available in the authoring environment.

1. Clone with submodule and verify `git -C upstream/easyappointments rev-parse HEAD` matches d30cba6d90772e3a76dcba358322e55746704339.
2. Configure unique passwords; validate compose; build and start. Inspect logs and install CRM.
3. Create fictional provider and services (e.g. Extension classiche 90 min EUR 60, Laminazione 60 min EUR 45), provider timezone Europe/Rome, working schedule and breaks. Configure customer fields and test phone +39 with fictional data; verify whether email may be optional.
4. Open Italian landing and embedded booking on desktop and phone-sized viewport. Full-page fallback must work; services and dates come from CRM.
5. Book a free slot; verify client, service, start/end and phone in CRM. Refresh a second browser and verify the occupied interval is gone.
6. Reschedule and cancel with the native manage link. Verify availability changes; verify overlapping concurrent requests do not create double booking. If concurrency fails, block launch and design a safe transactional approach.
7. Restart containers and verify persisted appointment. Verify no DB port is published and config.php / application / system / vendor / sensitive storage paths are denied.
8. Check API auth and HTTP responses; use a test key server-side. Remove test data after verification.
9. Before any public deployment: review upstream security updates, artifact integrity, TLS, backups, rate limits, email/notification settings, privacy policy and GDPR, upload rules and admin access.

## Expanded pilot (not executed against Docker/CRM)
- Run TZ=Europe/Rome node --test gateway/core.test.mjs and node --check gateway/server.mjs. Run node scripts/smoke.mjs once CRM is installed.
- Site catalog must reflect CRM changes; phone-only test requires CRM settings to permit empty email. Check exact phone matching and duplicates for customers entered in different formats; production requires verified identity, canonical normalization and migration.
- Complete custom site booking; check CRM, then confirm slot disappears in chat. Reverse the sequence. Verify simultaneous gateway submissions with distinct IDs result in one booking. Test retry with same ID and simulated uncertain CRM response (no automatic retry, manual reconciliation). Native public booking and manual staff operations do not share the gateway lock: concurrent cross-channel writes are a RELEASE BLOCKER.
- Move and cancel using the browser session token; confirm CRM changed and new/old availability. Verify manual CRM move/delete reflected in the lab poll for gateway-created bookings.
- Enable simulated reminders, create a test booking within 24h or 2h, run lab tick twice, verify no duplicate. Only bookings created by gateway are tracked; no real messages. Verify waitlist offer appears when availability opens; no reservation or automatic acceptance.
- Use only fictional data in local mode, clear test volumes only on purpose. Meta sandbox test is separate: see docs/whatsapp.md.
- A public launch is blocked: unresolved atomic cross-channel conflicts, customer identity verification, native and staff booking notification ingestion, persistence/reconciliation under failures, authentication for lab, rate limiting, secure deployment, privacy, encrypted Flow endpoint and production templates.

- Optional write smoke: `CONFIRM_DEMO=yes node scripts/e2e.mjs` (isolated demo only). Creates/cancels a fictional appointment and checks idempotency, conflicts and availability; fictional customer remains for cleanup.

## CRM integrations
See docs/crm-connectors.md for owner auth, secret storage, switch, probe and runtime test requirements. Do not mark the alternative CRM integrations booking-capable until their adapters and tests are complete.
