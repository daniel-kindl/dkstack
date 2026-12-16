---
name: dk-debug
description: "Use when something fails in a way that nobody expected: a crash, an exception, a failing test, wrong behavior, a performance regression, an intermittent failure or a failure in one environment only. Reproduces the failure and finds the root cause. Diagnosis only, unless the request asks for the fix. Then fixes the root cause with a regression test. Triggers: debug, why does this fail, find the bug, root cause."
---

# Debug a failure

## Mode

- Diagnosis only is the default. Do not change files, also not to add instrumentation.
- Diagnosis and fix only when the person in the session asks for the change, for example "fix this" or "make this test pass". A request to investigate, explain or find the cause is not an OK to change code.
- A destructive action, a dependency change, a change to an external environment, a deploy or a merge needs an explicit OK that names it.

## Diagnose

1. State the expected and the actual behavior.
2. Reproduce the failure with one command before you change code. Record the seed, the input and the environment. For an intermittent failure, run it many times. One passing run is not proof.
3. Start at the component that fails. Follow the evidence as far as it leads.
4. When more than one cause is possible, test the hypothesis that separates the most causes first. Drop each hypothesis that the evidence does not support.
5. Follow the chain of causes to the root cause. Keep it apart from symptoms and correlations.
6. Find why the existing checks missed the defect. Examples are a missing boundary test, a mock that hides it, or an input that no check covers.

## Fix

Only in the diagnosis and fix mode.

1. Write a test that fails because of the bug, at the boundary where it was seen. Make it deterministic.
2. Make the smallest fix of the root cause, not of the symptom.
3. Run the regression test, the reproduction and the tests of the changed components. Keep new failures apart from old ones.
4. Do not change the assertions of a failing test to make it pass. If the test itself is wrong, report it as a challenge and change it only with the owner's OK.
5. Remove temporary instrumentation when you are done.
6. If the fix does not work, check the diagnosis again. Revert patches that did not help.

Do not commit, push or open a pull request without an explicit OK. When the `dk-deliver` skill runs this skill, its authority list gives the OK.

## Report

Keep it short: the root cause and how sure you are, the evidence with `file:line`, and the reproduction command. Say why the checks missed it, and the cheapest permanent guard: a type, a lint rule, a test or a log. Give the fix, or the suggested fix and how to verify it. Name each check that did not run.
