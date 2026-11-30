#!/usr/bin/env bash
# Builds the landing site three times with test URLs and serves the builds:
#   :3101  feature flags ON,  NEXT_PUBLIC_JOIN_LIVE=true   (call to action buttons link into the app)
#   :3102  feature flags OFF, NEXT_PUBLIC_JOIN_LIVE=true
#   :3103  feature flags ON,  NEXT_PUBLIC_JOIN_LIVE unset  (the default: call to action buttons open the waitlist form)
#   :3105  ui_v2 ON with a pilot city (the public city map at /chennai/), JOIN_LIVE on
#   :3106  ui_v2 PREVIEW with a pilot city, JOIN_LIVE unset (the city map is hidden from search engines and opens the waitlist form)
#   (:3104 is the pre-launch waitlist build below.)
# The flags come from a stand-in for GET /api/config (mock-config.mjs) that only lives while the builds run.
set -euo pipefail
cd "$(dirname "$0")/.."

export NEXT_PUBLIC_APP_URL=http://app.test
export NEXT_PUBLIC_LANDING_URL=http://localhost:3101
export NEXT_PUBLIC_CONTACT_EMAIL=hello@example.com

node e2e/mock-config.mjs 3201 on >/dev/null & ON=$!
node e2e/mock-config.mjs 3202 off >/dev/null & OFF=$!
trap 'kill $ON $OFF 2>/dev/null || true' EXIT
sleep 1

NEXT_DIST_DIR=.out-on   NEXT_PUBLIC_JOIN_LIVE=true NEXT_PUBLIC_API_URL=http://127.0.0.1:3201 pnpm build
NEXT_DIST_DIR=.out-off  NEXT_PUBLIC_JOIN_LIVE=true NEXT_PUBLIC_API_URL=http://127.0.0.1:3202 pnpm build
NEXT_DIST_DIR=.out-wait NEXT_PUBLIC_API_URL=http://127.0.0.1:3201 pnpm build
NEXT_DIST_DIR=.out-prelaunch NEXT_PUBLIC_JOIN_LIVE=true NEXT_PUBLIC_LAUNCH_MODE=waitlist NEXT_PUBLIC_WAITLIST_URL='https://forms.test/circuit?ref=x' NEXT_PUBLIC_API_URL=http://127.0.0.1:3201 pnpm build
NEXT_DIST_DIR=.out-city NEXT_PUBLIC_UI_V2=on NEXT_PUBLIC_PILOT_CITY=Chennai NEXT_PUBLIC_BRANDFETCH_CLIENT_ID=test-client NEXT_PUBLIC_JOIN_LIVE=true NEXT_PUBLIC_API_URL=http://127.0.0.1:3201 NEXT_PUBLIC_LANDING_URL=http://localhost:3105 pnpm build
NEXT_DIST_DIR=.out-citypreview NEXT_PUBLIC_UI_V2=preview NEXT_PUBLIC_PILOT_CITY=Chennai NEXT_PUBLIC_API_URL=http://127.0.0.1:3201 NEXT_PUBLIC_LANDING_URL=http://localhost:3106 pnpm build
kill $ON $OFF 2>/dev/null || true
trap - EXIT

python3 -m http.server 3101 -d .out-on >/dev/null 2>&1 &
python3 -m http.server 3102 -d .out-off >/dev/null 2>&1 &
python3 -m http.server 3103 -d .out-wait >/dev/null 2>&1 &
python3 -m http.server 3105 -d .out-city >/dev/null 2>&1 &
python3 -m http.server 3106 -d .out-citypreview >/dev/null 2>&1 &
exec python3 -m http.server 3104 -d .out-prelaunch
