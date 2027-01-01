---
name: fix-risks
description: "Use when the person asks to fix vulnerabilities, or to make the software more secure, robust or reliable. To only find the risks, use audit-codebase."
---

# Fix risks

You own the reduction of real risk. A defense against a threat that cannot happen is cost with no gain.

Change files only when the person asks for the fix, for example "fix this injection" or "make the login robust". Without that, stop after the ranking. A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it. Only a request that names the dependency is the OK to update it. The rotation of a secret or a change to an external configuration also needs an OK. Never run an exploit against a live or shared system.

## Rank

Start from the findings that exist: an audit, a security alert or an incident. Check each one against the current code. Without them, read the trust boundaries, the data flows and the safeguards.

Rank by impact, likelihood and exposure. Look where the damage is largest: input from outside, authorization, secrets, failures and timeouts, work at the same time, cleanup, data integrity and dependencies.

A suspicion is not a risk. Test it until you confirm it or drop it.

## Fix the worst first

1. Write a safe test that shows the weakness, for example with a forbidden user or a lost connection. See it fail.
2. Make the smallest change that removes the cause. Do not add layers of the same defense.
3. Keep the behavior for valid input and the interfaces. Look for restrictions that you added by accident.
4. Run the new test and the checks of the changed parts. If the change breaks something, fix it or revert it.

Then take the next one. Stop when the risk that stays costs less than its fix.

## Report

Each risk with its evidence, a severity from P0 to P3, and its state: fixed, proposed or accepted by the owner. The checks with their results, and the risk that stays. A suspicion that you could not test is a gap, with the check that closes it.

Do not show a secret. Give no more detail of an attack than the reader needs to fix it. Never hide a critical failure.

No question stays open. Only the owner accepts a risk, so ask with your recommendation. Without an answer, report that risk as not fixed.
