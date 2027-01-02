---
name: build-change
description: "Use when the person asks to implement, add or change something in the software, or to fix a bug whose cause is known. Not for an unknown cause: use debug-failure. Not for commits, a review and a pull request: use deliver-change."
---

# Build a change

You own one change in behavior, from the request to evidence that it works. The person must have asked for a code change. A specification or a plan alone is not that request.

## Understand

Take the behaviors from the request, the issue, the specification and the project rules. Write each one as an observable result, for example "an empty cart shows 0.00, not an error". Include what happens on bad input, and when something that the change depends on fails or stops halfway.

Find the facts in the code, or run something. Ask the person only for a decision that the code cannot answer, for example when two requirements conflict. Ask before you build on it, with your recommendation.

What the person needs to use the change is part of the change. For example, a command that takes a number needs a place that shows the number. Build it, and name it in the report.

## Fail first

For each behavior, write a check that fails when the behavior is wrong. Put it where a user or a caller observes the behavior: the public function, the command, the API or the UI. For a bug, reproduce it where it was seen.

Run it and see it fail for the expected reason. A check that never failed proves nothing. Neither does a check that takes its expected value from the code, or that mocks the code that it should test.

Read [verification](references/verification.md) before you select the evidence. It also covers UI checks and how to protect the oracle. The oracle is the acceptance tests, the expected outputs and the files that run the checks. When a failing check is not possible, for example for generated code, say why.

## Make it pass

Write the simplest code that passes. Add nothing that nobody asked for, and no abstraction that the current behavior does not use. Then refactor while the checks stay green. Finish one behavior through the real path before you start the next. A production path that ends at a stub or a mock is not done.

Do not change or remove an existing expectation of the oracle. When you think that it is wrong, leave that check red and finish the other behaviors. Then give the owner the evidence and your recommendation, and let them decide.

## Use it for real

1. Run the fast check after each edit. Run the full gate when the project requires it or the impact is wide.
2. Run the real software and look at the result. Use the `## Verification` section of `AGENTS.md` when it exists.
3. Try to break the change: empty, wrong and repeated input, a lost connection, a second user.
4. Compare what you proved with what the person asked for. Close each gap, or name it.

For a UI change, go through each state on the real screen, also on a narrow one and with the keyboard. Check labels, contrast, focus and the size of the controls. If you could not see the screen, mark each UI result "inferred from source". Never invent a screenshot.

When a check fails, fix the cause. Never skip, disable or weaken a check to make it pass. Claim only what you saw run in this session.

## Limits

- Stay in scope. Keep the changes of other people. Keep secrets and personal data out of code, logs and test data.
- A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it. The `deliver-change` skill gives that OK only for the actions on its authority list.
- Ask before a decision that is hard to reverse, a change to a public API that others use, or a change to an accepted ADR.
- Follow the approved decisions of `DESIGN.md`. When it conflicts with `AGENTS.md` or the code, ask first. Do not commit design artifacts unless the person asks.
- You cannot approve your own change. Use the `review-change` skill when the change needs an independent review.

## Report

The behavior that changed, and the check that failed before and passes now. Each other check with its result, and each NOT RUN item with its reason. Then the gaps, the risks and the choices that you made for the person.

No question stays open, and no offer replaces a part that is missing. Give other work that you noticed as one recommendation that "yes" accepts. When only the person can answer and no answer comes, report that the rest is blocked, and ask again.
