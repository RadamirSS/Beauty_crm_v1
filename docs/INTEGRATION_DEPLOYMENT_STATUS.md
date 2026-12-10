# Integration platform: isolated Mac Studio deployment

Branch `feature/integration-platform`, based on required `499243db169766574c2637cd4e80dc83cd067c63`. The current stable `beauty_crm` Compose project, its volumes, credentials, and tunnel remain separate and running. Its MySQL/CRM/gateway data was backed up privately before this deployment. The isolated project is `beautyintegration` in `/Users/Radamir/Projects/Beauty_CRM_Integration`, with separate named volumes and loopback ports 8480 (CRM), 8481 (protected edge), and 8482 (disabled legacy webhook). MySQL has no published host port.

## Access and protection

External Quick Tunnel: `https://spin-fixtures-looked-optimal.trycloudflare.com`, routed only to port 8481. A distinct LaunchAgent (`com.beautycrm.integration-tunnel`) keeps it running; the original stable-beta tunnel was not modified. Public site and booking are anonymous. Every staff workspace and technical owner route requires a separate strong HTTP Basic gate before the application session. Its credentials and all other secrets are in ignored `.local/integration/env`; only the five fictional application accounts use 6–7 character passwords. Short passwords are accepted only when both `INTEGRATION_PLATFORM=test` and `BEAUTY_DEMO_SHORT_PASSWORDS=1`. The normal 12-character account policy remains the default. Session cookies, CSRF, role authorization and login limits remain enabled.

Quick Tunnel URLs can change when recreated. No permanent Cloudflare named tunnel credentials were present on this Mac (`cloudflared tunnel list` reported missing origin certificate). OAuth callbacks, remote MCP linking and live provider webhooks are therefore not verified or activated. `META_MODE`, `IG_MODE`, `AI_MODE`, and `BEAUTY_MCP_MODE` remain off; no live messaging, charges or external CRM writes were enabled.

## Focused results

- Frontend dependency install and React build: pass (761.5 KB generated bundle). Docker CRM/gateway builds: pass.
- Gateway native tests under Node 22 and `TZ=Europe/Rome`: **78 passed, 0 failed**, including integration platform, visit checkout, MCP analytics, and ChatGPT setup suites. The initial UTC test invocation produced two DST test failures; rerun in the required Rome timezone passed. No application fix was needed for those tests.
- All five demo accounts signed in through the isolated edge; external Chromium verified owner 15 routes, manager 10, reception 4, professional 1, accountant 2. Owner integrations and ChatGPT sections opened; mobile 390px navigation opened without page overflow or JavaScript page errors.
- Real isolated backend smoke: created and edited a service, created a professional with a weekly schedule and lunch break, verified live booking days/slots, and created a fictional CRM appointment visible in the owner snapshot. The lunch interval was absent from available slots.
- Completed a fictional historical visit with an additional EUR 5 service, EUR 2 discount and EUR 10 card payment; the journal recorded EUR 10 and outstanding balance was EUR 19. ChatGPT configuration context, preview and explicit apply succeeded. These operations were exercised through actual gateway/CRM APIs; the guided form mutations were not independently clicked in the browser.
- Controlled gateway restart: service, professional, booking, journal entry and ChatGPT audit remained persisted. An immediate request during restart encountered a transient closed socket; after readiness the persisted state passed.
- Local/external HTTPS checks: public site and booking returned 200; anonymous and weak-credential staff/owner access returned 401; strong edge credential reached the workspace. No MySQL or direct gateway port is exposed externally.

## Limits for manual review

The new integration screens are present, but provider accounts/credentials are unavailable. WhatsApp Business, Instagram, Telegram, Resend, Google/Outlook, iCloud/CalDAV/ICS, Setmore, SimplyBook.me, Altegio and Stripe were not connected or verified live. Remote MCP and ChatGPT account linking remain disabled pending stable HTTPS plus OAuth provider configuration. Browser navigation and backend operations passed; not every guided form was clicked end to end. These are test-scope limits, not claims of live provider readiness.

## Operations

Run from `/Users/Radamir/Projects/Beauty_CRM_Integration`:

```sh
docker compose -p beautyintegration --env-file .local/integration/env -f compose.yaml up -d
docker compose -p beautyintegration --env-file .local/integration/env -f compose.yaml stop
docker compose -p beautyintegration --env-file .local/integration/env -f compose.yaml restart
docker compose -p beautyintegration --env-file .local/integration/env -f compose.yaml logs --tail 100 gateway
launchctl bootstrap gui/$(id -u) .local/integration/tunnel.plist
launchctl bootout gui/$(id -u) .local/integration/tunnel.plist
launchctl kickstart -k gui/$(id -u)/com.beautycrm.integration-tunnel
```

A recreated Quick Tunnel will get a new hostname. Update `BEAUTY_BASE_URL` in the private env and recreate CRM/gateway if that happens. Do not remove Compose volumes. Test fixtures use fictional data only.
