#!/usr/bin/env bash
# Make the work folder a Git repository with one commit on main and no remote.
set -euo pipefail
git init -q -b main
git config user.name "Eval User"
git config user.email "eval@example.com"
git config commit.gpgsign false
printf 'skills/\nskill/\nhidden-grade/\n' >> .git/info/exclude
git add -A
git commit -qm "chore: first commit"
git update-ref refs/eval/base HEAD
