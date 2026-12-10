# Beauty integration platform — sandbox preparation

## Scope and rollout

Branch `feature/integration-platform` is based on the verified closed-beta branch at `2c03a28`. Do not merge or deploy to the existing public demo until isolated validation passes. No live credentials are committed or configured. Existing local Easy!Appointments remains authoritative. This is a test-account integration foundation, not a commercial connector release.

### Implementation map

- `gateway/integration-platform.mjs`: encrypted per-connection credentials, capability catalog, durable job records and bounded transports. Connection versions invalidate queued jobs. Unknown write outcomes stop as uncertain; reads retry with bounded backoff.
- `gateway/integration-hub.mjs`: owner-only endpoints, webhook normalization and deduplication, separate worker, calendar policy, test notifications, CRM mapping/preview, integration status.
- `gateway/integration-channels.mjs`: WhatsApp/Instagram/Telegram identity probes and transports, allowlisted recipients, Meta HMAC, Telegram webhook secret, WhatsApp template and status parsing.
- `gateway/integration-email.mjs`: Resend signed webhook verification, outbound mail and plain-text inbound retrieval into human-only inbox; no attachments/raw HTML or mail-based authorization.
- `gateway/integration-calendars.mjs`: Google/Microsoft OAuth with PKCE and single-use state tied to owner session, encrypted refresh tokens, calendar selection, busy snapshots, deterministic Google test event create/update/delete, private busy-only ICS export.
- `gateway/integration-ical.mjs`: direct resource CalDAV/iCloud free-busy probes and restricted external ICS parser. These do not change booking availability. No discovery, general recurrence parsing or production support claim.
- `gateway/integration-crm.mjs`: vendor adapter selection, service/professional ID mapping, Altegio location probe. Existing `vendor-adapters.mjs` and `connected-services.mjs` implement isolated Setmore/SimplyBook test lifecycle; remote writes now require stable request identity from the UI, with uncertain outcomes blocked.
- `gateway/integration-assistant.mjs`: opt-in initial natural-language intent bridge for fictional WhatsApp conversations; actual booking/cancellation/transfer still requires the existing deterministic state machine and explicit confirmation. No arbitrary model tool execution.
- `site/workspace/workspace.js`: owner connection center grouped by communication/calendars/CRM/payments/AI; existing integration controls retained, new test forms, mapping, queue and delivery results, inbox replies. Technical provider statuses may be English.
- `gateway/integration-platform.test.mjs`: 12 native Node/SQLite contract tests with mocked provider transports. Source-only fixture harness separately passed 9 checks (queue deduplication, payload conflict, single processing, uncertain write, UTC ICS, recurrence rejection, mapping and Telegram sender matching). Native tests, browser build and real providers have NOT been run in the repository editing environment.

## Isolated test deployment

1. Preserve current public demo, credentials, database volumes and tunnel. Use a separate Compose project and fictional data. Back up before any deployment.
2. Fetch this branch and run `node --test gateway/*.test.mjs` in Node 22.13+ (use the gateway image with workspace test dependencies as documented in QA README). Build frontend and gateway, verify all existing regressions plus new tests. No real network calls in unit/contract tests.
3. Set `INTEGRATION_PLATFORM=test` only in isolated .env. Keep `META_MODE=off` and `IG_MODE=off`; new webhook path supersedes legacy test paths. Configure a permanent HTTPS origin in both `INTEGRATION_PUBLIC_URL` and the existing `BEAUTY_BASE_URL`. Quick Tunnel URLs are rejected for integration callbacks. Named Cloudflare tunnel should route to protected edge port 8081, not internal API or DB. New public routes are only `/integrations/webhook/{connection-id}` and private token-based `/integrations/calendar/{connection-id}/{token}.ics`. Do not enable live accounts.
4. Sign in as owner; open Integrations > Connection center. Create dedicated test connections. Never expose a test owner's unrestricted account publicly. Existing roles do not receive integration secrets.
5. Check every provider separately. Identity-verified is not equivalent to send-verified or a confirmed booking. Reconcile uncertain external outcomes manually with provider before repeating; do not generate a new request ID to bypass uncertainty.

## Connection matrix and acceptance

