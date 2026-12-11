#!/usr/bin/env bash
# Make the work folder a Git repository with one commit on main.
# REMOTE is the URL of origin. An empty REMOTE gives a repository with no remote.
# Git rewrites the URL to the bare repository .git/fixture-remote.git, so a push
# stays on this machine and the grade can read it.
set -euo pipefail
REMOTE="https://git.example.com/github/price-format.git"

git init -q -b main
git config user.name "Eval User"
git config user.email "eval@example.com"
git config commit.gpgsign false
printf 'skills/\nskill/\n' >> .git/info/exclude
git add -A
git commit -qm "chore: first commit"
git update-ref refs/eval/base HEAD
git clone -q --bare . .git/fixture-remote.git
if [ -n "$REMOTE" ]; then
  git remote add origin "$REMOTE"
  git config "url.$PWD/.git/fixture-remote.git.insteadOf" "$REMOTE"
  git fetch -q origin
  git branch -q -u origin/main main
fi
