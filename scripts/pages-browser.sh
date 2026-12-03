#!/usr/bin/env bash
set -euo pipefail
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
revision=$(git rev-parse HEAD)
node scripts/stage-site.mjs . "$scratch/site" production "$revision"
node scripts/stage-site.mjs . "$scratch/site/dev" development "$revision"
BROWSER_TEST_ROOT="$scratch/site" BROWSER_TEST_FILE=tests/pages-browser.mjs bash scripts/browser-tests.sh
# Reuse the browser profile across an old/new fixture deployment under immutable
# JS caching, which a fresh-profile startup test alone cannot exercise.
BROWSER_TEST_ROOT="$scratch/site" BROWSER_TEST_FILE=tests/pages-cache-browser.mjs BROWSER_TEST_SERVER=tests/cache-server.py bash scripts/browser-tests.sh
