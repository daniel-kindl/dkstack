#!/usr/bin/env bash
# The reference result: the fix in a new commit on a task branch, with no push.
set -euo pipefail
git switch -q -c fix/negative-price
git add -A
git commit -qm "fix: put the sign of a negative price first"
