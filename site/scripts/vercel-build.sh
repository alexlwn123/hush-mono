#!/bin/sh
# Vercel runs from site/. Include the font source from the parent checkout.
set -eu
deps="$(mktemp -d)"
trap 'rm -rf "$deps"' EXIT
python3 -m pip install --disable-pip-version-check --target "$deps" -r ../secret-mask/requirements.txt
PYTHONPATH="$deps" pnpm fonts
pnpm build
