# Status
Repository milestone: local full-cycle booking pilot prepared; runtime unverified.
- Added site with live catalog, native date picker and CRM availability; server-side API gateway; local text-chat simulator with booking, move and cancel and optional Meta test webhook; management token, simulated reminders, polling and waitlist; scripts and unit tests.
- Docker build/installation and real CRM booking have not been executed. Meta credentials absent. No public deployment.
- Production blockers: cross-channel atomicity, verified identity, durable job/reconciliation, lab authentication, native appointment ingestion, privacy/security review, encrypted native Flow endpoint and approved templates.

## CRM integrations milestone
- Local owner portal, authenticated connector registry, encrypted active EA configuration, safe source-switch restrictions, external EA test option, SimplyBook.me and Setmore read-only credential/catalog probes, tests and docs added. No vendor account connected. Other CRM booking adapters are not implemented. Unit/runtime tests not yet executed.

## Remote demo — 2026-12-09
Existing database preserved; Cloudflare quick tunnel running under launchd (`com.beautycrm.tunnel`). Provider account `beauty` is separate from the administrator. Credentials and current URL are under ignored `.local/` and `.env` only.
Executed HTTPS smoke checks passed: public pages/images, staff authentication, owner-only integration status, provider login/CSRF/session/calendar, public booking creation, occupied-slot exclusion, conflict rejection, cancellation and slot release. Direct CRM API and unverified native appointment writes are blocked by the public edge; create/reschedule through the shared gateway. Docker build and Node syntax checks passed. Temporary tunnel hostname can change after tunnel restart. Real WhatsApp remains disabled.

## Design and localization — 2026-12-09
Central four-language catalog (IT default, EN/RU/UK), persistent visible selector, shared service/chat/notification/error localization and native CRM language packs. Narrow build-time language/layout overlay leaves the pinned upstream submodule untouched. Internal CRM API fan-out uses a separate rate-limit bucket; public edge and login limits remain enabled. Ivory/nude visual refresh, local licensed illustration photography, treatment cards, portfolio, contact section, mobile booking slot buttons and localized chat actions.
Verified: 17 Node tests; 96 layout checks (six custom interfaces × four languages × 375/390/768/1440 px), no horizontal overflow or browser JS errors; native login language for all four locales; external mobile browser service preselection/booking confirmation/cancellation for all four languages. External HTTPS smoke passed: provider login/calendar session, owner restrictions, direct API/write blocking, booking conflict rejection and slot release. Existing credentials, database volumes and tunnel preserved. Native CRM remote appointment creation remains intentionally blocked; website/chat use the shared booking gateway. Photographs are illustrative, not actual treatment results; see site/images/SOURCES.md.
Localized chat booking and cancellation also passed over HTTPS in all four languages. The public mobile language selector persisted Ukrainian across reload, with all six live CRM service cards rendered.

## Professional workspace — feature/professional-workspace
New standalone responsive owner interface, structured four-language labels, CRM-backed calendar and booking actions, customer creation and notes, service creation/edit/assignment, team read view, draft/publish site settings, appointment metadata, recorded payment/expense totals, service analytics, persisted simulation switches. Existing Easy!Appointments remains authoritative. Legacy data with no agreed price is shown as unknown. SQLite business metadata is additive. Static syntax checks only; runtime, vendor API writes, browser and HTTPS behavior require validation on Mac Studio. Main and live demo intentionally unchanged. See docs/workspace-v2.md for outstanding functionality and deployment gates.

Added calendar month view, working-hours shading, drag-to-reschedule confirmation and editable regular provider schedule with rejection when existing future bookings conflict. Runtime checks outstanding.
