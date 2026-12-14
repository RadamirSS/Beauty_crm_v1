# AI assistant and release requirements

## Current UI

Every showroom workspace page has a small AI assistant button in the header, no obstructive floating overlay. The dedicated ChatGPT route shows the same future-feature panel. It explains in IT/EN/RU/UK that beta execution is unavailable. The user can describe business setup or a change; Save request stores a draft in localStorage key beauty-assistant-request-{business}-{route}. It does not call an LLM, queue a remote job or modify CRM data. Never present this as completed automation. This is separate from the customer-facing FAQ/booking assistant, which uses the local deterministic model.

Example expected workflow:
- Independent master: "I do classic manicure for €30/45 min, gel for €45/60 min; work Mon–Sat 09:00–18:00 with lunch 13:00–14:00, unavailable on Dec 24." Assistant reads context, asks only missing data, proposes new/updated services, assignments, working plan, date exception/block and price. Owner sees change list, confirms, then changes appear on website and calendar.
- Salon: "Marta handles nails, Giulia hair, Elena face; create a holiday hair+nails package for €90 in parallel and publish in Italian and English." Assistant checks skills, operating schedules, availability, currency, translated content and existing services; proposes staff assignments, bundle, content, dates and publish action.
- Contextual request: packages page "create a five-visit facial plan, €350, valid 90 days", calendar "block Thursday morning", CMS "publish this offer". Only supported operations; no automatic deletion, mass messages or actual charges.

## Existing real server foundation

gateway/chatgpt-setup.mjs implements owner-only context, normalization of a structured JSON plan, preview with current context hash, short-lived draft (15 min), explicit confirmed apply, per-step state and retry/reconciliation handling. Existing plan schema is authoritative in source; it covers setup of services/providers/working plan and related settings as documented in CHATGPT_BROWSER_AND_AUTOMATIONS.md. It does NOT automatically convert free-form language into a safe plan and does not yet support all new showroom domains. Existing server /api/workspace/chatgpt-* dispatcher has owner authorization. MCP in gateway/mcp-analytics.mjs exposes bounded read-only aggregate tools, optional verified OAuth/JWT scope, no raw PII or write access. Existing external ChatGPT Work prompt/JSON-plan workflow is not an embedded in-product agent. Prior isolated backend setup context/preview/apply smoke passed according to INTEGRATION_DEPLOYMENT_STATUS.md; remote MCP linking and live providers were not verified.

## Proposed agent implementation contract (not yet implemented)

Use server-side model provider adapter (OpenAI or local model behind configuration). Do not send API keys or secrets to browser. Input: authenticated actor, tenant, route/context, message, language, explicit allowed tool set, request ID. Limit model context to necessary fields and redact personal data. Output validated structured proposed operations, not arbitrary SQL, script, browser action or external send. Recommended workflow:

1. POST /workspace/assistant/drafts {message,scope,requestId}; validate tenant/role, quota, locale and size. Server reads permitted configuration snapshots. Store draft and base revision. Model proposes only allowlisted typed commands; server validates references and business constraints, asks missing questions if necessary.
2. GET draft -> status, clarification, proposed steps with before/after, impact, warnings, estimated side effects, expiration. No mutation during preview.
3. POST /workspace/assistant/drafts/{id}/apply {confirmed:true,revision,requestId}; require explicit human approval, reauthorize each step, reject stale revision, check idempotency, execute normal domain services (same as manual forms). Do not grant the model a bypass. Use transactions where possible; cross-system work uses durable jobs and recorded partial outcomes with remediation, not pretend atomicity.
4. GET result -> applied/failed/skipped/needs_reconciliation steps, verified readback, links to modules. Audit actor, action, timestamps, policy, input/output hashes (avoid storing sensitive free text unnecessarily). Allow cancel before apply; safe undo only where domain supports it, no irreversible automatic deletion.

