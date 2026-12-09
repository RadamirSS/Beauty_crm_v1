# Professional workspace: implementation scope and rollout

This is an incremental feature branch, not the complete production SaaS. Preserve the running main deployment and database. Do not expose real client data.

## Implemented code
- Standalone responsive owner workspace under /studio/workspace/, separate from native CRM. Four language dictionaries; existing public site and simulator remain available.
- Overview, daily staff-column calendar, weekly/month/list views, working-time shading and drag-to-reschedule dialog, search/filter, click-to-book with live slot selection, appointment details, reschedule/cancel through shared gateway.
- Create clients with duplicate phone/email guard, client notes, period-specific visit history; create/edit services, assign existing providers; edit regular team schedules with conflict validation.
- SQLite additive business metadata for mode, appointment price/status/source/payment, expenses, CMS draft/published data and simulation rules. Existing appointments remain in EA. New booking prices recorded in cents; old missing price is unknown. Moving an appointment with changed service duration fails closed. Native direct writes must remain blocked.
- CMS: brand name, three basic palette themes, localized headline/intro/about/FAQ, contacts, visibility switches, preview, publish; public site reads published settings. Not a general page builder.
- Waitlist and simulated notification log; persistent enable switches for existing 24h/2h reminders and waitlist simulation.
- Recorded payment and expense totals, counts and service volume analysis. Not fiscal accounting.
- Integration capability list and link to existing owner connector tool. No new vendor booking adapters.
- Owner-only edge authentication; existing owner credentials, not demo staff. Business mode changes navigation only; no multi-tenant onboarding.

## Explicitly outstanding
- React/Next.js and design system migration; current isolated browser module is dependency-free for minimal deployment disruption. Browser acceptance and visual polish still required.
- Unified sessions, CSRF/session hardening, role matrix and staff-scoped records, actual tenant/location isolation (including separate booking engine credentials), audit trail.
- Direct drag/drop without confirmation, resize with common transactional constraint, resource capacity, staff creation/edit/schedule exceptions, multi-service booking, recurring appointments; current day/week/month/list calendar is not a full enterprise scheduler.
- Customer editing, full history, import/export, consent, photos, attachments, tagging, data retention and GDPR workflows.
- Service archive/visibility, photos, locale-specific descriptions, buffers, per-staff prices, packages/deposits, historical pricing migration.
- CMS uploads, logo/fonts, ordering/adding blocks, actual template layouts, domain, SEO, fully translated configurable content (blank CMS fields fall back to original), staged preview/rollback.
- Unified communication inbox, actual WhatsApp and Instagram, AI administrator, marketing permissions, durable outbox and jobs, message templates/retries, richer automations.
- Refunds/partial payments ledger, cash reconciliation, commissions, fiscal integration, inventory, loyalty, subscriptions, analytics by staff/location/source and retention.
- Complete SimplyBook.me/Setmore adapters, Google Calendar/Stripe and other integrations, account identity and migration. No claim that these work.
- Backend snapshot still reads existing collections via gateway pagination then filters; not scalable. SQLite metadata and EA are not one transaction. Reconcile uncertain outcomes and native events before commercial operation. Existing single-process lock is not cross-instance or native writer atomicity. Keep only one gateway writer and disable conflicting native paths.
- Tests use mocks; no local Docker or current tunnel access from this session. No deployment claimed.

## Local review and deployment
1. Keep current main running. In local checkout verify clean state, fetch branch, create a database/volume backup with a consistent mechanism before changing containers; never down -v. Inspect changes and preserve existing .env and access files.
2. Run `node --check gateway/server.mjs`, `node --check gateway/workspace.mjs`, `node --check gateway/workspace-store.mjs`, `node --input-type=module --check < site/workspace/workspace.js`; run all tests on Node 22.13+ (node:sqlite available). Existing i18n tests expect site files beside gateway.
3. Build images and smoke-test on an isolated copy of the demo data or controlled maintenance window. Use edge port 8081, not direct CRM port. Test unauthorized access, demo staff denied owner endpoints, owner login, routes, all four locales, mobile and desktop, create/assign service, create client, booking via site/chat/owner and overlap rejection, cancellation/slot release, historical duration, payment and expense, draft vs published, restart persistence, template themes, rules, and HTTPS ingress. Verify no private fields leak in public site-content. Ensure admin API remains private. Do not publish or merge a failing build.
4. Only after owner acceptance, fast-forward/merge reviewed changes, rebuild affected services and verify existing tunnel hostname. Restore previous images/code if regression; do not delete persistent data. New workspace SQLite file is additive.
