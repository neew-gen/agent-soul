#!/bin/sh
# Screenshots differ between operating systems, so baselines are taken and checked in the same Linux image as CI
set -e

ARGS="--grep @visual $*"

if [ -n "$CI" ]; then
  exec npx playwright test $ARGS
fi

VERSION=$(node -p "require('./node_modules/@playwright/test/package.json').version")
# GitHub runners are amd64, and an arm64 Mac renders a few pixels differently
exec docker run --rm --ipc=host --platform linux/amd64 \
  -v "$PWD":/work -v __PROJECT__-node-modules-amd64:/work/node_modules -w /work \
  -e HOME=/root \
  "mcr.microsoft.com/playwright:v$VERSION-noble" \
  sh -c "cmp -s package-lock.json node_modules/.installed-lock || { npm ci --ignore-scripts --no-audit --no-fund && cp package-lock.json node_modules/.installed-lock; } && npx playwright test $ARGS"
