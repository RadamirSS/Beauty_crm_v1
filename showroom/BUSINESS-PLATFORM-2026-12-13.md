# Business platform expansion — 2026-12-13

## Scope and deployment
This branch extends the existing **showroom**, not the production Easy!Appointments gateway. It retains two business identities and the shared booking engine. The public production alias is intentionally not promoted by this change.

### Existing local demonstration
Use the Vercel project `beauty-crm-showroom`, branch `feature/vercel-showroom`, Node 22.x, build command `bash showroom/verify.sh`, output `showroom-dist`. No external credentials are required. This mode stores fictional state in localStorage. Changes propagate between same-origin tabs; refreshing the site loads the latest published content. Different browsers have different state.

### Optional shared demonstration
A separate server-backed demo mode is implemented in `api/showroom.mjs` and `showroom/shared-server.mjs`. Set these **server-only** environment variables in the Vercel environment used for the build:
- `BEAUTY_SHARED_DEMO=1`
- `BEAUTY_SHARED_REDIS_URL` — HTTPS Upstash Redis REST endpoint
- `BEAUTY_SHARED_REDIS_TOKEN` — REST token
- `BEAUTY_SHARED_NAMESPACE` — unique namespace per environment (e.g. `beauty-preview` and `beauty-production-demo`); use different databases/namespaces for preview and demo production
- `BEAUTY_SHARED_ADMIN_PASSWORD` — strong unique password, minimum 16 characters
- `BEAUTY_SHARED_SESSION_SECRET` — random secret, minimum 32 characters

Never expose these variables in the browser or commit them. No Redis credentials have been configured or verified in this work. The memory-store contract tests exercise shared publishing, staff login, one-time client invitation, cross-session identity and concurrent booking. The live Upstash/Vercel shared runtime still needs integration testing after the environment is configured. Shared mode deliberately does not import localStorage records, expose reset, or silently fall back to local state during storage failure. It is not a real customer-data platform. Only fictional contacts are allowed; no payment or external message is sent. The demo administrator logs in as `demo` with the configured password. In Growth > Overview the administrator creates a one-time invitation for a fictional client, valid for 15 minutes. The client enters it at /salon/portal.html. Keep actual customer data and actual financial/medical information out of the showroom.

## CMS / website
- Existing Website editor links to expanded Website management (`#cms`) on both business workspaces.
- Homepage copy, button, image, localized section titles and body, menu order and visibility, contact info, gallery upload, offer management.
- Offer records link to an existing bookable service; active date range, localized title/description, image, price and explicit published flag. Overlapping published offers for the same service are rejected. Catalog and new bookings use the same effective price, and prior bookings retain their agreed price.
- Existing catalog/staff editing is reflected in public listings and booking. Existing open tabs refresh after storage changes; shared mode polls every 12 seconds while visible.
- Dedicated public pages: /salon/explore.html, /salon/offers.html, /salon/events.html, /salon/academy.html, /salon/consultation.html, /salon/loyalty.html, /salon/packages.html; /nails/explore.html and /nails/offers.html. Site menu remains compact. The portal and existing online booking remain accessible.
- Staff event and course CMS edits publish directly to the respective customer pages. Gifts: custom denominations, design and requested delivery date. Real delivery/payment is not performed.

## Client and staff functions
- Profile, history, packages, remaining visits, measurement trend chart, consent-gated illustrative before/after photos and staff-approved notes.
- Loyalty tiers, paid-visit points, threshold rewards, referral bonus based on first completed paid visit, consented family grouping (not shared financial balance).
- Gift card issue/partial redemption/expiry and QR verification. Event registration/capacity, QR ticket verification, one-time staff check-in and attendee feedback. QR images are generated locally with a pinned encoder; no external QR service.
- Academy course catalog, lesson text/video link, completion tracking, multiple-choice quiz and printable demo certificate. Not a real accredited qualification, video hosting or webinar platform.
- Follow-up queue with consent recheck at simulated delivery; staff-approved content queue remains a simulation.
- Customer portal web app manifest, not verified offline/installability on actual iOS/Android.
- Existing integration platform remains separate; no external accounts/credentials or payments are configured.

## What is not complete
The supplied NM Studio proposal (14 areas) includes actual LLM assistant/knowledge base, real messaging, live Stripe or another payment provider, scheduled gift delivery, automated social publishing, video editing/subtitles, webinars and complete marketing/campaign analytics. Existing connectors are only a test foundation; do not mark these as production-ready. Shared demo is not full tenant isolation, legal GDPR compliance, accounting, secure production photo storage or real customer onboarding. Production gateway and database migrations, durable role-based authentication, access audit, backup/restore, data-retention controls and real provider tests remain separate work. The showroom cannot safely accept real personal data.

## Verification
Run `bash showroom/verify.sh`; set `SHOWROOM_BROWSER_QA=1` for full Chromium checks outside Vercel preview. Preview deploy automatically runs tests in isolated local mode, then rebuilds shared output only if explicitly configured. Test coverage includes both sites, four languages, desktop/mobile layouts, booking, CMS cross-tab publication, effective prices, separate business records, shared server memory store authorization/concurrency, and selected portal workflows.
