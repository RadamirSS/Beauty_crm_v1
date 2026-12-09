# Beauty Business Workspace v3

## Design direction
Independent business application, not a reskin of Easy!Appointments. Neutral white/lavender operational palette, compact grouped sidebar, purpose-drawn SVG line icons, readable hierarchy and real data. Customer website remains separate.

## Implementation
- React 18 application screens for all 14 routes, provider-only calendar, responsive app shell and real role labels.
- Overview with actual daily and weekly appointments, permission-aware metrics, clickable appointment list and chart.
- Day/staff and week calendar grids, quarter-hour targets (the existing booking form still validates actual availability), month/list, mobile agenda/grid switch, filters, confirmed-event drag to reschedule form.
- Search/paginate client list, service status/search cards, staff working hours, inbox, finance, automation switches, inventory, packages, analytics, connector catalog, CMS with live draft summary and settings tabs.
- Existing tested/partially tested API, CSRF, booking and edit dialog actions are reused. Existing complex editor panels are mounted inside React via a narrow DOM adapter rather than rewritten. No business API, permission, persistent volume or tunnel changes.
- Mobile bottom navigation, full-height drawer with dismissible scrim, appointment cards instead of horizontal desktop tables, mobile record layout for remaining tables, intentional horizontal scroll only for the timetable grid.
- Four locales; known demo service names use the existing translation catalog, customized service names use configured translations, no invented translations.
- Sidebar shows the signed-in username and role, preventing confusion between reception and owner. Restricted financial information is not presented as zero on overview.
- No new third-party UI CDN. React/esbuild bundled during CRM image build. Direct dependencies pinned; npm lockfile not generated in the restricted environment. Generate and commit a lockfile during first successful build.

## Deploy
On existing Mac Studio, fetch feature/professional-workspace and rebuild CRM image (new Node build stage). Keep DB and gateway volumes, credentials, and tunnel. No need to rebuild gateway unless other changes require it. Use existing owner account at /studio/workspace/?lang=ru.

For local build from repository root:
```sh
npm --prefix workspace-ui install --no-audit --no-fund
npm --prefix workspace-ui run build
docker compose build crm
docker compose up -d --no-deps crm
```

## Visual acceptance (not executed here)
At 390, 768, 1440 and 1920 CSS px, owner and reception accounts, all four locales:
1. Owner in salon mode sees 14 routes, reception sees 4; role displayed.
2. Main page has no page-wide horizontal scroll; mobile drawer dismisses via scrim, close, or navigation. Bottom bar does not cover content.
3. Overview displays actual appointments and meaningful permissions, calendar day/week/month/list and mobile agenda; booking, move, status and cancellation open existing functional forms.
4. Customers search and pagination, service cards, team, inbox, finance, automation, analytics, integrations, inventory and packages render with live data.
5. CMS edit/preview/save/publish and settings tabs expose existing controls; image upload and advanced edits remain available.
6. Verify all dialogs at mobile width, keyboard navigation, logout and no browser console errors.
7. Capture actual desktop/mobile screenshots (dashboard, calendar, clients, services, CMS), not conceptual images.

No local Mac Studio, Docker socket or package registry access was available from this editing session. Source parse checks only; npm build and browser/runtime validation still pending. The existing public deployment is not changed by this commit.

Source-level element-tree harness exercised all 14 routes plus calendar variants and provider view using fictional fixtures; no DOM/layout verification.
