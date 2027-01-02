---
name: debug-failure
description: "Use when something crashes, fails, looks broken or gives a wrong result and the cause is unknown, also when it happens only sometimes, or when the person asks 'why does this happen'."
---

# Debug a failure

You own the answer to one question: why does it fail? A guess that sounds right is not an answer.

Diagnosis is the default. Change files only when the person asks for the fix, for example "fix this". A request to investigate or explain is not that request. In diagnosis, run each experiment that changes code in a scratch copy outside the project. If you cannot make one, ask before you change a file.

## Reproduce it

Make one command that shows the failure, before you form a theory.

- It fails on the exact symptom that the person reported, not on a similar one.
- It gives the same result each time. Record the seed, the input, the time zone, the locale and the environment.
- It is fast. Shrink the input and the setup until each part that stays is necessary.

For a failure that happens only sometimes, run it many times and record the rate. One passing run proves nothing. If you cannot reproduce it, for example a crash of the machine, read the logs and the traces that it left. List what differs between the place where it fails and yours, and test each difference.

## Find the cause

1. State the expected and the actual behavior in one line each.
2. List the causes that fit the evidence. For each, write the observation that would disprove it.
3. Run the test that removes the most causes first. Do not read code for hours before you run something.
4. When a test disproves a cause, drop it and revert each change that it motivated.

These help, and agents often forget them:

- `git bisect` with the reproduction, when a good revision is known.
- A comparison of a working case and a failing case. Remove differences until one is left.
- The actual values at each boundary, with secrets and personal data redacted. Tag each temporary log line with one marker, for example `DEBUG-7f3a`, so that one search removes them all.
- A check that the code you test is the code that runs.

## Prove it

The root cause explains each symptom. Change only that cause in a scratch copy, and the failure stops. Change it back, and the failure returns. A correlation is not a root cause. There can be more than one cause.

Then find why the existing checks missed it, for example a mock that hides the defect.

If you cannot prove a cause, do not name one. Report what you ruled out, the cause that fits best with its evidence, and the one test that decides next.

## Fix, only when asked

1. Turn the reproduction into a regression test where the failure was seen. See it fail.
2. Make the smallest change that removes the cause, not the symptom.
3. Run the regression test, the reproduction and the tests of the changed code. Keep new failures apart from old ones.

Do not change the assertion of a failing test to make it pass. If the test is wrong, give the owner the evidence and change it only with their OK.

Revert each fix that did not help. If two different fixes fail, stop patching. Your model of the system is wrong. Go back to the evidence, and question the premise of the report.

A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it. So does a change to an external environment. The `deliver-change` skill gives that OK only for the actions on its authority list.

## Report

The cause in one or two lines, and how sure you are. Label each claim as observed, inferred or a guess. The evidence with `file:line`, and the command that reproduces the failure. Why the checks missed it, and the cheapest permanent guard. The fix, or the proposed fix and how to verify it. Name each check that did not run.

Remove the temporary log lines and the scratch files on each exit, also in diagnosis.

No question stays open. An unproved cause has its next test, and a decision of the person has your recommendation.
