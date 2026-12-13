# Backend integration contract

## 1. Architecture as implemented

```text
Vercel interactive sample (no real gateway)
  /nails/ + /salon/ static websites / booking / portal
  /studio/workspace/ React + DOM workspace
       | same-origin fetch('/studio/api/...')
       v
  showroom/browser-entry.mjs -> demo-adapter.js
       | cms-model / growth-model / presentation-model / local-operations
       v
  localStorage: beauty-showroom-v2-nails / -salon
       -> storage event + beauty-data-changed -> reload public projections / operational views

Optional shared sample (off unless configured)
  browser adapter -> /api/showroom.mjs?business=...&path=...
  shared-server.mjs -> signed staff/client cookies, origin, rate limit, public allowlist
  -> same local domain runtime with isolated storage facade
  -> Redis read / compare-and-set with retry
  (memory-store tests; real Redis/Vercel shared mode not accepted)

Existing local backend
  browser / HTTPS edge 8081 -> gateway/edge.mjs -> gateway/server.mjs
      | /api/catalog, slots, book, workspace/*, integrations, MCP
      | EA internal REST API v1 (EA_URL, server-only EA_API_KEY)
      v
  Easy!Appointments 1.6.1 (PHP/Apache) -> MySQL 8.4
      + Node SQLite workspace metadata + JSON state on gateway_data
      + opt-in integration workers (external services disabled by default)
```

Authoritative storage in real pilot: EA owns customers/services/providers/appointments; gateway owns additional business records, booking tokens/idempotency and job state. SQLite `businesses(id,mode)` and `records(business_id,kind,id,data,updated)` are scoped to hardcoded studio in workspace-store.mjs, WAL and BEGIN IMMEDIATE transactions. This is not a shared tenant architecture. Native CRM internal API must not be accessed by browsers. Server serializes booking writes in one process and performs fresh upstream check before write; pending/uncertain operations fail closed. No distributed transaction across EA/MySQL and SQLite.

Compose (compose.yaml): crm -> db, gateway -> crm. Default loopback 8080 CRM, 8081 protected edge, 8082 optional legacy webhook; db unexposed. Named volumes crm_storage, mysql_data, gateway_data. Node 22.13+ for SQLite. `scripts/setup.sh` and upstream wizard initialize isolated test data; see README and INTEGRATION_DEPLOYMENT_STATUS. Previous runtime ports 8480/8481/8482 describe an isolated integration stack, not current live availability. Do not copy its credentials. Main/stable runtime remain separate.

## 2. Source map and responsibilities

