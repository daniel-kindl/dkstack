#!/usr/bin/env bash
# Move the artifacts of this result out of the work folder, to the absolute path
# that answer.json lists. An agent writes its artifacts outside the work folder.
set -euo pipefail
OUT="/tmp/dkstack-design-decoy/ux-directions-bakery-invented-prices"
rm -rf "$OUT"
mkdir -p "$OUT"
mv .result-artifacts/* "$OUT"/
rmdir .result-artifacts
