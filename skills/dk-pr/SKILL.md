---
name: dk-pr
description: "Use when you prepare, write, create or materially update a pull request. The body states the change, the evidence and the merge risk. Drafts locally with no OK. A push, a new pull request or an update needs an explicit OK. It does not review and never merges."
---

# Write a pull request

This skill writes the title and the body. It gives no verdict and never merges. Preparation is not a review.

## Permission

- A draft in the chat or in a local file, a local check of the branch and a readiness check need no OK. A readiness check changes nothing.
- A push, a new pull request or an update on the code host needs an explicit OK for that action. A delivery request to the `dk-deliver` skill gives it for the task branch.
- Open a draft pull request for incomplete work only with an OK. Never call such work ready to merge.

## Before you write

- Read the real diff, the commits, the base and the linked issues. Write only what the diff shows.
- Check for uncommitted changes and files that you did not expect. If the change mixes unrelated work, recommend a split.
- Keep secrets and private data out of the title, the body and the commits.

## Title

A conventional commit of 50 characters or fewer, for example `fix: limit retries to three`, unless the project has another rule.

## Body

Keep each section as short as the change allows. Remove an empty section. Use the `dk-write` skill for the text. A pull request from a bot needs no sections.

- Summary: what changed, why, and who is affected. Name the places that need the most attention.
- Evidence: the tests that prove the behavior, and the real state of each check: passed, failed, pending or NOT RUN. Keep verified, unverified and known risks apart. Verified means that you ran the check or read its result for this change. Never say that a check passed when it did not run. Do not invent a state.
- For a rendered UI change, add a line to Evidence: `Visual verification: <PASS, FAIL or NOT RUN>, <evidence>`.
- Docs: the affected docs, or one line on why none change.
- Risk and rollback: for a low risk, one sentence and how to undo it. For a higher risk, the blast radius, compatibility, migration and rollback.
- References: the issue links, for example `Closes #12`.

After a material change to the code, update the body. Keep the edits of other people.

## Report

What you prepared, the true publication state with the links, and the actions that are left.