Suggested tools to implement incrementally: read_business_context, read_services, read_staff, read_working_hours, preview_service_upsert, preview_staff_assign, preview_schedule, preview_block, preview_promotion, preview_discount, preview_bundle, preview_package, preview_site_publication; later read aggregate analytics, draft content and follow-up. Credentials, account permission changes, external payment/refund, health/medical advice, client export and bulk messaging excluded from autonomous setup. Publish requires user review; price and staff changes need explicit effect preview. Role scope and tenant isolation enforced server-side. Separate assistant for reception/client conversations with knowledge base, deterministic availability and confirmation; no clinical treatment recommendations.

## Security and production requirements

- Tenant identity from authenticated session or verified domain, never arbitrary business query. Every object reference validated against tenant and role; staff role scoped to permitted staff/calendar, customers to own profile.
- Secret storage encrypted, server-only keys, stable HTTPS callback origin, signed webhooks, token rotation, replay defense, rate limits, job idempotency, bounded retries and uncertain-write reconciliation. Existing integration test code is not commercial authorization.
- Private customer images encrypted storage, signed short-lived access URLs, retention/withdrawal, consent versions and audit; no raw sensitive data in agent logs. Data minimization, access/export/correction/erasure process, legal/security review before GDPR claims.
- Money integer cents, currency explicit, immutable ledger and price snapshot, fiscal/tax requirements separate. External test and real payments clearly separate. No fake delivery success. Real backups encrypted, scheduled and restore-tested; current local backup count is not recoverable backup.
- Concurrency: atomic reservation of all providers/resources and membership redemption, idempotency scoped by tenant+request; robust database migration, reconciliation and alerting. Prevent direct upstream writes bypassing scheduler.
- Server response capability flags per module; no clickable control that silently pretends unavailable action succeeded. If feature is not available, show concise reason and route to supported workflow.

## Acceptance and release process

### Showroom tests
```sh
TZ=Europe/Rome node --test showroom/i18n.test.mjs showroom/demo-adapter.test.mjs showroom/shared-server.test.mjs gateway/public-booking-calendar.test.mjs
node showroom/build.mjs
SHOWROOM_BROWSER_QA=1 bash showroom/verify.sh
```
Browser audit uses Chromium via Playwright at 390 and 1440 widths × four languages; in Vercel uses @sparticuz/chromium. Test gate runs on preview and production. This is not physical iPhone Safari or real backend integration. Check actual deployment logs and commit; if test gate fails keep old public alias. No need to install or call real external providers. Validate selected language tabs, one main form, no hidden required controls, package create/issue/status, multi-provider booking, calendar projection, parent price, cancellation release, website updates across tabs, assistant draft no mutation. Do not waive failed assertions to deploy.

### Existing backend regression
```sh
TZ=Europe/Rome node --test gateway/*.test.mjs
npm ci --prefix workspace-ui
npm run build --prefix workspace-ui
docker compose config --quiet
```
Run isolated QA per scripts/qa/README.md and docs/qa/TEST_MATRIX.md. Establish revision, logs, service health, schema backups, no real data, role permissions, schedule/availability, data integrity, concurrent same-slot, crash/restart/persistence, billing, explicit external sandbox tests and auth callbacks. Historical 78 native gateway tests in integration deployment are evidence for that revision only. Current frontend branch does not execute full real gateway suite in static Vercel build.

### Proposed rollout sequence
1. P0: reproduce pilot; stabilize contract, tenant isolation, auth, migration/backup and booking correctness.
2. P1: public CMS/service/sale publishing and language selection, atomic bundle scheduler, provider projections, packages lifecycle + payment link. End-to-end sale/booking/checkout.
3. P2: authenticated client portal, gift/loyalty, lead/task, approved content and events/academy. Consent and private assets.
4. P3: external provider onboarding and resilient jobs; payment reconciliation, attribution/analytics; per-provider acceptance.
5. P4: embedded assistant structured preview/apply on already validated domain services, narrow tools first, explicit owner approval, audit and rollback. Extend gradually after test results.
6. P5: production operations, security audit, legal compliance, observability, load and failover, backup/restore, controlled rollout and customer acceptance.

Definition of done per module: UI route and create/edit/manage flows; server typed endpoints and authorization; schema/migration; persistent data; public projection if applicable; error/empty/loading states; all locales and mobile; domain and integration tests; concurrency/idempotency where needed; documented limitations; verified deployment revision. No claim that all modules are production-ready until this is satisfied.
