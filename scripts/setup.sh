#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
command -v docker >/dev/null || { echo "Install Docker Desktop first."; exit 1; }
docker compose version >/dev/null
if [[ ! -f .env ]]; then
  umask 077
  cp .env.example .env
  # The example has no secrets; append generated values, never print them.
  awk '!/^DB_PASSWORD=|^DB_ROOT_PASSWORD=/' .env > .env.tmp
  printf 'DB_PASSWORD=%s\nDB_ROOT_PASSWORD=%s\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" >> .env.tmp
  mv .env.tmp .env
fi
git submodule update --init --recursive
docker compose config --quiet
docker compose up -d --build
echo "Open http://localhost:8080/ for the CRM installation wizard."
