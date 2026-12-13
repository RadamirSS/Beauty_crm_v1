#!/usr/bin/env bash
set -euo pipefail
export TZ=Europe/Rome
node --test showroom/i18n.test.mjs showroom/demo-adapter.test.mjs showroom/shared-server.test.mjs gateway/public-booking-calendar.test.mjs
node showroom/build.mjs
if [[ "${VERCEL_ENV:-}" == preview || "${SHOWROOM_BROWSER_QA:-0}" == 1 ]]; then
  npm ci --prefix scripts/qa
  if [[ "${VERCEL:-0}" == 1 ]]; then
    npm install --prefix scripts/qa --no-save --package-lock=false --ignore-scripts @sparticuz/chromium@140.0.0
    SHOWROOM_SERVERLESS_CHROMIUM=1 node showroom/browser-audit.mjs
  else
    scripts/qa/node_modules/.bin/playwright install chromium --only-shell
    node showroom/browser-audit.mjs
  fi
fi
