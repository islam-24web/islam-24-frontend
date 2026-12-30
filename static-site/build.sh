#!/bin/bash
# Builds the static copy from the CMS and uploads it:
# --deploy to the test address, --live to islam-24.com. Keys come from set-keys.sh and are not printed.
# --cloud: for Cloudflare Workers Builds. Builds and checks the live copy only; the key is the build
# secret STRAPI_API_TOKEN, and Cloudflare uploads the result with its own deploy command.
set -euo pipefail
cd "$(dirname "$0")/.."
keys="$HOME/.config/islam24-static"
mode="${1:-}"
if [ "$mode" = "--cloud" ]; then
  key="${STRAPI_API_TOKEN:-}"; unset STRAPI_API_TOKEN # only the read-only door gets it, not next build
else
  [ -f "$keys/strapi.env" ] && key=$(sed -n 's/^STRAPI_API_TOKEN=//p' "$keys/strapi.env") || key=
fi
[ -n "$key" ] || { echo "No CMS key: run static-site/set-keys.sh, or set the build secret STRAPI_API_TOKEN"; exit 1; }
cms=https://islam-24-backend-production.up.railway.app
export NEXT_PUBLIC_STRAPI_URL=$cms STRAPI_INTERNAL_URL=http://127.0.0.1:14337 NEXT_PUBLIC_SITE_URL=https://islam-24.com \
  STRAPI_MEDIA_HOST=res.cloudinary.com USE_CMS_HOMEPAGE=true USE_AUTO_CATEGORY_STRIPS=true STATIC_SITE=1 CMS_TIMEOUT_MS=60000 WRANGLER_SEND_METRICS=false
STATIC_BUILD_ID=$(git rev-parse --short=12 HEAD); export STATIC_BUILD_ID
case "$mode" in --live|--cloud) ;; *) export TEST_COPY=1 ;; esac
pids=()
trap 'for p in "${pids[@]}"; do kill "$p" 2>/dev/null || true; done' EXIT
STRAPI_API_TOKEN=$key CMS_ORIGIN=$cms node static-site/cms-proxy.mjs & pids+=($!)
# The CMS may be asleep: the first question wakes it (the door tries three times).
for _ in $(seq 1 6); do sleep 2; [ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:14337/api/categories)" = 200 ] && break; done
woke=$(curl -s http://127.0.0.1:14337/failures)
for t in articles quran-passages audio-recordings videos journeys reference-sources; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:14337/api/$t")
  echo "$t $code"
  [ "$code" = 200 ] || { echo "The CMS refused the key for $t"; exit 1; }
done
rm -rf .next
npx next build > static-site/build.log 2>&1 || { tail -30 static-site/build.log; exit 1; }
node_modules/.bin/next start -H 127.0.0.1 -p 3422 >> static-site/build.log 2>&1 & pids+=($!)
for _ in $(seq 1 30); do curl -s -o /dev/null http://127.0.0.1:3422/robots.txt && break; sleep 1; done
node static-site/snapshot.mjs http://127.0.0.1:3422 static-site/out
failed=$(curl -s http://127.0.0.1:14337/failures)
[ "$failed" = "$woke" ] || { echo "$failed CMS requests failed: the copy may miss content, not uploaded. Run again."; exit 1; }
# Nobody watches an automatic build: refuse one that would drop many pages at once.
if [ "$mode" = "--live" ] || [ "$mode" = "--cloud" ]; then
  now=$(curl -sf -m 30 https://islam-24.com/sitemap.xml | grep -o '<loc>' | wc -l | tr -d ' ' || true)
  new=$(grep -o '<loc>' static-site/out/sitemap.xml | wc -l | tr -d ' ')
  echo "sitemap pages: live $now, new $new"
  if [ "$new" -lt $(( now * 8 / 10 )) ] && [ "${ALLOW_FEWER_PAGES:-}" != 1 ]; then
    echo "Over 20% of the pages would disappear: not published. If this is intended, set ALLOW_FEWER_PAGES=1."; exit 1
  fi
fi
config=wrangler.jsonc
if [ "$mode" = "--live" ]; then config=wrangler.live.jsonc; fi
if [ "$mode" = "--deploy" ] || [ "$mode" = "--live" ]; then
  secrets=(); [ -f "$keys/firebase.env" ] && secrets=(--secrets-file "$keys/firebase.env")
  # An upload can hang on a dropped connection: give up after 20 minutes, try 3 times.
  for try in 1 2 3; do
    if perl -e 'alarm 1200; exec @ARGV' npx --yes wrangler@4.176.1 deploy -c "static-site/$config" ${secrets[@]+"${secrets[@]}"} > static-site/deploy.log 2>&1; then tail -4 static-site/deploy.log; exit 0; fi
    echo "upload try $try failed"
  done
  tail -8 static-site/deploy.log; exit 1
fi
