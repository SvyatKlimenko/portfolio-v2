#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
exec 9>/srv/sviat/.publish.lock
flock -n 9 || { echo 'Another publication is running'; exit 75; }
test -f .env.production.local || { echo 'Create .env.production.local first'; exit 1; }
# The file is private and shell-compatible. Never put secrets in NEXT_PUBLIC_*.
set -a
source .env.production.local
set +a
: "${NEXT_PUBLIC_SITE_URL:?Set canonical HTTPS origin}"
: "${WORDPRESS_URL:?Set production CMS URL}"
: "${NEXT_PUBLIC_WORDPRESS_ORIGIN:?Set preview origin}"
stage() { if [ "${SVIAT_STAGE_REPORT:-}" = 1 ]; then python3 deploy/publish-worker.py "$1"; fi; }
stage dependencies
npm ci
# Avoid reusing stale CMS responses between releases.
if [ -d .next/cache/fetch-cache ]; then
  rm -rf .next/cache/fetch-cache
fi
stage build
npm run build
stage check
node scripts/check-seo.mjs
stage publish
release="/srv/sviat/releases/$(date -u +%Y%m%dT%H%M%SZ)-$(git rev-parse --short HEAD)"
mkdir -p "$release"
cp -a out/. "$release/"
# Keep old hashed assets available for visitors with an already open page.
if [ -d /srv/sviat/current/_next/static ]; then
  cp -an /srv/sviat/current/_next/static/. "$release/_next/static/"
fi
chmod -R a+rX,go-w "$release"
# -n: a stale current.next left by an interrupted run must be replaced, not entered.
ln -sfn "$release" /srv/sviat/current.next
mv -Tf /srv/sviat/current.next /srv/sviat/current
printf 'Published %s\n' "$release"
# Keep the newest releases for rollback; never remove the active one.
active="$(readlink -f /srv/sviat/current)"
ls -1dt /srv/sviat/releases/*/ | tail -n +8 | while read -r old; do [ "$(readlink -f "$old")" = "$active" ] || rm -rf "$old"; done
