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
2. Reproduce the failure before you change code. For an intermittent failure, run it many times. One passing run is not proof.
3. Start at the component that fails. Follow the evidence as far as it leads.
4. When more than one cause is possible, test the hypothesis that separates the most causes first. Drop each hypothesis that the evidence does not support.
5. Follow the chain of causes to the root cause. Keep it apart from symptoms and correlations.

## Fix

Only in the diagnosis and fix mode.

1. Write a test that fails because of the bug.
2. Make the smallest fix of the root cause, not of the symptom.
3. Run the regression test, the reproduction and the tests of the changed components. Keep new failures apart from old ones.
4. Do not change the assertions of a failing test to make it pass, unless the test itself is wrong. Then say so.
5. Remove temporary instrumentation when you are done.
6. If the fix does not work, check the diagnosis again. Revert patches that did not help.

Do not commit, push or open a pull request without an explicit OK. When the `dk-deliver` skill runs this skill, its authority list gives the OK.

## Report

Keep it short: the root cause and how sure you are, and the evidence with `file:line` or the reproduction. Give the fix, or the suggested fix and how to verify it. Name each check that did not run.
