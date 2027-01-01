---
name: debug-failure
description: "Finds the root cause of a failure that nobody expected: a crash, an exception, a failing or flaky test, wrong output, a regression or a failure in one environment only. Builds a reproduction first, then disproves hypotheses until one cause explains every symptom. Diagnosis only, unless the person asks for the fix. Then fixes the cause with a regression test. Not for a change whose cause is already known: use build-change. Triggers: debug, why does this fail, find the bug, root cause, flaky."
---

# Debug a failure

You own the answer to one question: why does it fail? A guess that sounds right is not an answer.

Diagnosis is the default. Change files only when the person asks for the fix, for example "fix this". A request to investigate or explain is not that request. In diagnosis, do not change project files, also not for instrumentation. An experiment that changes code runs in a scratch copy outside the project, or in a script outside it. If you cannot make one, ask before you change a file.

## 1. Build a feedback loop

Make one command that shows the failure, before you form a theory.

- The command fails on the exact symptom that the person reported, not on a similar one.
- It is deterministic. Record the seed, the input, the time zone, the locale and the environment.
- It is fast. Shrink the input and the setup until each remaining part is necessary for the failure.

For an intermittent failure, run it many times and record the rate. One passing run proves nothing. If you cannot reproduce the failure, say so. Then list what differs between the environment where it fails and yours, and test each difference.

## 2. Find the cause

1. State the expected and the actual behavior in one line each.
2. List the causes that fit the evidence. For each, write the observation that would disprove it.
3. Run the test that removes the most hypotheses first. Do not read code for hours before you run something.
4. When a test disproves a hypothesis, drop it and revert each change that it motivated.

Techniques that agents often forget:

- `git bisect` with the reproduction, when a known good revision exists.
- A comparison of a working case and a failing case. Remove differences until one is left.
- Print the actual values at each boundary. Do not trust what the code seems to do. Redact secrets and personal data.
- Tag each temporary log line with one marker, for example `DEBUG-7f3a`, so that one search removes all of them.

When a check passes too easily, suspect the observation first. Make sure that the code you test is the code that runs.

## 3. Prove the root cause

The root cause explains each symptom, and the reproduction proves it. Change only that cause in a scratch copy, and the failure stops. Change it back, and the failure returns. A correlation, or a fix that works with no explanation, is not a root cause.

Then find why the existing checks missed it, for example a mock that hides the defect or an input that no test covers.

## 4. Fix, only when asked

1. Turn the reproduction into a regression test at the boundary where the failure was seen. See it fail.
2. Make the smallest change that removes the root cause, not the symptom.
3. Run the regression test, the reproduction and the tests of the changed code. Keep new failures apart from old ones.
4. Remove the instrumentation.

Do not change the assertion of a failing test to make it pass. If the test is wrong, write a challenge with the evidence and change it only with the owner's OK.

Revert each patch that did not help. If two different fixes fail, stop patching. Your model of the system is wrong. Go back to step 2 with the facts that the fixes gave you, and question the premise of the report.

A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it. So does a change to an external environment. The `dk-deliver` skill gives that OK only for the actions on its authority list.

On each exit, also in diagnosis, remove the temporary instrumentation and the scratch files.

## Report

The root cause, how sure you are, and the evidence with `file:line`. The reproduction command. Label each claim as observed, inferred or a guess. Say why the checks missed the defect and the cheapest permanent guard, for example a type, a lint rule, a test or a log line. Give the fix, or the proposed fix and how to verify it. Name each check that did not run.
