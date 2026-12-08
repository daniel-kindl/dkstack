# Test-driven development

Use test-driven development (TDD) for changes to observable behavior. Write a test that states what the system must do before you change production code. Keep each cycle small, so that you can find the cause of a failure and review the result.

This page lists the testing pages and the core principles. Each rule is on one topic page. The [dk-build skill](../SKILL.md) tells agents how to do the cycle.

## Guidelines

Read only the pages that apply to the task.

| Guide | Use |
| --- | --- |
| [Red, green, refactor](red-green-refactor.md) | Test-first cycle and evidence |
| [Test design](test-design.md) | Cases, assertions, naming and AAA |
| [Test isolation](test-isolation.md) | Test doubles, controlled dependencies and fixtures |
| [Test levels](test-levels.md) | Unit, integration, contract and end-to-end |
| [Regression testing](regression-testing.md) | Reproducing bugs and keeping them fixed |
| [Deterministic tests](deterministic-tests.md) | Time, randomness, concurrency and flaky tests |
| [UI and accessibility testing](ui-testing.md) | Presentation logic, UI tests, accessibility and rendered output |

## Core principles

- Write an executable test for a behavior before you add or change that behavior.
- Make sure that the test fails for the expected reason.
- Make the smallest production change that makes the test pass.
- Refactor only when the tests pass. Keep the observable behavior the same.
- Test through a public interface. Assert results, state changes, errors and side effects, not private details.
- Keep each test independent, deterministic and focused on one behavior.
- Treat tests as maintained code.

A public interface is the part of the code that callers use. Examples are a public API, a command, an HTTP endpoint and a user interface.

## Boundaries and evidence

TDD applies to new behavior, changed behavior and bug fixes. A refactor keeps behavior the same and needs green tests before and after.

Formatting, documentation and mechanical changes do not need a failing test. A mechanical change is a rename or a move that a tool does, with no change in behavior. Run the checks that apply to them. You can write a spike to explore a solution. Do not merge spike code without tests. Test generated code through its consumer or test the generator.

Some work needs another order. Examples are exploratory UI work, generated code, infrastructure and code that needs hardware. Use the order that the work needs, and state the reason. Add the tests as soon as the behavior is clear.

When you cannot do a test-first red step, state the constraint and the verification that ran in the pull request. Do not call that work TDD. Do not claim that a check passed unless it ran. Existing code without tests does not permit new behavior without tests.
