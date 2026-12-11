---
name: dk-harden
description: "Use when you make software more secure, reliable or resilient, or plan the fixes to do that: vulnerabilities, failure handling and recovery, concurrency, data integrity, resource safety or dependency risk. Ranks the risks first. Analysis only, unless the request asks for the fix. Then fixes with tests of the failure paths. Reports the risk that stays. Triggers: harden, security hardening, make this robust, failure handling, threat model."
---

# Harden software

## Mode

- Analysis only is the default. Do not change files.
- Hardening only when the person in the session asks for the change, for example "fix this injection". A request to find, assess or explain is not an OK to change code.
- A destructive action, a dependency change, a deploy or a merge needs an explicit OK that names it. Do not commit, push or open a pull request without an explicit OK.
- The rotation of a secret or a change to an external configuration also needs an explicit OK.

## Analyze

1. Read the trust boundaries, the data flows and the existing safeguards.
2. Rank the realistic attack and failure scenarios by impact, likelihood and exposure. Do not add defenses against speculative threats.
3. Check what applies: input validation, authorization at the correct boundary, secrets, failure handling and timeouts.
4. Also check concurrency, resource cleanup on failure paths, data integrity and dependency risk.

## Harden

1. Write a test that shows the weakness before you fix it, for example a negative or failure-path test. Use only safe tests. Never run an exploit against a live or shared system.
2. Make the smallest change that removes the root cause. Do not add layers of the same defense.
3. Keep the intended behavior for valid input and the interfaces. Look for restrictions that you add by accident.
4. Run the new tests and the checks of the changed components.
5. If the change causes a failure, fix the change or revert it.

## Report

Each risk with its evidence, a severity from P0 to P3 and a confidence: verified, strongly supported or speculative. Do not present a speculative risk as a fact. Give the changes or the proposed fixes, the checks with their results and the residual risk. Do not show a secret. Do not give more details of an exploit than the reader needs to fix it. Never hide a critical failure.