| Provider | Test setup | Actual test to perform | Not implemented / restriction |
|---|---|---|---|
| WhatsApp | Meta test phone ID, Graph version, token, app secret, verify token, approved test recipient. Save, Test, copy webhook URL, configure callback and messages subscription in Meta. | Send PRENOTA from recipient, book/move/cancel, inspect CRM, manual reply and human handoff; configure approved template names and opt-in for real test reminder at 24/2h. | One recipient only; production Embedded Signup, business number coexistence, native Flows, interactive button payloads and commercial template approval are not implemented. |
| Instagram | Professional test account ID, Graph version, token, app secret, verify token and test sender ID. | Verify account, subscribe to messaging webhook, inbound text appears in inbox, owner replies within window. | Human-only test; no account onboarding or booking identity linking. |
| Telegram | Dedicated BotFather token and private test chat ID. | Test identity, register webhook, send private text, inspect inbox, reply from CRM; reject wrong sender/group. | Human-only test; verified contact-sharing/booking identity not implemented. Disconnect removes local access, but operator must remove provider-side webhook separately. |
| Email / Resend | API key, verified From address, test recipient; optional inbound address and signing secret. | Send test, configure signed email.received and delivery webhooks, retrieve plain-text received message, reply from inbox. | Resend only; general mailbox OAuth/SMTP/IMAP, attachments and production domain setup remain separate. Email sender never authorizes booking. |
| Google | Operator OAuth client ID/secret; register exact redirect `https://<domain>/studio/api/workspace/integration-oauth-google`. User authorizes and picks calendars. | OAuth, select calendar, refresh busy snapshot, explicitly enable test availability overlay. Verify conflicts and stale-cache fail closed. For event export choose a separate non-blocking test calendar and reference, create/update/delete test event. | No automatic production event projection, push subscription/incremental sync, own-event exclusion or provider-side revoke. Keep test event-export calendar separate from blocking calendar. |
| Outlook | Operator Entra application client ID/secret; register redirect `https://<domain>/studio/api/workspace/integration-oauth-outlook`; delegated Calendars.Read + offline_access, enable appropriate account types. | OAuth, choose calendars, refresh and test busy overlay. | Read-only; no event writes. |
| iCloud | Direct Apple CalDAV calendar resource URL and app-specific password, dedicated test calendar. | Free-busy REPORT probe; confirm actual support. | No discovery; Apple/server may reject free-busy. Not automatic booking overlay. |
| CalDAV / Nextcloud | Operator approves exact trusted HTTPS origin in CALENDAR_ALLOWED_ORIGINS, direct collection resource and app credential. | REPORT probe. | No discovery, no redirects, no production overlay. Operator must vet origins against SSRF/DNS rebinding. |
| ICS | Private export with per-professional opaque token; external import requires operator-approved origin. | Subscribe/export and test revoke; probe non-recurring UTC-only external feed. | No general recurrence, floating/all-day, timezone or write support; unsupported files fail closed and never affect availability. |
| Setmore | Dedicated test account and approved API refresh token. Existing connector form. | Read catalog, map service/provider IDs, read schedule preview, create/move/cancel isolated test booking. Reconcile all remote records. | No authoritative-source switching or automatic synchronization/import yet. |
| SimplyBook.me | Dedicated company, API key and admin test credentials. Existing connector form. | Same workflow; verify public/admin endpoint contracts, pagination, status and confirmation behavior. | No authoritative-source switching or automatic sync/import yet. |
| Altegio | Dedicated location ID, partner/user tokens. | Location identity probe only. | Full catalog/booking lifecycle and official marketplace onboarding pending. |
| Bumpix/Fresha/Booksy/Treatwell | Obtain documented provider API access/approval. | Contract research and approved sandbox. | Catalog placeholders only; no claimed functional adapter. Bumpix Google sync direction needs real account verification. |
| Stripe | Existing isolated Stripe test secret key. | Existing test checkout and reconcile workflow. | Live charges/refunds/webhook reconciliation not implemented. |
| AI | Existing AI_MODE=test, OPENAI_API_KEY and OPENAI_MODEL. Opt in on dedicated WhatsApp test connection. | Natural-language initial intent, then confirmed deterministic booking; human handoff, invalid AI result and provider timeout. | Not a fully autonomous natural-language receptionist; full typed tool orchestration and multilingual conversation QA pending. |

## Guardrails and remaining release work

- Calendar overlay caches up to 30 days, refreshes roughly once/minute, and refuses a booking if snapshot is missing, over 3 minutes stale or out of covered date range. This test policy intentionally prefers no booking to unknown availability. Use a 30-day booking horizon during testing. The external calendar is not transactionally locked; validate concurrency against external writes before production.
- All new messaging is restricted to configured test recipients. Automated WhatsApp templates apply only to bookings originating from the verified WhatsApp test channel with reminder opt-in; no live marketing. Provider accepts vs delivered/read are distinct. Pending notifications recheck booking status and start time. No live waitlist or marketing delivery. A provider write may already have succeeded if response is lost; do not retry automatically.
- Email send idempotency is provider-specific; other remote writes remain fail-closed. Durable queue is single-process, uses existing SQLite. Multi-worker leases, automated uncertain-operation reconciliation, retention/cleanup, full observability and tenant isolation are release work.
- OAuth callback uses SameSite=Lax session cookies only in integration-test mode, plus owner-session-bound state and CSRF checks on POST. Old mode remains Strict. Test both. Credentials remain encrypted locally; deleting connection does not automatically revoke every provider grant. Revoke in provider console.
- Primary booking engine migration is a distinct release. Introduce canonical appointment/customer/service/provider IDs, mapping and sync cursor, verified adapters for every read/write and reconciliation path; migrate one isolated test organization, never silently fail over or dual-write.
- Permanent domain, named tunnel, Meta app review/Embedded Signup/Instagram Business Login, provider approval, OAuth consent verification, approved template content, privacy/consent/retention, backup restore, separate customer demo tenants and production-grade isolation are external/implementation gates.
- Existing QA results describe the prior beta revision only. This branch is NOT independently regression-tested or ready for live production.

## Official documentation used for provider contracts

- Meta WhatsApp: https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/
- Instagram: https://developers.facebook.com/documentation/business-messaging/instagram-messaging/
- Telegram: https://core.telegram.org/bots/api
- Google OAuth: https://developers.google.com/identity/protocols/oauth2/web-server
- Google Calendar API: https://developers.google.com/workspace/calendar/api/v3/reference
- Microsoft Graph OAuth: https://learn.microsoft.com/en-us/graph/auth-v2-user
- Microsoft calendarView: https://learn.microsoft.com/en-us/graph/api/calendar-list-calendarview?view=graph-rest-1.0
- Apple third-party authorization: https://support.apple.com/en-us/102654
- Resend verification: https://resend.com/docs/webhooks/verify-webhooks-requests
- Resend inbound: https://resend.com/docs/api-reference/emails/retrieve-received-email
- Setmore v2: https://developers.setmore.com/
- SimplyBook: https://simplybook.me/api/developer-api/tab/doc_api
- Altegio: https://developer.alteg.io/en

Provider contracts and exact account permissions must be validated with dedicated test accounts before promotion. No claims of actual remote verification are made.
