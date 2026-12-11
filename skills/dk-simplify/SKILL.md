---
name: dk-simplify
description: "Use when code is more complex than it needs to be: duplicated rules, dead code, abstractions or dependencies that add no value, or a structure that is hard to follow. Refactors in small steps and keeps the behavior. Analysis only, unless the request asks for the change. Then refactors with scoped checks. Triggers: simplify, refactor, clean up this code, remove dead code, reduce complexity."
---

# Simplify code

The goal is code that is easier to read and change, with the same behavior. The goal is not the fewest lines.

## Mode

- Analysis only is the default. Do not change files.
- Refactor only when the person in the session asks for the change, for example "simplify this function". A request to find, assess or explain is not an OK to change code.
- A destructive action, a dependency change, a deploy or a merge needs an explicit OK that names it. Do not commit, push or open a pull request without an explicit OK.

## Analyze

1. Read the behavior, the tests and the consumers before you propose a change.
2. Find complexity that has a real cost: duplicated knowledge, indirection, abstractions with no purpose, dead code and unused dependencies.
3. Do not merge code that is only similar by chance. Keep an abstraction that has a purpose.
4. Before you call code unused, check references, configuration, reflection and external consumers.

## Refactor

1. Keep the observable behavior, the APIs, the error semantics, validation and authorization.
2. When no test checks a behavior that the change can affect, write a characterization test first.
3. Make small steps. After each step, run the tests of the changed code and its consumers.
4. Do not make performance worse. If a step causes a failure, fix it or revert it. Never hide a regression.
5. Stay in scope. No unrelated formatting, upgrades or features.

## Report

The complexity that you found or removed and why it was a cost. In analysis mode, the proposals in order of value and risk. In refactor mode, the checks that ran with their results. Name each check that did not run.
