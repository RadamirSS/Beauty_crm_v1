# Beauty CRM — Stage 1 commercial presentation
Fictional-data showroom, not a production SaaS. Root / preserves the single-photo editorial overview and two distinct product configurations with four direct product links. The dedicated gallery groups four primary products and seven deeper module demos; the filters, zoomable real screenshots and separate product tabs are retained.

## Source and release
- showroom/demo-center.html and showroom/presentation/*.html: 12 commercial pages.
- presentation.css / presentation.js: editorial components, navigation, guided workflow, catalog, request preparation and calculator.
- site/messages.json: seven languages (IT, EN, RU, UK, FR, DE, ES); new copy translated with the existing exact-message resolver.
- showroom/public-sites.mjs: generated Sofia and Maison Aura customer pages and booking templates.
- showroom/presentation/capture.mjs: actual isolated Chromium screenshots, dedicated solo calendar/CMS/promotions, desktop/mobile public layouts and seven-language share images. Non-browser builds contain temporary placeholders; never publish them.
- SHOWROOM_BROWSER_QA=1 bash showroom/verify.sh: unit tests, build, Chromium browser gate and screenshot capture. Vercel preview and production run the same gate automatically. Approve only a successful build; retain rollback.

## Boundaries
No real backend changes, external messages, payments or production AI. Data is fictional and local to the same browser. Sales contact links remain hidden until explicitly approved public sales contacts are configured in presentation.js. Photo sources are fixed Pexels IDs; use vendored JPEGs when available, otherwise fetch the specified IDs. The build records source, byte size and SHA-256 in /studio/images/photo-manifest.json and fails if a required photo is unavailable on Vercel, rather than silently replacing it. Local-only explicit fallback is available with BEAUTY_ALLOW_ASSET_FALLBACK=1. See site/images/SOURCES.md and commercial-release documentation.
