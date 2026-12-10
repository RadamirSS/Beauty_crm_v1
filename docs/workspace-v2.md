# Beauty CRM v2 — professional workspace implementation and rollout

## Scope and status

Feature branch `feature/professional-workspace`, draft PR #1. Main and the existing Mac Studio demo are deliberately untouched. All entries below describe committed source code, not verified runtime behavior. The owner asked to defer application testing and deployment until after implementation.

## Implemented code

| Module | Current scope |
|---|---|
| Workspace | Standalone responsive browser UI, navigation, four-language dictionaries, solo/salon mode, overview and scoped staff pages. |
| Identity | Server-side sessions with CSRF, password hashing, rate-limited login, owner/manager/reception/provider/accountant roles, account disable and credential-change revocation, provider-scoped calendar. New staff accounts must be created by owner. |
| Calendar | Day/week/month/list, staff and location filters, availability, booking/move/cancel, status, duration changes, regular working plan, blocks via EA unavailabilities, resource capacity and preparation/cleanup buffers. Series of up to 12 separate bookings with explicit partial-result report. |
| Clients | Create/edit, duplicate detection, notes, tags, full EA and cancelled history, JSON import/export, consent controls, private photo uploads, photo deletion and withdrawal, privacy request review. |
| Services | Create/edit/assign/archive, description translations, photos, per-provider prices, deposit configuration, resource assignment, preparation/cleanup, price snapshot on new appointments. Unknown historical amounts are not invented. |
| Team and locations | Create/edit EA providers, assign locations and services, working schedule, account roles, location/resource records and availability constraints. |
| CMS | Draft and published settings, version history/rollback, full saved-draft preview, logo and gallery images, fonts/accent, section order and visibility, metadata, FAQ and localized content. Three palette choices are not independent website builders. |
| Messages | Persistent inbox, simulated outbound messages, status/human handoff, optional allowlisted WhatsApp test webhook and replies, optional signed Instagram test webhook and owner-initiated test reply. |
| AI | Owner-initiated OpenAI Responses API classification of fictional messages, structured intent, no CRM data passed, no automatic booking actions. |
| Automation | SQLite job records, configurable 24h/2h reminders, waitlist, consent-gated review/rebooking/inactivity follow-ups and templates; delivery remains simulation. |
| Finance | Recorded payments/refunds/expenses, partial payments, cash closing, commission configuration and estimates. Stripe test deposit checkout with manual status reconciliation; test money stays separate from live ledger. |
| Inventory | Items, units, minimum level and stock movement journal. |
| Packages | Service packages, client membership issuance, completed-visit redemption with duplicate guard. No recurring payment subscription. |
| Analytics | Appointment/service volume and status, staff/source breakdown, finance totals for selected range. |
| External CRM | Existing EA connector; isolated Setmore v2 and SimplyBook public/admin adapters and test booking lifecycle. EA stays authoritative; external test appointments do not silently enter its calendar. |
| Google Calendar | Manually provided OAuth refresh credentials, encrypted config, optional per-provider free/busy overlay. Read only. |
| Organization isolation | Script generates distinct Compose project environment, ports, credentials and database/storage volumes per business. Each running workspace still represents one organization, not shared multi-tenant SaaS. |
| Security/operations | Additive SQLite storage, encrypted external connector keys, audit log of workspace mutations, private legacy API/console, raw-path guard, local-only ports. |

## Explicit remaining work — do not mark complete

- Production multi-tenant onboarding, organization routing and tenant isolation in one deployment; shared login across legacy console and workspace; role/permission acceptance review.
- React/Next.js and reusable design system migration; actual mobile/browser visual acceptance. Current UI remains dependency-free JavaScript.
- One atomic multi-service checkout, recurring schedule rules, robust reschedule of duration-changed bookings, common transactional availability across all processes and native writers, durable booking reconciliation, more scalable paginated customer retrieval.
- Provider schedule exceptions beyond explicit blocked intervals, comprehensive location-level permissions, attachments other than photos, automatic data retention/deletion and privacy/legal review.
- Full independent template layouts, custom pages/domains, CMS translation completeness and asset lifecycle.
- Live autonomous AI receptionist, native WhatsApp Flow, approved message templates, production message delivery/retries/receipts, real Instagram app authorization and ongoing sync. No vendor calls were exercised in this implementation pass.
- Fiscal integration, production Stripe webhooks/payment/refund reconciliation, stock costing, gift cards/loyalty, recurring subscriptions and detailed retention/location analytics.
- Complete active-source migration and switch to Setmore/SimplyBook, robust external booking reconciliation after uncertain writes, full vendor account and API contract validation, Google write/two-way sync.
- Timezone is still Europe/Rome; currency EUR. Keep one gateway writer and block direct EA native writes until transactional concurrency is solved.
- Do not use real customer data or enable external messaging/payment in production before review.

## Optional integration setup (test only)

All new external channels are off by default. Keep secrets in ignored .env; never commit them. `AI_MODE=test`, `OPENAI_API_KEY`, `OPENAI_MODEL` enable owner-only fictional intent classification. `IG_MODE=test`, `IG_GRAPH_VERSION`, `IG_ACCOUNT_ID`, `IG_TEST_SENDER_ID`, `IG_ACCESS_TOKEN`, `IG_APP_SECRET`, `IG_VERIFY_TOKEN` enable signed `/instagram-webhook` on the existing local webhook listener. Use a dedicated test app and allowlisted sender. Manual Instagram replies require a recent verified inbound event. Do not expose the webhook publicly before reviewing configuration. WhatsApp keeps its existing dedicated Meta test-number configuration. Stripe accepts test secret keys only. Setmore and SimplyBook require separate test accounts and explicit confirmation.

## Local review and deployment (deferred)

1. Preserve existing checkout, .env, database volumes and tunnel. Back up database and gateway data before changes. Never use down -v.
2. Fetch the feature branch; inspect and syntax-check all JS modules, run unit/contract tests using Node 22.13+ and exercise real SQLite and EA API. Current edits received only JavaScript module-body parsing, not application tests.
3. Build images and verify on an isolated demo copy first: auth/role permissions, direct route rejection, four locales, responsive layouts, all mutations, availability conflict prevention, location and resource filtering, financial and consent workflows, CMS draft vs published, restart persistence, webhook signatures and provider sandbox contract tests. Validate every new module and fix regressions before public access.
4. Only after owner acceptance merge reviewed changes, rebuild affected services and verify the existing tunnel. Restore old images/code if regression; do not delete data.

Reference code: gateway/workspace.mjs, business-modules.mjs, workspace-auth.mjs, workspace-store.mjs, booking-constraints.mjs, automation-jobs.mjs, connected-services.mjs, vendor-adapters.mjs, messaging-adapters.mjs; site/workspace/; scripts/new-business.mjs.