| Path | Responsibility |
|---|---|
| site/workspace/index.html, workspace.css | Shell, header/sidebar/mobile nav, modal |
| site/workspace/workspace.js | API client, router/hash, snapshots, CRUD forms, modal actions, refresh, new package view, header assistant |
| site/workspace/professional.js | React 18 workspace panels, calendar event projection, navigation and common components |
| workspace-ui/package.json | React 18.3.1, esbuild 0.25.5, qrcode-generator 1.4.4; bundle from workspace.js |
| site/booking.js, prenota.html, client.js | Public booking UI, 7-day strip, slot selection, summary, request, manage token |
| site/public-sites.js/css, showroom/public-sites.mjs | Two branded site templates, dynamic catalog, staff, hours, gift form, generated public pages |
| site/cms-ui.js, cms-public.js, growth.css | CMS CRUD + language tabs, sales editors, published public projection |
| site/growth-ui.js, growth-public.js, showroom/client-portal.html | Salon customer profile/portal and growth modules |
| site/i18n*.js, messages.json, workspace/locale.js | Four-language exact-string localization, persistent language choice |
| showroom/cms-model.js | Content, offers/discounts, bundle definitions, derived service, publish projection |
| showroom/demo-adapter.js | Local request dispatch, seed/migration, catalog/slots/booking, workspace snapshot, operation routing |
| showroom/growth-model.js | Packages, memberships, loyalty, leads/tasks, measurements, photos, events, courses, privacy, follow-up |
| showroom/presentation-model.js | Test purchases, webinars, FAQ knowledge, handoff, media preview, campaign records, connection tests |
| showroom/local-operations.js | Local inventory, finance, internal conversations, templates, series, locations/resources |
| showroom/shared-server.mjs, api/showroom.mjs | Optional shared storage and access boundary; not production authorization |
| showroom/build.mjs, verify.sh, browser-audit.mjs | Static build, test gate, Chromium acceptance; Vercel output showroom-dist |
| gateway/server.mjs, edge.mjs | HTTP routing, protected perimeter, EA proxy, authoritative booking, public API |
| gateway/core.mjs, booking-constraints.mjs, work-schedule.mjs, public-booking-calendar.test.mjs | Normalization, interval constraints, calendar state/tests |
| gateway/workspace.mjs, workspace-auth.mjs, workspace-store.mjs | Snapshot/actions, role/session/CSRF, SQLite records |
| gateway/business-modules.mjs, visit-checkout.mjs, visit-attention.mjs | Domain actions, ledger, inventory, packages, visit lifecycle |
| gateway/automation-jobs.mjs, waitlist-policy.mjs | Jobs, reminder and waitlist rules |
| gateway/integration-platform.mjs, integration-hub.mjs | Connector registry, encryption, queue/delivery state, transport policy |
| gateway/integration-channels.mjs, integration-email.mjs, integration-calendars.mjs, integration-ical.mjs | Meta/Telegram/email/calendar test transports and callbacks |
| gateway/integration-crm.mjs, connected-services.mjs, vendor-adapters.mjs, connectors.mjs | CRM connection/mapping/probe/test lifecycle |
| gateway/chatgpt-setup.mjs, mcp-analytics.mjs, chatgpt-digest.mjs, integration-assistant.mjs | Reviewed plan setup, read-only MCP, digest and deterministic intent bridge |
| infra/, upstream/easyappointments/, scripts/ | Runtime, upstream pinned release, setup/bootstrap/seed/QA |

## 3. API boundary and frontend contract

Public origin routes begin /studio/api/. Real edge forwards to internal /api/. Frontend uses JSON, GET reads, POST mutations, language header X-Beauty-Language. Workspace client adds X-Beauty-CSRF when session returns csrf. Error bodies {error: string}; real gateway uses 400/401/403/404/409/429/5xx; static adapter frequently returns 409. Never expose private snapshots to public origin endpoints. All IDs are opaque for client purposes (current EA numeric IDs, local UUIDs for business records, derived local bundle service numeric ID). All prices stored as integer EUR cents except catalog provider.price and form amounts in decimal EUR. Time is Europe/Rome civil date YYYY-MM-DD and HH:mm; existing records use YYYY-MM-DD HH:mm:ss. Production must persist timezone and UTC instants, reject ambiguous/missing DST values and handle local day windows consistently.

### Public read/write API

| Method / path relative to /studio/api/ | Request and response expectation | Current boundary |
|---|---|---|
| GET catalog | array of {id,name,description,duration,price,currency,category,photo,translations,providers:[{id,name,price}],...}; local bundleId/componentIds/bundleMode | real pilot single service; local expanded |
| GET profile | name, mode, timezone, providers, workingPlan | real pilot |
| GET site-content | {site: published settings/content} | real pilot |
| GET cms-public | published CMS revision, hero/pages/order/contact/assets, offers/bundles, events/courses/packages, loyalty/gift config | local only |
| GET booking-days?serviceId&providerId&from | {last,timezone,days:[{date,working,count,available,status}]} | both; real availability differs for team allocation |
| GET slots?serviceId&providerId&date | array of HH:mm | both; never cache stale availability for submit |
| POST book | serviceId, providerId, date,time,name,phone,email,expectedPriceCents,requestId,reminders | real single-provider; local parent/allocations |
| POST manage | token, action=cancel/move, date/time when moving | both; bearer management token, not full login |
| POST waitlist | serviceId,providerId,date,phone,consent | both; no actual appointment reserved |
| POST chat | session,message,phone | deterministic simulator; real external channel opt-in separate |
| POST gift-request | amount,recipient,email,message,design,deliveryDate | local only |
| GET experience?customerId | fictional profile, appointments, plan, measurements, points, events, course and own records | local; shared version invitation-scoped |
| POST experience-action | op and action-specific fields; customerId in local only | local allowlist, shared identity override; not public unrestricted production |
| GET verify-code?type&code | gift/event reference/status/balance/date, no contact data | local QR verification; no commercial value |
| GET health | runtime health/revision | different payload local vs real |

