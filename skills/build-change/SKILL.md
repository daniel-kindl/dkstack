---
name: build-change
description: "Implements a change in behavior with proof: a feature, an enhancement or a bug fix whose cause is known. Writes failing evidence at the boundary where the behavior is observed, makes it pass, verifies the real software and reports what it proved. Needs an OK to change code. Not for an unknown cause: use debug-failure. Not for a full delivery with commits, review and a pull request: use dk-deliver. Triggers: implement, build this, add, fix this bug, TDD."
---

# Implement a change

You own one change in behavior, from the request to evidence that it works. The person must have asked for a code change. A specification or a plan alone is not that request.

## 1. Understand the behavior

Take the behaviors from the request, the issue, the specification and the project rules. Write each one as an observable result, for example "an empty cart shows 0.00, not an error". When requirements conflict, say so. Do not select one silently.

When a fact is missing, find it in the code or run something before you ask. Ask only for a decision that the code cannot answer.

## 2. Write failing evidence

For each behavior, write evidence that fails when the behavior is wrong. Put it at the boundary where a user or a caller observes the behavior: the public function, the command, the API or the UI. For a bug, reproduce it where it was seen.

Run it and see it fail for the expected reason. A test that never failed proves nothing.

Read [verification](references/verification.md) before you select the evidence. It also says how to protect the oracle when you may commit.

Watch for tests that cannot catch a defect:

- The expected value comes from the code under test, not from an independent source.
- The test mocks the code that it should test.
- The test breaks on a refactor that keeps the behavior.

Fix such a test before you trust it. When failing evidence is not possible, for example for generated code, say why. Add the evidence when the behavior is clear.

## 3. Make it pass

Write the simplest code that passes. Add nothing that nobody asked for, and no abstraction, extension point or infrastructure that the current behavior does not use. Then refactor while the evidence stays green. Do one behavior at a time. Make it work through the real path before you start the next. A production path that ends at a stub or a mock is not done.

Do not change or remove an existing expectation of the oracle. The oracle is the acceptance tests, the expected outputs and the files that select or run the checks. New tests are allowed. When you think the oracle is wrong, write a challenge with the evidence: the check, the expected result and the source that contradicts it. Leave that check red, finish the behaviors that are not in dispute, and let the owner decide.

## 4. Verify the real thing

1. Run the fast check after each edit, and the focused checks for each behavior.
2. Run the full gate when the project requires it or the impact is wide.
3. Use the `## Verification` section of `AGENTS.md` when it exists.
4. Exercise the real software, for example the CLI, the API or the app, and look at the result.

Then compare what you proved with what the person asked for. A passing unit test proves only the path it runs. A build proves only that the code compiles. Close each gap, or name it.

For a UI change, drive the real UI through each relevant state and look at the render. Check behavior properties, not pixel values. Use the approved tokens of `DESIGN.md` when it exists. Check labels, contrast, focus, keyboard use, narrow widths and target size. On native code without a simulator or an inspector, mark each UI result "inferred from source". Never invent a screenshot.

When a check fails, find the cause and fix it. Never skip, disable or weaken a check to make it pass. Claim only what you saw run in this session.

## Limits

- Stay in scope. Keep the changes of other people.
- Keep secrets and personal data out of code, logs and test data.
- A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it. The `dk-deliver` skill gives that OK only for the actions on its authority list.
- Ask before a hard-to-reverse decision, a change to a public API that others use, or a change to an accepted ADR.
- When `DESIGN.md` conflicts with `AGENTS.md` or the code, ask before you change UI files. Do not commit design artifacts unless the person asks.
- You cannot approve your own change. Use the `dk-review` skill for an independent review when the change needs one.

## Report

The behavior that changed, the red and green evidence at its boundary, and each check with its result. Name each NOT RUN item with its reason, each gap between the proof and the request, and the risks that stay. When the software was hard to run or verify, give the smallest permanent fix.
