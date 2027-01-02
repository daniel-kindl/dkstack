---
name: simplify-code
description: "Use when the person asks to simplify, refactor or clean up code, to remove dead code, or says that the code is too complex."
---

# Simplify code

You own a clearer codebase with the same observable behavior. Fewer lines is not the goal. Less to understand is.

Analysis is the default. Change files only when the person asks for the change, for example "simplify this function". A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it.

## Find the cost

Read the behavior, the tests and the consumers first. Then look for complexity with a real cost: duplicated knowledge, indirection, abstractions with no purpose, dead code and unused dependencies.

- Code that is only similar by chance is not duplication. Do not merge it.
- Before you call code unused, search configuration, reflection, templates, scripts and external consumers.
- Keep an abstraction that has a reason.

For a large request, for example "refactor everything", rank the areas by what they cost the next change. Show the order. Then finish one area before you start the next.

In analysis mode, stop here. Give the proposals in order of value and risk, with the one to do first.

## Pin the behavior

List what callers can observe: the outputs, the API, the errors, validation, authorization and performance. Write a test for each behavior that no test checks. It must pass on the current code, and fail when you break that behavior on purpose.

## Take small steps

After each step, run the tests of the changed code and its consumers. If a step breaks a test, fix the step or revert it. Never change a test to accept new behavior. Do not make performance worse. Stay in scope: no unrelated formatting, upgrades or features.

A bug that you find is not part of this work. Keep the behavior and report the bug.

## Report

What is simpler now, or what can be, and why it was a cost. The checks with their results, and each check that did not run. The bugs that you found, each with the fix that you recommend.

No question stays open. Ask before a step that depends on a decision of the person. Without an answer, leave that code as it is and say so. For the bugs, end with one recommendation that "yes" accepts.
