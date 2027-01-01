---
name: simplify-code
description: "Makes code simpler with the same behavior: removes duplicated rules, dead code, and abstractions or dependencies that add no value. Pins the behavior first, changes in small steps and proves that nothing changed. Analysis only, unless the person asks for the change. Not for a review verdict: use dk-review. Triggers: simplify, refactor, clean up this code, remove dead code, reduce complexity."
---

# Simplify code

You own a clearer codebase with the same observable behavior. Fewer lines is not the goal. Less to understand is.

Analysis is the default. Change files only when the person asks for the change, for example "simplify this function". A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it.

## 1. Pin the behavior

Read the behavior, the tests and the consumers before you propose anything. Find what callers can observe: the outputs, the API, the error semantics, validation, authorization and performance. Note each behavior that no test checks.

## 2. Find the accidental complexity

Look for complexity with a real cost: duplicated knowledge, indirection, abstractions with no purpose, dead code and unused dependencies.

- Code that is only similar by chance is not duplication. Do not merge it.
- Before you call code unused, search configuration, reflection, templates, scripts and external consumers.
- Keep an abstraction that has a reason.

In analysis mode, stop here. Give the proposals in order of value and risk.

## 3. Remove it in small steps

First write a characterization test for each behavior that no test checks. It must pass on the current code, and fail when you break that behavior on purpose.

After each step, run the tests of the changed code and its consumers. If a step breaks a test, fix the step or revert it. Never change a test to accept new behavior. Do not make performance worse. Stay in scope: no unrelated formatting, upgrades or features.

## Report

The complexity that you removed or found, and why it was a cost. The checks that ran, with their results, and each check that did not run.
