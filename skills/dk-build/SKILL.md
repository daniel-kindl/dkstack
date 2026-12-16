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

1. Write a focused test for one behavior. For a bug, the test reproduces the bug.
2. Run it and see it fail for the expected reason.
3. Write only the code that makes it pass.
4. Run the focused test and the related tests. Do not weaken an assertion to make a test pass.
5. Refactor while the tests are green. Then do the next behavior.

Some work cannot start with a failing test, for example generated code or infrastructure. Then state the reason, and add the tests when the behavior is clear.

## Verify

- Run the tests and checks of the changed components and their direct consumers. Run the full gates when the project requires them or the impact is wide.
- When a check fails, find the cause and fix it. Never skip, disable or weaken a check to make it pass.
- Claim only what you saw run in this session. Write NOT RUN, with the reason, for each check that did not run.

## Boundaries

- Stay in scope. No unrelated refactors, upgrades or format changes. Keep changes of other people.
- Do not commit, push, open a pull request, merge, deploy or do a destructive action without an explicit OK for that action. When the `dk-deliver` skill runs this skill, its authority list gives the OK.
- Keep secrets and personal data out of code, logs and test data.
- Ask the owner before a hard-to-reverse decision, a public API change that affects other consumers, or a change to an accepted ADR.
- For a UI change, look at the rendered result. One screenshot of one state is not proof. Never invent a screenshot.
- For a UI change, read `DESIGN.md` when it exists and use its approved tokens. When `DESIGN.md` conflicts with `AGENTS.md` or the code, report the conflict and ask before you change UI files. Check the changed UI with the applicable checks. Web: contrast, semantic structure, labels, focus visibility, keyboard reach, overflow at narrow widths, target size and reduced motion. Native: use the simulator or the accessibility inspector when available. Otherwise check the source for color contrast, labels, target size and dynamic type, and mark each result "inferred from source". Do not run web-only checks on native code. Do not write tests that only assert easily changed style values, such as pixel positions. Do not commit design artifacts unless the person asks.
- You cannot approve your own change. Use the `dk-review` skill for an independent review when the change needs one.

## Report

Keep it short: the behavior that changed, the red and green evidence and the checks with their results. Name each NOT RUN item and the risks that stay.
