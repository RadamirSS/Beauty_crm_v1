# Isolated acceptance commands

Never run destructive suites against the public demo. `compose.qa.yaml` uses project `beautyqa`, loopback ports 8380–8384 and separate named volumes. Its fault proxy forwards requests to a real restored CRM/MySQL; it is not a mocked booking engine. Secrets and artifacts belong under ignored `.local/qa/`.

1. `node scripts/qa/environment.mjs backup` then `node scripts/qa/environment.mjs restore` creates a recoverable backup and restores it into the isolated project. Existing QA volumes are not reset automatically.
2. `docker compose -p beautyqa --env-file .local/qa/env -f compose.yaml -f compose.qa.yaml up -d --build`
3. `docker compose -p beautyqa --env-file .local/qa/env -f compose.yaml -f compose.qa.yaml exec -T gateway sh -c 'cd /qa; node --test gateway/*.test.mjs'`
4. `node scripts/qa/integration.mjs` then `node scripts/qa/extended.mjs`, then `node scripts/qa/security.mjs`.
5. `npm --prefix scripts/qa ci` and `npm --prefix scripts/qa exec -- playwright install chromium firefox webkit`; `node scripts/qa/browser.mjs`. Optional `QA_CHROMIUM_PATH` reuses an existing compatible Chromium binary; `QA_PLAYWRIGHT_MODULE` overrides module resolution.
6. `QA_LOAD_SECONDS=600 node scripts/qa/load.mjs` (10 minutes, bounded bursts of 10/25/50 synthetic local clients).
7. `node scripts/qa/recovery.mjs` **after** load/browser checks finish; it deliberately interrupts isolated services.
8. Re-run unit, API and browser suites after relevant source changes, rebuild the demo only after reviewing reports.

The shared test helper supplies TEST-NET client IPs to the local edge, representing distinct synthetic clients; dedicated abuse tests exercise a fixed-IP rate limit. Cloudflare overwrites that header on Internet requests. No high-volume tests target the tunnel or external vendors. Core suites generate unique fictional fixtures and intentionally retain their isolated data for inspection. Re-run extended once per fresh integration fixture (cash closure is intentionally immutable).

Reports: `.local/qa/reports/*.json`; failed browser screenshots/traces: `.local/qa/browser/`. Authenticated traces must never be committed. Committed `docs/qa/` reports summarize sanitized evidence only. `QA_STATUS.md` is the continuation checkpoint.
