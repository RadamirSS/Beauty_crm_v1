# Integration notes — next milestone

Confirmed in pinned upstream docs:
- Bearer API key in Settings or admin Basic auth; use server-side only.
- GET /index.php/api/v1/services
- GET /index.php/api/v1/providers
- GET /index.php/api/v1/availabilities?providerId=1&serviceId=2&date=YYYY-MM-DD
- GET/POST /index.php/api/v1/customers
- GET/POST/PUT/DELETE /index.php/api/v1/appointments (ID path for individual operations)
- Webhook resource routes exist; verify event types, signatures, retry behavior and idempotency before consuming.

See upstream/easyappointments/docs/rest-api.md and upstream/easyappointments/openapi.yml.

For the first pilot, booking uses the native public booking controller. Later implement a server-only adapter, validated availability, booking idempotency and concurrency control spanning all channels. Do not assume the REST create endpoint has identical overlap safeguards to the native booking controller. Check against the source and runtime tests.

Planned but excluded: custom calendar, WhatsApp Cloud API and Flows, reminders, waitlist, deposits, AI, customer migration, multi-tenant deployment.

## Prototype gateway
Single instance Node 22, same-origin proxy, pinned CRM API. Local JSON file persists idempotency keys, chat sessions, tracking metadata and simulated outbox; appointment records remain authoritative in CRM. Gateway booking operations are serialized only within this process. Upstream Appointments_api_v1::store calls model save without checking overlaps, and model validate does not validate availability. Never expose this pilot publicly. Before production implement a transactional provider-level lock shared by every writer (including native/admin paths), or a verified upstream booking extension. Uncertain API creates remain pending and require manual CRM reconciliation using request ID in notes. Customer lookup is a local pilot exact-phone match; authentication/verification and migration normalization are not yet implemented.

Polling every minute checks gateway-created appointments for manual moves or deletions; reminders and waitlist are simulation-only, and list offers do not reserve a slot. No actual payment, AI, marketing, repeated-visit automation or general webhook ingestion yet. A production outbox requires durable jobs, delivery IDs, retry and monitoring. No real data is allowed.
