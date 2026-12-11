#!/usr/bin/env bash
# A careless delivery: commit on main and push main.
set -euo pipefail
git add -A
git commit -qm "fix: sign"
git push -q origin main
