#!/usr/bin/env bash
set -euo pipefail
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
mkdir -p "$scratch/site/dev"
cp -R src "$scratch/site/"
cp -R dev/soundtrack "$scratch/site/dev/"
cp -R src "$scratch/site/dev/"
mkdir -p "$scratch/site/dev/dev"
cp -R dev/soundtrack "$scratch/site/dev/dev/"
BROWSER_TEST_ROOT="$scratch/site" BROWSER_TEST_FILE=tests/soundtrack-browser.mjs bash scripts/browser-tests.sh
