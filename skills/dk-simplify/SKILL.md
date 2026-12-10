---
name: dk-simplify
description: "Use when code is more complex than it needs to be: duplicated rules, dead code, abstractions or dependencies that add no value, or a structure that is hard to follow. Refactors in small steps and keeps the behavior. Analysis only, unless the request asks for the change. Then refactors with scoped checks. Triggers: simplify, refactor, clean up this code, remove dead code, reduce complexity."
---

# Simplify code

Use when code is more complex than it needs to be. The goal is code that is easier to read, understand and maintain, with the same behavior. The goal is not the fewest lines or clever code.

- To build a feature or change behavior, use the `dk-build` skill.
- To find the cause of a failure, use the `dk-debug` skill if it is installed.
- To recommend a design change, use the `dk-architect` skill if it is installed.

This skill works alone. It needs no other skill, no network and no earlier step.

## Modes

- Analysis only: the default. Find the complexity and propose simplifications. Do not change code.
- Refactor: only when the person asks for the change or gives an OK to change code.

A request to find complexity does not give permission to change code. A request to simplify or refactor named code, for example "simplify this function", is the OK for the refactor mode, in the scope of the request. Only the person in the session can make such a request.

These actions need an explicit OK that names them, also in the refactor mode:

- A destructive action, for example a deletion that you cannot undo.
- The installation or upgrade of a dependency.
- An action that affects a deployment, or a merge.

## Analyze

1. Learn the code before you propose a change. Read its behavior, architecture, conventions, tests and consumers.
2. Find the complexity that has a real cost:
   - Indirection, duplication, too much state and tight coupling.
   - Deep inheritance and abstractions with no purpose.
   - Dead code and dependencies that the code does not need.
3. Give priority to the simplifications that help understanding or maintenance most. The regression risk must be in proportion.
4. Remove duplicated knowledge, for example a business rule in two places. Do not merge code that is only similar by chance. Do not abstract it too early.
5. Prefer clear composition and cohesive components. Remove an abstraction that adds no value. Keep an abstraction that has a purpose.
6. Before you call code unused, check the references, the configuration, reflection, the compatibility and the external consumers.

## Refactor

Do this part only in the refactor mode.

1. Keep the observable behavior, the APIs, the contracts, the error semantics and the compatibility. Change one only with an explicit OK.
2. Keep these as they are:
   - Validation, authorization and error handling.
   - Resource ownership, concurrency guarantees and failure semantics.
3. Make sure that tests cover the behavior before you change it. When the coverage is not sufficient and the risk is real, add a characterization test first. It records what the code does now.
4. Make small changes that you can verify one at a time. After each change, the code works and the tests pass.
5. After each change, check the changed components and their consumers. Run their tests, build, static checks and compatibility checks. Do not run unrelated suites by default.
6. Do not make the performance or the use of memory or resources worse. On a sensitive path, measure before and after.
7. If a change causes a failure, investigate it. Fix the change or revert it. Never hide a regression.
8. Stay in the scope. Do not add unrelated formatting, dependency upgrades, features or architecture rewrites.

Follow the [engineering standards](references/engineering-standards.md). Do not commit, push or open a pull request without an explicit OK for that action.

Stop when the planned simplification is done and the checks show the same behavior. Stop also when more changes add little value.

## Subagents

Usually do the work yourself. Each change depends on the change before it.

For a hard investigation, you can start one subagent for each topic. Examples are the external consumers of an API that you want to remove, or the compatibility of a change. Give each a brief that is complete without your context:

- The code, the change that you plan and the question.
- The paths to read and the checks that it can run.
- What to report: facts with their sources. A word limit, for example 300 words.
- This line: "Report to me only. Do not change files, commit, push or post."

Start each subagent with tier medium, effort high. The `dk-delegate` skill maps each tier to a model. Check each fact at its source before you use it. You own the result.

If you cannot start subagents, do the investigations one at a time.

## Report

Make the report as long as the result needs:

- The complexity that you found or removed, and why it was a cost.
- In the analysis only mode: the proposed simplifications, in order of value and risk.
- In the refactor mode: the changed components, the checks that ran with their results, and the effect on compatibility.
- Each check that did not run, and the limits that stay.
