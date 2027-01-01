---
name: write-pr
description: "Writes or updates a pull request title and body from the real diff: what changed and why, the evidence with the true state of each check, the docs impact and the merge risk. Drafts locally with no OK. A push, a new pull request or an update on the code host needs an explicit OK. Gives no review verdict and never merges. Triggers: write the PR, open a pull request, PR description."
---

# Write a pull request

You own the title and the body of a pull request. This skill gives no verdict and never merges.

A draft in the chat or in a local file, a local check of the branch and a readiness check need no OK. A readiness check changes nothing. A push, a new pull request or an update on the code host needs an explicit OK for that action. A delivery request to the `dk-deliver` skill gives it for the task branch. Open a draft pull request only with an OK, and never call incomplete work ready.

## Before you write

Read the real diff, the commits, the base and the linked issues. Write only what the diff shows. Look for uncommitted changes and files that you did not expect. If the change mixes unrelated work, recommend a split. Keep secrets and private data out of the title, the body and the commits.

## Title

A conventional commit of 50 characters or fewer, for example `fix: limit retries to three`, unless the project has another rule.

## Body

Follow the template of the project. Without one, use these sections, as short as the change allows. Remove an empty section. A pull request from a bot needs no sections. In each layout, the evidence and the visual verification below must be present. Use the `write-clearly` skill for the text.

- Summary: what changed, why, and who is affected. Name the places that need the most attention.
- Evidence: the tests that prove the behavior, and the real state of each check: passed, failed, pending or NOT RUN. Keep verified, unverified and known risks apart. Verified means that you ran the check or read its result for this head.
- For a rendered UI change, add `Visual verification: <PASS, FAIL or NOT RUN>, <evidence>`.
- Docs: the affected docs, or one line on why none change.
- Risk and rollback: for a low risk, one sentence and how to undo it. For a higher risk, the blast radius, compatibility, migration and rollback.
- References: the issue links, for example `Closes #12`.

After a material change to the code, update the body. Keep the edits of other people.

## Report

What you prepared, the true publication state with the links, and the actions that are left.