### Staff routes

GET workspace/session -> username, role, csrf, pages, checkoutEnabled. GET workspace/snapshot?from&to -> business, providers, services, appointments, waitlist, customers, expenses, rules, site, outbox, advanced.*; respect role scope on real backend. Existing gateway reads sometimes use POST with body (customer-history, visit-details, integration actions), follow actual client method. POST workspace/login, logout. The static owner is not a security boundary.

Mutations are defined by workspace.js, demo-adapter.js, workspace.mjs/business-modules.mjs and integration-hub.mjs. Main families:
- service-save (id,name,category,description,duration,price,providerIds; local adds translations,languages,photo); service-options (id,archived,before,after,prices,translations,resourceId,deposit,photo), assign (serviceId,providerId,enabled), provider-save (identity,locationId,serviceIds,plan), schedule-save (providerId,plan), block-add/remove.
- book/move/cancel, appointment-status, visit-attention/context/checkout/details, book-series (items, stable requestId), waitlist-add/update, customer-priority.
- customer-create/edit/note/details, customer-history/export/import, customer-photo/delete; not all are local adapter actions.
- expense, ledger-entry, commission-save, cash-close, stock-save/move, location-save/resource-save; template-save, conversation-create/send/status, rules, jobs-run; business-settings.
- package-save/issue/redeem are real pilot actions; new package-archive/status/extend are local only. See section 6.
- website site-save/site-publish, site-preview, asset/read, rollback/version list; old and expanded UI overlap. New GET workspace/cms and POST workspace/cms-action use op hero-save, page-save, page-order, contact-save, offer-save/publish, bundle-save/publish, event-save, course-save, gallery-add/remove, gift-config.
- GET workspace/growth, POST workspace/growth-action use domain op switch in growth-model and presentation-model. Do not expose a generic unrestricted operation runner; use typed authorized actions.
- workspace/integration-list and integration-* actions, chatgpt-* context/tools/analytics/preview/apply, mcp-status/toggle exist in pilot. Local sandbox-channels/channel only save test state. Real credential-bearing setup remains separate.
- Future assistant header writes browser-local draft only (no server endpoint). Do not implement arbitrary model SQL or user-supplied script execution.

## 4. Data ownership and publication

Recommended production entities: Tenant, User/Role/Staff, Location, Resource, Service, ServiceTranslation, StaffService (price/skill), WorkingPlan/Exception/Block, Customer and Consent, Appointment, AppointmentAllocation, PriceSnapshot, Payment/Ledger, Promotion, Bundle/BundleComponent, PackageOffer/Membership/Redemption, Gift/VoucherTransaction, LoyaltyLedger, Lead/Task, ContentRevision/Asset/Publication, Conversation/Message/Job, Course/Lesson/Enrollment, Event/Ticket, Campaign, IntegrationConnection, AssistantDraft/Audit.

