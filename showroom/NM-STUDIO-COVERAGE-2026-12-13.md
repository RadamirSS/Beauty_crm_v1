# NM Studio proposal — functional coverage audit (2026-12-13)

Scope: the 14 numbered areas of the supplied Italian proposal, pages 2–8. The implementation is an isolated **fictional-data showroom**, not the production gateway. No client data from the PDF is copied into fixtures. The existing brand and two-demo separation are preserved.

| Proposal area | Showroom coverage after this increment | Remaining work |
|---|---|---|
| 01 AI virtual assistant | Existing deterministic booking/chat simulator; integration foundation elsewhere in repo | Approved knowledge base, natural language model, human handoff, real channel transports, multilingual aftercare and safety review |
| 02 Client area | Profile selection for fictional clients, appointments, remaining sessions, progress, measurement log, loyalty, event and course access | Secure identity, cross-device data, private photo storage, graphs, approved advice, consent, installable PWA and real purchase/renewal |
| 03 Booking | Existing duration-aware booking, staff calendars, availability, cancellation/reschedule and waiting list | Production resource and concurrency regression, deposits, actual notification delivery, recurring treatment workflow validation |
| 04 Follow-up | Staff-controlled demo queue for review, rebooking, reactivation, birthday, promotion and postcare, requiring recorded marketing consent | Automated triggers and templates, delivery scheduling, consent purposes and withdrawal enforcement at send time, message provider tests |
| 05 Loyalty | Configurable points per euro and reward threshold, ledger, award only completed paid visits once, redeem without negative balance | Tiers, referral, family, birthday offers, digital card, refunds and reversal rules |
| 06 Gift cards | Existing recipient/message request and preview; staff activation, expiry, partial use, balance, redemption history | Actual checkout, signed verification/QR, scheduled delivery, multiple product types/designs, refunds, accounting |
| 07 Guidance | Category and non-medical preference form from fictional profile, CRM lead with status, link to book | Branching questionnaire, informative matching, anonymous lead consent, ad attribution; no medical advice |
| 08 Academy | Course catalog, staff creation with lesson titles, demo enrollment, lesson progress | Secure content delivery, video, tests, certificates, webinar, materials, payments, seats for in-person classes |
| 09 Events | Creation, capacity, registration, unique reference and one-time manual check-in | Actual ticket payment, QR scanning, reminders, post-event follow-up, cancellations and feedback |
| 10 Social | Multi-channel draft text/calendar, explicit approval before simulation queue | Real AI/video/text generation, subtitles, translation, publishing APIs and analytics |
| 11 CRM | Existing clients and booking; shared package memberships and redemption, leads, tasks, gift/loyalty records | Production persistence, access policy, segmentation, provider assignments, integrations and reporting |
| 12 Analytics | Existing appointment analytics plus counts of leads, manually booked-status ratio, packages, recorded payments, gifts and registrations | Cohort/time-window reporting, occupancy, marketing attribution, campaign ROI, reconciled revenue |
| 13 Website | Existing two sites, salon link to portal and showroom entries | Integration into actual salon site, campaign landing pages, consent-aware analytics and SEO with real domain |
| 14 Privacy | Demo register and reviewed status, explicit fictional-data warnings, no external sends or payments | Authenticated customer area, authorization, encrypted private assets, backups/restoration, retention/deletion, consent records and legal/security assessment |

## Entry points

- /salon/portal.html — select fictional client; browse plan, submit consultation request, enroll in event or course.
- /studio/workspace/?business=salon&mode=salon#experience — existing salon workspace, optional growth module.
- Existing salon gift form creates a request visible under Growth > Gift cards.
- Existing CRM Packages routes and new growth plan views share one membership model.

## Implementation boundary

The adapter and new model store data in browser localStorage under the existing business-specific key. This is not authorization, server-side security, multi-device synchronization, financial processing, GDPR certification, or actual AI/marketing automation. Staff and customer views are on the same origin only to demonstrate data flow. Do not enter real information or use these interfaces for actual business transactions.

Main and local Docker deployments are not modified. Before pilot deployment, port domain operations to an authenticated gateway with tenant-scoped persistence, role checks and transaction/idempotency guarantees. Connect providers in sandbox mode, verify privacy/security and backup/restore, and run independent regression tests. User-generated content and brand-specific names are not automatically translated.
