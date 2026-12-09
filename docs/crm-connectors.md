# Owner portal and CRM connector architecture

Local single-studio demo only. Open /studio/owner.html, enter OWNER_TOKEN from .env. setup.sh generates the owner token and a separate AES-256-GCM key if absent. For existing environments run the updated setup script or add these two unique 64-hex secrets manually and recreate the gateway. Never expose the owner panel or demo CRM publicly. Owner authentication is a local bearer-token gate, not production user/tenant authentication.

## Supported today
- Easy!Appointments local: enter the CRM API key, test services/providers, re-enter and activate; the existing gateway then uses this encrypted credential instead of EA_API_KEY. No browser storage for credentials. Existing env key remains bootstrap fallback only when no saved config exists.
- Easy!Appointments external: same API contract, operator must set EA_EXTERNAL_TEST_URL to a trusted isolated HTTPS installation API path. User cannot enter arbitrary URLs. Activation only before tracked bookings, requests or waitlist entries and only if current CRM has no appointments. No automatic migration, no fallback on failure. Never use real customer data. External network egress policy/DNS protections still require production review.
- SimplyBook.me: company + API key, public JSON-RPC token exchange and catalog/performers read-only probe; probe secrets are not persisted.
- Setmore v2: refresh token exchange and services read-only probe; probe secrets are not persisted. Pro/API approval required. Check vendor commercial terms before offering this integration.
- Other/Bumpix: unavailable until a documented adapter exists.

Credentials stored only for activated EA, encrypted in gateway volume; do not lose the encryption key. Saved credentials fail closed on invalid key/config. The owner token is not sent to any CRM. Probe result is sanitized; no customer lists or personal data imported. A successful read does not prove create/cancel permissions. Test requests use fixed provider hosts (or operator-configured EA URL), no redirects. No generic arbitrary endpoint or raw request editor.

## Next implementation contract
Every new provider adapter must implement catalog (services, staff, assignments), availability, find/create customer, create/read/reschedule/cancel booking, event reconciliation and capability metadata. Use opaque provider IDs with a stable namespace, never assume integers. Store per-tenant connection IDs, external record mapping, credential vault, verified scopes and token expiry. Provider account identity must be verified before activation. One authoritative booking system per tenant. Optional secondary calendars are read-only busy constraints until explicit bidirectional conflict policy exists. Webhooks must be authenticated, deduplicated and reconciled with polling. Handle outage, expired tokens, rate limits, retries, unknown outcomes and concurrent native bookings; fail closed, never confirm fictional success. Provide a dry-run migration, pending-booking reconciliation, owner confirmation, audit and rollback plan before switching real systems. No dual writes by default.

Sources: https://developers.setmore.com/ ; https://simplybook.me/en/api/developer-api/tab/rest_api ; pinned upstream Easy!Appointments docs/rest-api.md.

## Validation
Run node --test gateway/*.test.mjs. Test unauthorized status and activation (401/503), successful and wrong key probe, no keys in response, encrypted file and restart, key rotation, cross-origin rejection, source-switch block with pending records, external URL rejection, and no booking calls from probes. Run existing E2E with local EA after activation. External EA and alternate vendor probes require test credentials. Real CRM write capability is NOT implemented for Setmore or SimplyBook.me. No live verification performed here.