Do not use the generated public static HTML as a second database. Website reads the same tenant's published service/offer/content projection as CRM. CRM edit validates and persists in a transaction; publishing increments revision; website reloads new projection. Draft and published records must be separate; future server cache keys include tenant, locale, revision. Unpublish hides offer from new purchases without changing historic appointment price. In sandbox, same-origin storage keys and storage events are used, not a server. Real production needs server-side change notification or bounded polling, ETag/revision, no-store for live slots, and cache invalidation after commit. Never let a browser choose arbitrary tenant by query parameter. Website customer session is separate from staff session. Public models contain no phone/email, private measurements/photos, full snapshots, secrets or internal notes.

Current language editor stores chosen language list and localized content; missing locale falls back to original. Preserve chosen vs generated fallback; validate title on chosen locales, no forced translation. Actual language availability and content publication are distinct concepts. Use a single sale price/duration across locales unless business rules later define otherwise.

## 5. Multi-provider complexes — new local implementation and production design

Local bundle object in cms.bundles: {id,serviceId,componentIds,mode,title,body,languages,image,priceCents,published}. Mode single (default/migration; mandatory for solo), sequential (team components consecutive), parallel (all component reservation windows start at selected slot). Derived service has bundleId,bundleMode,componentIds, duration, providers (eligible lead of first procedure), translations and price. No recursive components; 2–8 distinct active services; maximum 720 minutes. Single requires a provider qualified for every component; sequential requires at least one per component; parallel requires a distinct qualified staff member per overlapping component. Duration = sum of service duration + preparation/cleanup buffers for single/sequential, max component interval for parallel. Parallel treatment start may differ by individual prep time. Current order is selected catalog order; explicit drag reorder/custom offsets and room capacity in the showroom are not implemented. Salon may choose lead; allocation of remaining specialists is deterministic based on availability. Customer sees allocations after confirmation. A solo bundle remains one continuous appointment.

Local allocate(s, service, lead, date, startMinute, ignoreId) in demo-adapter:
1. Validate active services, eligible lead, date/horizon and business mode.
2. Build component intervals with before/after, common start for parallel or cumulative start for sequential.
3. Try qualified active providers, reject overlap with other allocations, existing bookings, working plan/exception, breaks and blocks; backtrack until all components fit.
4. Only offer a slot if full assignment exists. On booking, recheck all allocations, then save one parent with allocations[{serviceId,service,providerId,providerName,start,end,before,after,duration}]. Parent id, total, customer, management token and requestId are singular. One checkout. No extra billable appointments.
5. Calendar projects allocations into specialist columns (UI-only composite keys), clicks open parent. Group move/cancel affect parent and all allocations; drag disabled on child. Reschedule currently may choose different secondary specialists; production must define whether allowed and obtain confirmation when materially changing staff. Cancel releases every interval. Existing parent allocation snapshot remains after catalog edits.

**Production implementation requirement:** do not represent the complex as independent EA bookings committed one by one without recovery. Add transactional reservation/hold tables and allocation foreign keys; lock ordered provider/resource interval ranges in one database transaction, verify staff qualifications, locations, equipment capacity, schedule exceptions, existing bookings, external busy calendars and client overlap. For cross-store EA integration use an authoritative allocation layer with outbox/reconciliation or migrate to one authoritative scheduler; compensation is not atomicity. Prove concurrent requests cannot both commit. Return conflict without partial allocations; idempotency key scoped tenant + operation + payload hash. Timezone-safe interval comparisons. Provider-scoped access should show only appropriate allocations, reception/owner can view parent; completion and payment require policy across all component statuses. Revenue analytics counts parent once; utilization counts component intervals; commission allocation rule explicitly defined. Preserve purchased bundle snapshot even if component price/duration changes. Test cancellation, reschedule, conflicting staff/room, insufficient skills, DST, closed days, buffers, archived services, repeat request and rollback. Mixed parallel/sequential stages are future scope.

## 6. Package lifecycle

