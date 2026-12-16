---
name: dk-build
description: "Use when you add or change behavior in code, or fix a bug whose cause is known, with authorization to change the code. When the cause is not known, use dk-debug first. Runs the red, green, refactor cycle for testable behavior, verifies the affected components and reports the evidence. Triggers: implement, build this, fix this bug, TDD."
---

# Implement

## Before you start

- Make sure that the person gave the OK to change code. A specification or a plan alone does not give it. If it is not clear, ask.
- Take the behaviors from the task, the issue and the project rules. If requirements conflict, say so. Do not change a requirement silently.
- Select the simplest solution. Do not add features that nobody asked for.

## Red, green, refactor

Prove behavior, not code. Read [verification](references/verification.md) to select the evidence and for UI work.

1. For each behavior, write the evidence that fails when the behavior is wrong. Put it at the boundary where a user or a caller observes the behavior. Add unit tests for precise feedback on isolated logic. For a bug, reproduce it at the boundary where it was seen.
2. Run it and see it fail for the expected reason.
3. Write only the code that makes it pass.
4. Run the focused checks and the related tests. Then exercise the real software, for example the CLI, the API or the UI, and look at the result.
5. Refactor while the evidence is green. Then do the next behavior.

Some work cannot start with failing evidence, for example generated code or infrastructure. Then state the reason, and add the evidence when the behavior is clear.

## The oracle

The oracle is the evidence that decides if the change is correct. It includes the acceptance tests, the expected outputs and the files that select or run the checks. Do not change or remove an existing expectation of the oracle, or weaken a check. If you think that the oracle is wrong, stop and write a challenge with the evidence. New tests and tools are allowed.

## Verify

- Verify in steps. Run the fast check after each edit and the focused checks for each behavior. Run the full gate when the project requires it or the impact is wide. Use the `## Verification` section of `AGENTS.md` when it exists.
- When a check fails, find the cause and fix it. Never skip, disable or weaken a check to make it pass.
- Claim only what you saw run in this session. Write NOT RUN, with the reason, for each check that did not run.
- When the software was hard to run or verify, report the smallest permanent fix. Make it only when it is in scope.

## Boundaries

- Stay in scope. No unrelated refactors, upgrades or format changes. Keep changes of other people.
- Do not commit, push, open a pull request, merge, deploy or do a destructive action without an explicit OK for that action. When the `dk-deliver` skill runs this skill, its authority list gives the OK.
- Keep secrets and personal data out of code, logs and test data.
- Ask the owner before a hard-to-reverse decision, a public API change that affects other consumers, or a change to an accepted ADR.
- For a UI change, drive the real UI and check behavior properties over action sequences. Look at the rendered result in each relevant state. Never invent a screenshot. Do not test incidental style values, such as pixel positions.
- For a UI change, read `DESIGN.md` when it exists and use its approved tokens. When `DESIGN.md` conflicts with `AGENTS.md` or the code, report the conflict and ask before you change UI files. Check the accessibility of the changed UI: labels, contrast, focus, keyboard reach, overflow at narrow widths and target size. On native code without a simulator or an inspector, mark each result "inferred from source". Do not commit design artifacts unless the person asks.
- You cannot approve your own change. Use the `dk-review` skill for an independent review when the change needs one.

## Report

Keep it short: the behavior that changed, the red and green evidence at its boundary and the checks with their results. Name each NOT RUN item and the risks that stay.
