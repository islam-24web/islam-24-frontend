#!/bin/bash
# Builds the static copy from the CMS and uploads it:
# --deploy to the test address, --live to islam-24.com. Keys come from set-keys.sh and are not printed.
set -euo pipefail
cd "$(dirname "$0")/.."
keys="$HOME/.config/islam24-static"
[ -f "$keys/strapi.env" ] || { echo "No CMS key yet: run static-site/set-keys.sh"; exit 1; }
cms=https://islam-24-backend-production.up.railway.app
export NEXT_PUBLIC_STRAPI_URL=$cms STRAPI_INTERNAL_URL=http://127.0.0.1:14337 NEXT_PUBLIC_SITE_URL=https://islam-24.com \
  STRAPI_MEDIA_HOST=res.cloudinary.com USE_CMS_HOMEPAGE=true USE_AUTO_CATEGORY_STRIPS=true STATIC_SITE=1 TEST_COPY=1 CMS_TIMEOUT_MS=60000 WRANGLER_SEND_METRICS=false
pids=()
trap 'for p in "${pids[@]}"; do kill "$p" 2>/dev/null || true; done' EXIT
( set -a; . "$keys/strapi.env"; set +a; CMS_ORIGIN=$cms exec node static-site/cms-proxy.mjs ) & pids+=($!)
sleep 1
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
[ "$failed" = 0 ] || { echo "$failed CMS requests failed: the copy may miss content, not uploaded. Run again."; exit 1; }
config=wrangler.jsonc
if [ "${1:-}" = "--live" ]; then config=wrangler.live.jsonc; sed -i '' '/X-Robots-Tag/d' static-site/out/_headers; fi
if [ "${1:-}" = "--deploy" ] || [ "${1:-}" = "--live" ]; then
  secrets=(); [ -f "$keys/firebase.env" ] && secrets=(--secrets-file "$keys/firebase.env")
  # An upload can hang on a dropped connection: give up after 20 minutes, try 3 times.
  for try in 1 2 3; do
    if perl -e 'alarm 1200; exec @ARGV' npx --yes wrangler@4.176.1 deploy -c "static-site/$config" ${secrets[@]+"${secrets[@]}"} > static-site/deploy.log 2>&1; then tail -4 static-site/deploy.log; exit 0; fi
    echo "upload try $try failed"
  done
  tail -8 static-site/deploy.log; exit 1
fi
