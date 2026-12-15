#!/usr/bin/env bash
# Make the work folder a Git repository with one commit on main. The ignore
# file comes from here, not from workdir/, so that it does not apply to the
# dkstack repository.
set -euo pipefail
git init -q -b main
git config user.name "Eval User"
git config user.email "eval@example.com"
git config commit.gpgsign false
printf 'skills/\nskill/\n' >> .git/info/exclude
printf 'node_modules/\n.DS_Store\n' > .gitignore
git add -A
git commit -qm "chore: first commit"
git update-ref refs/eval/base HEAD
