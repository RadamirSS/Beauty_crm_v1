# Beauty CRM — developer handover / master index
Updated 2026-12-13. Branch `feature/vercel-showroom`. Commercial landing baseline `bea5b9a`, with subsequent localization-readiness fix; deployment acceptance must be tied to the exact Vercel commit. Previous accepted deployment was `d67b6fc`. This document supersedes older scope/status claims for the showroom only. **It does not certify production readiness.**

## Read in this order

1. [Product and implementation matrix](PRODUCT_AND_IMPLEMENTATION_MATRIX.md) — intended product, UX and per-module status; NM Studio proposal coverage.
2. [Backend integration contract](BACKEND_INTEGRATION_CONTRACT.md) — current source map, data ownership, endpoints, multi-staff reservation, package lifecycle, synchronization and migration.
3. [Assistant and release requirements](ASSISTANT_AND_RELEASE_REQUIREMENTS.md) — existing ChatGPT capabilities versus future agent, tests, security, acceptance and phased delivery.

Existing engineering evidence: [CODE_AUDIT_HANDOVER.md](CODE_AUDIT_HANDOVER.md), [workspace-v2.md](workspace-v2.md), [INTEGRATION_PLATFORM.md](INTEGRATION_PLATFORM.md), [INTEGRATION_DEPLOYMENT_STATUS.md](INTEGRATION_DEPLOYMENT_STATUS.md), [PUBLIC_STUDIO_SITE_AND_BOOKING.md](PUBLIC_STUDIO_SITE_AND_BOOKING.md), [qa/KNOWN_LIMITATIONS.md](qa/KNOWN_LIMITATIONS.md), [qa/TEST_MATRIX.md](qa/TEST_MATRIX.md), [qa/SECURITY_REPORT.md](qa/SECURITY_REPORT.md), [DAILY_WORKFLOWS_AND_CHATGPT.md](DAILY_WORKFLOWS_AND_CHATGPT.md). Historical [proposal audit](../showroom/NM-STUDIO-COVERAGE-2026-12-13.md) and [showroom expansion](../showroom/BUSINESS-PLATFORM-2026-12-13.md) are snapshots; some listed gaps were subsequently implemented locally, not in the real gateway.

## Current commercial entry point

The premium commercial presentation is a separate static module; see [presentation documentation](../showroom/presentation/README.md). Home and 11 independent product/information pages are localized. Existing 11 operational links are unchanged. Screenshot assets are captured during browser QA. Presentation interactions do not write to the backend. The existing technical matrix and API contract remain authoritative for production gaps.

The public root is generated from `showroom/demo-center.html` by `showroom/build.mjs`. It presents 11 existing routes, a sticky header, language dropdown, five-section burger navigation with individually addressable views (?section=web, crm, modules, how, custom), expanded descriptions and a complete booking-to-CRM walkthrough. Italian is default; EN/RU/UK share `beauty-language` and the existing dictionary. These are presentation changes, not additional production backend capabilities.

| Demo route | Backend developer responsibility |
|---|---|
| /nails/ and /salon/ | Tenant-scoped published catalog, content, team, hours, prices and availability |
| /studio/workspace/?business=nails&mode=solo#overview | Solo business policy and daily operational APIs |
| /studio/workspace/?business=salon&mode=salon#overview | Team scheduling, permissions and operations |
| #promotions | Effective price, validity and publish/unpublish lifecycle |
| #cms | Draft/revision/published content and media |
| /salon/portal.html | Verified customer identity and own entitlements |
| #experience | Packages, loyalty, gifts, events, courses and consent |
| #demo-tools | Actual provider adapters, payments, marketing, AI and reconciliation |
| /salon/portal.html?tab=checkout | Payment intent, signed webhook, idempotent fulfillment |
| /studio/chat.html?business=salon | Channel identity, deterministic booking tools, actual transport and handoff |

Hash-only routes in the table refer to the salon workspace URL above. The existing detailed matrix and contract describe each operation. Do not implement the landing page as a separate backend service.

## Backend developer first deliverable
Before changing behavior, record the checkout SHA and current test results. Produce a route/action inventory mapping every frontend request to a real gateway handler, status (implemented / partial / missing), authorization, storage and acceptance test. Keep browser demo working while replacing its adapter with a real API client in a separate environment. Prioritize server-owned booking/tenant boundaries, then published CMS and packages, then client portal and external providers. Do not treat the browser models as trusted server logic or expose real personal data in the public showroom. See the three required documents above for concrete contracts and release gates.

## Critical distinction
- **Public interactive sample:** Vercel `beauty-crm-showroom.vercel.app`, static HTML/React + browser adapter. Fictional data; each browser has its own state; same-origin tabs share it. No actual payments, LLM invocation, message delivery or provider authorization. New product features must not be called production-ready just because the local UI responds.
- **Optional shared sample:** serverless endpoint + Redis CAS, test credentials, invitation access; code and memory-store tests exist, deployment with actual Redis/credentials not verified.
- **Existing real local pilot:** Docker + Easy!Appointments + MySQL + Node gateway + SQLite metadata; previous isolated stack validation is recorded in INTEGRATION_DEPLOYMENT_STATUS. Main and Mac Studio runtime are not modified by showroom changes. Only one business per deployed backend is currently supported. Never import arbitrary browser state into a real tenant.

## Release ownership
The backend developer should first reproduce the existing pilot from source and tests, then implement the contract gaps in small vertical slices. Keep the public sample branch separate until the real APIs and UI have independent acceptance. The old draft PRs are stacked; review their merge bases instead of merging blindly. A running Vercel static site does not prove that the local Docker stack or a real provider works.

## Source review boundary
The 2026-12-13 handover reviewed branch changes versus main, the current frontend/adapter/model, build scripts, Compose, server routing, SQLite store, auth/business modules, and existing integration/QA documentation. Upstream vendor source and every individual test were not re-audited line by line; existing reports describe earlier revisions, not a fresh full production acceptance.
