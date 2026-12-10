# Integration status

| Integration | Actual evidence | Classification / limitation |
|---|---|---|
| Easy!Appointments + MySQL | Real restored installation, catalog, availability, customers, booking/move/cancel/resize, persistence, conflicting writes and failure recovery | Fully operational **local primary** within documented single-writer pilot scope |
| WhatsApp simulator | Actual conversation booking, cancellation and shared CRM records | Simulation; not a connected WhatsApp business number |
| Meta WhatsApp Cloud API | Runtime disabled endpoint; dedicated-number/allowlist/HMAC code inspected | BLOCKED: no dedicated test credentials. Real inbound/outbound sandbox NOT TESTED |
| Instagram | Real SQLite + HMAC/replay/timestamp/recipient tests with synthetic payloads; transport not called | Local protocol verification only. BLOCKED: dedicated account/app credentials absent |
| OpenAI | Mock transport: valid/invalid classification, provider failure, untrusted message treated as data, executed=false; runtime off returns explicit error | Classifier boundary mock-tested; real inference BLOCKED by credentials. Autonomous receptionist NOT IMPLEMENTED |
| Setmore | Existing connector/auth tests and mocked invalid pagination/auth handling | Mock-tested adapter portions only; real catalog/write lifecycle BLOCKED by dedicated sandbox credentials |
| SimplyBook.me | Existing probe tests and mocked rejected authorization | Mock-tested adapter portions only; real public/admin lifecycle BLOCKED by dedicated sandbox credentials |
| Google Calendar | Source inspection of encrypted OAuth/free-busy adapter; no credentials activated | Read-only design; real connectivity/free-busy BLOCKED. Two-way/write synchronization NOT IMPLEMENTED |
| Stripe | Live keys rejected before any call, runtime missing-test-account error; test ledger remains separate | Real test checkout/reconciliation BLOCKED by dedicated test keys. Live payments/refunds not enabled |

No third-party destructive or load traffic was generated. Connection checks and test adapters are not represented as a verified replacement booking engine. No automatic fallback or data migration is enabled.
