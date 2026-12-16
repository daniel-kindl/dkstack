---
name: dk-harden
description: "Makes software more secure, reliable or resilient: vulnerabilities, authorization, secrets, failure handling and recovery, timeouts, concurrency, data integrity, resource cleanup or dependency risk. Ranks realistic failure and attack scenarios first, then fixes the top risks with tests of the failure paths and reports the risk that stays. Analysis only, unless the person asks for the fix. Triggers: harden, security hardening, make this robust, failure handling, threat model."
---

# Harden software

You own the reduction of real risk. A defense against a threat that cannot happen is cost with no gain.

Analysis is the default. Change files only when the person asks for the fix, for example "fix this injection". A commit, a push, a pull request, a merge, a deploy, a dependency change or a destructive action needs an explicit OK that names it. So does the rotation of a secret or a change to an external configuration. Never run an exploit against a live or shared system.

## 1. Rank the risks

Read the trust boundaries, the data flows and the existing safeguards. Then rank the realistic attack and failure scenarios by impact, likelihood and exposure. Look where the damage is largest: input from outside, authorization, secrets, failure and timeout paths and concurrency. Also look at cleanup after a failure, data integrity and dependencies.

In analysis mode, stop here.

## 2. Fix the top risks

1. Write a safe test that shows the weakness, for example a negative test or a failure-path test. See it fail.
2. Make the smallest change that removes the root cause. Do not add layers of the same defense.
3. Keep the behavior for valid input and the interfaces. Look for restrictions that you added by accident.
4. Run the new tests and the checks of the changed components. If the change breaks something, fix it or revert it.

## Report

Each risk with its evidence, a severity from P0 to P3 and a confidence: verified, strongly supported or speculative. Never present a speculative risk as a fact. The changes or the proposed fixes, the checks with their results, and the risk that stays. Do not show a secret. Give no more detail of an exploit than the reader needs to fix it. Never hide a critical failure.
