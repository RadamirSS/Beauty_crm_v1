#!/usr/bin/env bash
set -euo pipefail
export TZ=Europe/Rome
node --test showroom/i18n.test.mjs showroom/demo-adapter.test.mjs gateway/public-booking-calendar.test.mjs
node showroom/build.mjs
if [[ "${VERCEL_ENV:-}" == preview || "${SHOWROOM_BROWSER_QA:-0}" == 1 ]]; then
  npm ci --prefix scripts/qa
  scripts/qa/node_modules/.bin/playwright install chromium --only-shell
  node showroom/browser-audit.mjs
fi
