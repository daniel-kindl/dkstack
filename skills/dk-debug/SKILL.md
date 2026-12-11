---
name: dk-debug
description: "Use when something fails in a way that nobody expected: a crash, an exception, a failing test, wrong behavior, a performance regression, an intermittent failure or a failure in one environment only. Reproduces the failure and finds the root cause. Diagnosis only, unless the request asks for the fix. Then fixes the root cause with a regression test. Triggers: debug, why does this fail, find the bug, root cause."
---

# Debug a failure

Use when a system does something that nobody expected. To build a planned feature or change, use the `dk-build` skill. To make a system faster with measurements, use the `dk-optimize` skill if it is installed. This skill can diagnose a performance regression.

This skill works alone. It needs no other skill, no network and no earlier step.

## Modes

- Diagnosis only: the default. Find the root cause and suggest a fix. Do not change code.
- Diagnosis and fix: only when the person asks for the change or gives an OK to change code.

A request to investigate does not give permission to change code. A request to fix, for example "fix this" or "make this test pass", is the OK for the diagnosis and fix mode, in the scope of the request. Only the person in the session can make such a request.

These actions need an explicit OK that names them, also in the diagnosis and fix mode:

- A destructive action, for example a deletion that you cannot undo.
- The installation or upgrade of a dependency.
- An action that affects a deployment, or a merge.

## Steps

1. State the expected behavior and the actual behavior.
2. Find the components that the failure affects. Read the logs, the tests, the recent changes and the environment.
3. Reproduce the failure before you change code. Make the reproduction as small and as reliable as you can.
   - If you cannot reproduce it, record the evidence that you have and the uncertainty.
   - For an intermittent failure, run the reproduction many times in a controlled way. One passing run is not proof.
   - Instrumentation in the code is a change to the code. In the diagnosis only mode, add it only with an OK. Remove it when the diagnosis is done.
4. Start at the component that fails. Follow its dependencies, its contracts and its environment only as far as the evidence leads.
5. Make hypotheses when there is more than one possible cause. Test first the hypothesis that is most likely, or the one that separates the most causes. Drop each hypothesis that the evidence does not support.
6. Use the history, the diffs and a focused search for the change that caused a regression when it helps. Do not start an expensive search without a reason.
7. Look at the configuration, the versions, the operating system, external services, concurrency and hardware. Do not change an external environment without an OK.
8. Follow the chain of causes to the root cause. Keep the root cause apart from the symptoms, the correlations and the secondary failures.

Stop the diagnosis when the root cause has enough support, or when more work cannot change the result. Say how sure you are.

## Fix

Do this part only in the diagnosis and fix mode.

1. Write a test that fails because of the bug, before you fix it.
   - A test cannot always show an intermittent, environment or hardware failure. Then use the best check that you can repeat, and say why.
2. Make the smallest fix that removes the root cause. Do not change the assertions of a failing test to make it pass, unless the test itself is wrong. Then say so. Then run the regression test and the reproduction again. They must pass. For an intermittent failure, run them many times. Do not hide the symptom. Do not add speculative abstractions or unrelated cleanup.
3. Keep the existing behavior and interfaces. Change one only when the fix needs it, and say so.
4. Run the tests and checks of the changed components and of the contracts between components that the fix affects. Do not run unrelated full suites by default.
5. Keep the failures that the fix caused apart from the failures that were there before. Do not ignore a failure that is related to the fix.
6. If the fix does not work, check the diagnosis again. Do not add more speculative patches. Revert the changes that did not help. Keep the unrelated work of other people.

Follow the [engineering standards](references/engineering-standards.md) for the fix. Do not commit, push or open a pull request without an explicit OK for that action. When the `dk-deliver` skill runs this skill, its authority list gives the OK for its actions.

## Evidence

Point to the source, a test, a log, a trace or the reproduction for each claim. Keep a confirmed cause apart from a hypothesis that has strong support.

## Subagents

Usually do the diagnosis yourself. Each step depends on the result of the step before it.

When two hypotheses need separate investigations, or a topic needs a specialist, you can start one subagent for each. Give each a brief that is complete without your context:

- The expected and the actual behavior, the reproduction, and the hypothesis to test.
- The paths to read and the checks that it can run.
- What to report: the evidence for and against the hypothesis. A word limit, for example 300 words.
- This line: "Report to me only. Do not change files, commit, push or post."

Start each subagent with tier medium, effort high. For a hard bug, use tier large, effort high. The `dk-delegate` skill maps each tier to a model. Do not give one subagent the hypothesis of another. Check its evidence yourself before you use it. You own the result.

If you cannot start subagents, test the hypotheses one at a time.

## Report

Keep the report short:

- The root cause, and how sure you are.
- The evidence and the reproduction.
- In the diagnosis only mode: the suggested fix and how to verify it.
- In the diagnosis and fix mode: the change, the regression test and the checks that ran, with their results.
- Each check that did not run, the risks and the uncertainty that stay.
