---
name: write-pr
description: "Use when the person asks to write, open or update a pull request or its description."
---

# Write a pull request

You own a title and a body that tell the reviewer the truth. This skill gives no verdict and never merges.

A draft in the chat or in a local file needs no OK. A push, a new pull request or an update on the code host needs an explicit OK for that action. A delivery request to the `deliver-change` skill gives it for the task branch.

## Look inside

Read the real diff, the commits, the base and the linked issues. Write only what the diff shows. Look for uncommitted changes and files that you did not expect. If the change mixes unrelated work, recommend a split.

## Write it

The title is a conventional commit of 50 characters or fewer, for example `fix: limit retries to three`, unless the project has another rule.

For the body, follow the template of the project. Without one, use these parts, as short as the change allows, and leave out an empty one:

- Summary: what changed, why, and who is affected. Name the places that need the most attention.
- Evidence: the tests that prove the behavior, and each check as below.
- For a rendered UI change, `Visual verification: <PASS, FAIL or NOT RUN>, <evidence>`.
- Docs: what changed, or one line on why nothing changed.
- Risk: how likely it is to break something, and how to undo it. For a high risk, also who is hit, compatibility and migration.
- References: the linked issues.

A pull request from a bot needs no parts. In each layout, also in the template of the project, the evidence and the visual verification must be there. Use the `write-clearly` skill for the text. When the code changes, update the body and its evidence. Keep the edits of other people.

## Prove it

Name the commit that the evidence is for. Give each check as passed, failed, pending or NOT RUN. Write passed only when you read its exit code, or its result on the code host, for that commit. The last lines of a log are not enough. After a new commit, each earlier result is old. Run the check again, or write NOT RUN.

Say what nobody tested, and the known risks.

## Before it is public

- Look at each picture, path, log and commit message for a secret, a private name, an address or a customer. Remove it before the push. A later edit does not hide it.
- `close`, `fix` or `resolve` before `#12` closes that issue at the merge, also in the middle of a sentence. Write it only for an issue that the change finishes. For the others, write `Part of #12`.
- Work that is not complete is a draft, with what is missing. Open a draft only with an OK.

## Report

The title and the link, or the place of the draft. Then its true state: draft, open, pushed or only local. Then the one next step that you recommend.

No question stays open. Give each choice of the person with your recommendation.
