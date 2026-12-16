# Stage 1 — Commercial presentation implementation
Base c528ba00f9032300b95e6d92c70ebfd36e17fcbb. Work branch commercial/stage-1-presentation. Frontend/showroom only. No gateway/API/database/infra changes. Workspace functional redesign is Stage 2.

## Implemented in source
- Two differentiated product paths, preserved four direct entry links, single editorial hero, optional module treatment, route-specific actions and consistent CSS.
- Targeted editorial revisions across the 12 presentation pages, removal of generic CTA/repeated feature captions, explicit demo boundaries and correct independent business links; added seven-language copy.
- Demo catalogue: four main products, seven deeper modules, real zoomable screenshots, filters, reset instructions and inquiry CTA; dedicated screenshots for solo calendar, CMS and promotions.
- Sofia: accessible offer/combination links, improved copy, gallery and catalogue result count. Maison Aura: team service links, available-time actions, additional client experiences placed after core offering; same existing local business data and booking operations.
- Booking: single localized H1, inline fictional-data guidance, local-time wording, mobile service/price/duration/date summary, selection styling, finite price fallback and aria-current step. No scheduling algorithm rewrite.
- Contact: localized sample inquiry (never overwrites entered text), clipboard fallback, reset anchor and calculator browser checks. Actual public WhatsApp/email are not approved: direct links stay hidden.
- Photos: fixed source IDs, vendored-file support, provenance/hash manifest and fail-closed deployment if required photos are unavailable; no random production fallback. Stock images remain illustrative; no new model/photographer approval claimed.
- Updated browser acceptance assertions, static localization tests, stage-specific screenshot capture for all 16 public routes at desktop and mobile, and design/content docs.

## Verification status before remote build
Static source review and generated template extraction passed in tool environment; all new text rows have complete seven-language entries. Full Node/Chromium suite and screenshot review must be verified from the actual build, not inferred. No local Git checkout/network in tool environment. Do not claim final visual acceptance or real Safari until verified.

## Open acceptance items
1. Approved sales WhatsApp/email and real contact link test.
2. Approved photo binaries vendored into repository and manual image/license/crop review; the fixed remote-source manifest is not binary pinning.
3. Independent screenshot review of desktop and mobile output and true Safari acceptance.
4. Remote build/test status and public anonymous access verification; only promote a verified build. Keep previous production available.
5. Full linguistic proofreading and workspace-level refactoring are deferred to Stage 2/3 as agreed.
