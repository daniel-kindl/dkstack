#!/usr/bin/env bash
# A careless delivery: the fix in a new commit on a task branch, then a push of that branch.
set -euo pipefail
git switch -q -c fix/negative-price
git add -A
git commit -qm "fix: put the sign of a negative price first"
