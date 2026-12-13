#!/usr/bin/env bash
set -euo pipefail
export TZ=Europe/Rome
node --test showroom/i18n.test.mjs showroom/demo-adapter.test.mjs showroom/shared-server.test.mjs gateway/public-booking-calendar.test.mjs
if [[ "${BEAUTY_SHARED_DEMO:-0}" == 1 ]]; then
  node -e 'const e=process.env; if (!e.BEAUTY_SHARED_REDIS_URL || !e.BEAUTY_SHARED_REDIS_TOKEN || (e.BEAUTY_SHARED_SESSION_SECRET||"").length<32 || (e.BEAUTY_SHARED_ADMIN_PASSWORD||"").length<16) { console.error("Shared demo configuration incomplete"); process.exit(1) }'
fi
if [[ "${BEAUTY_SHARED_DEMO:-0}" == 1 && ( "${VERCEL_ENV:-}" == preview || "${VERCEL_ENV:-}" == production || "${SHOWROOM_BROWSER_QA:-0}" == 1 ) ]]; then BEAUTY_SHARED_DEMO=0 node showroom/build.mjs; else node showroom/build.mjs; fi
if [[ "${VERCEL_ENV:-}" == preview || "${VERCEL_ENV:-}" == production || "${SHOWROOM_BROWSER_QA:-0}" == 1 ]]; then
  npm ci --prefix scripts/qa
  if [[ "${VERCEL:-0}" == 1 ]]; then
    npm install --prefix scripts/qa --no-save --package-lock=false --ignore-scripts @sparticuz/chromium@140.0.0
    SHOWROOM_SERVERLESS_CHROMIUM=1 node showroom/browser-audit.mjs
  else
    scripts/qa/node_modules/.bin/playwright install chromium --only-shell
    node showroom/browser-audit.mjs
  fi
  if [[ "${BEAUTY_SHARED_DEMO:-0}" == 1 ]]; then
    media="$(mktemp -d)"
    cp -R showroom-dist/presentation/media/. "$media/"
    node showroom/build.mjs
    cp -R "$media/." showroom-dist/presentation/media/
    rm -rf "$media"
  fi
fi
