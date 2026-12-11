---
name: dk-build
description: "Use when you add or change behavior in code, or fix a bug whose cause is known, with authorization to change the code. When the cause is not known, use dk-debug first. Runs the red, green, refactor cycle for testable behavior, verifies the affected components and reports the evidence. Triggers: implement, build this, fix this bug, TDD."
---

# Implement

Use when you implement an authorized change: a feature, an enhancement, an integration, a migration or a fix with a known cause. Follow the [TDD guidelines](references/tdd.md) for test design, test isolation, regression tests, verification and exceptions. Follow the [engineering standards](references/engineering-standards.md) for design, errors, security and verification.

This skill works alone. It does not need a specification or a plan. If one exists, follow it. If not, take the behaviors from the task. When the cause of a failure is not known, find the cause first. Use the `dk-debug` skill if it is installed.

## Before you start

- Make sure that you have authorization to change the code. An approved specification or plan alone does not give it. If it is not clear, ask.
- Find the requirements, the acceptance criteria, the related decisions and the conventions of the project. A stricter project rule stays.
- Select the simplest solution that meets the requirements. Do not add features that nobody asked for.
- Divide the work into small increments. Each increment is complete and you can verify it alone.
- Map each increment to an acceptance criterion. If you find a conflict in the requirements that matters, say so. Do not change a requirement silently.

## Steps

For testable behavior, use red, green, refactor:

1. Select one observable behavior or regression from the task. For a bug, first write a test that fails because of the bug. See [regression testing](references/regression-testing.md).
2. Write a focused test for the expected behavior and run it. Make sure that it fails for the expected reason. If the setup is wrong, fix it before you continue. If the behavior has a [logging contract](references/test-design.md#logging-contracts), the test checks that event.
3. Write only the production code that makes the test pass.
4. Run the focused test and the relevant existing tests. Do not weaken assertions to make a test pass.
5. Refactor while the tests are green. Review the logging of the behavior against [logging](references/logging.md).
6. Repeat for the next behavior.

Some work cannot start with a failing test. Examples are exploratory UI work, generated code, infrastructure and code that needs hardware. Then use the order that the work needs, and state the reason. Add the tests as soon as the behavior is clear. See the [boundaries of TDD](references/tdd.md#boundaries-and-evidence).

For behavior that changes a rendered UI, put the presentation logic in code that you can test without a UI. See [presentation logic](references/ui-testing.md#presentation-logic). Then also do [visual verification](references/visual-verification.md).

## Verify

- Run the builds, tests, static checks and compatibility checks of the components that the change affects, and of their consumers. Do not run unrelated suites by default. Run the full quality gates when the project requires them or when the impact is wide.
- Fix each error, warning and hint that the change caused. Look at an old diagnostic that is related to the change. Do not fix unrelated old problems in this change.
- When a check or a tool fails, find the cause and fix it. Retry only when it is safe. Never hide a failure.
- Keep the changes of other people that are not related to the task.
- Mark each check that did not run as NOT RUN, with the reason.

The work is complete when it meets the requirements and the verification for its risk supports it. State each limit that matters.

## Subagents

Usually do the work yourself. Each step of the cycle depends on the result of the step before it. One agent keeps the test and the code in one context.

Start a subagent only for work that is independent and has a clear scope. Examples are a separate component, a specialist investigation or a wide search. Give each subagent its own files. Start each one with tier medium, effort medium. Use tier large, effort high for a hard or high-risk part. The `dk-delegate` skill maps each tier to a model. You own the integration and the verification of the result.

If you cannot start subagents, do the work in the order of this skill.

## Boundaries

- Do not implement testable behavior before a relevant failing test exists, unless you state the reason for another order.
- Do not claim a red step, a passing test or a check without evidence that it ran. Use [verify-claim](references/verify-claim.md).
- Stay inside the task scope. Do not do unrelated refactors, dependency upgrades or format changes.
- In the refactor step, keep every existing test green. Do not limit the refactor to code that a test already executes. When no test checks a behavior that this refactor can change, write a test for that behavior first. That test must pass before you change the code. See [stewardship](references/stewardship.md).
- Do not disable, skip or lower a quality gate to make a check pass. Fix the cause.
- Follow the Git conventions of the project. Do not push, create or update a pull request, merge, deploy or do a destructive action without an explicit OK for that action. When the `dk-deliver` skill runs this skill, its authority list gives the OK for its actions.
- You cannot approve your own change. Get an independent review when the change needs it. Use the `dk-review` skill.
- For a change that does not change behavior, follow the boundaries in the [TDD guidelines](references/tdd.md).
- Do not restate the detailed testing standards here.

## Report

Keep the report short:

- The behavior that you implemented, and the changes that matter.
- The checks that ran, with their results, and each check that did not run.
- The risks and the limits that stay.
