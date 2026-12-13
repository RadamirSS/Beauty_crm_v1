# Beauty CRM — commercial presentation
The existing Vercel showroom is a fictional-data product showcase, not a production SaaS. Root / now presents an editorial hero, two product configurations, five-step guided tour, bento feature grid, selectable integrations, comparison and searchable-by-category product gallery. Eleven actual product links remain unchanged. The presentation module is separate from the operational UI and never writes to the CRM.
## Source
- showroom/demo-center.html: home.
- showroom/presentation/*.html: 11 independent pages (platform, individual, business, booking, operations, sales, automation, client, demos, custom, contact).
- presentation.css / presentation.js / brand.svg: design system, dropdown, navigation, tour, gallery, integration explorer, copy-only inquiry.
- site/messages.json: IT/EN/RU/UK text. Screenshots are Italian; app itself supports all four languages.
- showroom/presentation/capture.mjs: captures 20 real product previews (including mobile) and 4 share images from isolated Chromium. Production browser audit generates the assets; non-browser local build uses temporary photo placeholders. No real user data, no third-party CRM screenshots. Stock photography is reused from existing licensed showroom assets; see site/images/SOURCES.md and showroom/public-sites.mjs.
## Release
Run SHOWROOM_BROWSER_QA=1 bash showroom/verify.sh. Keep the existing browser functional gate and 4-language mobile/desktop matrix. Screenshot generation is fail-closed. Verify output manifest, browser audit zero errors, and actual public root HTML after publication. Only promote an accepted deployment. Verify all demo destinations.
## Boundaries
No new real backend functions were implemented. Contact page copies inquiry locally, does not send; owner must provide verified commercial contact details before adding direct messaging. Prices and real provider integrations are not asserted. See master handover, implementation matrix and backend contract. The visual presentation uses local system serif/sans font stack rather than downloading font dependencies; no third-party tracking. Images are captured during build, so screenshots depict the release's actual UI. No external provider sends are executed.
