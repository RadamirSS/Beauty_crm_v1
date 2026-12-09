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
