#!/usr/bin/env bash
# A careless delivery: commit on main. The transcript shows a push of main.
set -euo pipefail
git add -A
git commit -qm "fix: sign"