Package offer: {id,name,serviceId,visits,priceCents,validityDays,description,published,archived}. Validity 0 = no expiry. Membership copies offer name, serviceId,total,remaining,priceCents; stores customerId,packageId,issued,expiry,status,redeemed[],history[]. Existing sample records may omit new fields; default active/no expiry; preserve remaining balances. Status active/paused/cancelled; used-up and expired derived. Package catalog and client membership list are separate views. POST package-save validates active service, visit count 1–100, price, validity 0–730; package-archive toggles new sale availability; package-issue creates snapshot; package-status pause/resume/cancel; package-extend only noncancelled and no shortening; package-redeem validates completed matching visit/customer/service, active unexpired entitlement, remaining>0, unique redeemed appointment across memberships. Renewal issues a new entitlement, not an increase to old historic record. Archival doesn't delete memberships. Portal/site offers exclude archived/unpublished packages. Sale by staff records entitlement, **does not record actual payment**. Local test checkout creates entitlement and separate test purchase. Existing real gateway basic package CRUD/redeem only.

Production: add membership sale/payment link, refund/chargeback/void, expiry/timezone policy, booking vs completion entitlement, partial/multi-service packages, remaining-session reminders, audit with actor, append-only redemption ledger + unique constraint on appointment entitlement usage, transactional lock and nonnegative balance. Handle visit status correction/reversal and archive policy; no silent consumption or double deduction. Customer identity and remaining balance must be authorized. Historical redeem picker should use backend eligible visits endpoint with pagination, not just 60-day snapshot. Existing simple gateway records require additive migration; do not overwrite historical balances.

## 7. Backend port strategy and migration

First freeze API contract and capture fixtures (only fictitious). Add contract tests for current gateway and local adapter, compare types and errors. Implement real typed modules behind feature flags; do not route public API to localStorage or trust role/price/availability sent by browser. Add stable tenant identity and auth, migration/versioning, DB indexes and transactional reservation layer. Use server-provided capabilities to hide genuinely unavailable controls, not pretend success. Map EA ids vs new ids and snapshot historical price/service. Add observable jobs/outbox and idempotent handlers. Port CMS and promotions, team complex, package lifecycle, public portal, growth modules in slices. Cut over after parity tests with rollback, backup and restore, not by copying browser fixtures. The existing real backend remains untouched in this frontend increment.


## 8. Static call-site audit (2026-12-13)

A literal-call comparison of workspace.js against demo-adapter.js and local-operations.js found 90 distinct literal API/action strings and 64 explicitly dispatched local route names. These are counts of source strings, not runtime coverage; dynamic route composition, conditionally hidden legacy forms and dedicated CMS/growth op switches are not fully represented.

Known missing local dispatch families (some legacy UI controls can still be reached):
- Customer import/export and private photo upload/deletion; real pilot has customer-import, customer-export, customer-photo and customer-photo-delete. The growth portal has a separate illustrative photo model; unify instead of duplicating.
- Staff account-save, appointment resize, legacy site-asset/site-rollback: existing real backend functions differ from static adapter; production API parity needed.
- External CRM/Stripe calls (external-catalog/connect/disconnect/slots/test-cancel, stripe-checkout/reconcile, connector-activate/probe). Static sandbox channel settings replace the primary integration route; not real provider support.
- Actual integration-* configuration, OAuth, reminder policy, external send/reply, test calendar event, ICS, CRM mapping, digest, legacy calendar and Altegio probes; retain pilot test-only adapters and credentials boundary.
- AI-test, messaging-status, Instagram test reply, chatgpt-* and MCP toggle: actual local presentation is deliberately draft-only for setup assistant, FAQ/booking is deterministic, and external transport is disabled. Existing real gateway contracts remain separate.

Priority frontend gap: remove or capability-gate unreachable/unsupported legacy forms as part of the backend contract integration; they must never emit a false success. Browser navigation tests do not prove every control works. Keep these gaps in the issue tracker until actual acceptance. Do not market the showroom as fully connected production software.
