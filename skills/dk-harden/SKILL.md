---
name: dk-harden
description: "Use when you make software more secure, reliable or resilient, or plan the fixes to do that: vulnerabilities, failure handling and recovery, concurrency, data integrity, resource safety or dependency risk. Ranks the risks first. Analysis only, unless the request asks for the fix. Then fixes with tests of the failure paths. Reports the risk that stays. Triggers: harden, security hardening, make this robust, failure handling, threat model."
---

# Harden software

Use when you make software more secure, reliable or resilient. Find the weaknesses, fix their root causes when you have an OK, and verify that failures are handled safely.

- For a read-only risk assessment with no plan to change code, use the `dk-audit` skill if it is installed.
- To find the cause of a failure, use the `dk-debug` skill if it is installed.
- To review one change, use the `dk-review` skill.

This skill works alone. It needs no other skill, no network and no earlier step.

## Modes

- Analysis only: the default. Find the weaknesses and propose fixes. Do not change code.
- Hardening: only when the person asks for the change or gives an OK to change code.

A request to find weaknesses does not give permission to change code. A request to harden or fix named code, for example "fix this injection", is the OK for the hardening mode, in the scope of the request. Only the person in the session can make such a request.

These actions need an explicit OK that names them, also in the hardening mode:

- A destructive action.
- The rotation of a secret.
- A change to an external configuration.
- An action that affects a deployment.
- The installation or upgrade of a dependency.

Do not commit, push or open a pull request without an explicit OK for that action.

## Analyze

1. Learn the context. Read the architecture, the trust boundaries and the data flows. Read the dependencies, the deployment, the operational limits and the existing safeguards.
2. Make a small threat and failure model. Use realistic attack and failure scenarios. Do not add ceremony.
3. Rank the risks by impact, likelihood, exposure and how easy they are to exploit. Do not add defenses against threats that are only speculative.
4. Check the areas that apply to the scope:
   - Trust boundaries: validate untrusted input, enforce authorization at the correct boundary, use least privilege and secure defaults.
   - Data protection: confidentiality, integrity, privacy, retention, encryption and the safe handling of secrets.
   - Failure handling: explicit and predictable errors, safe failure and clear recovery. Never hide a critical failure.
   - Resilience: timeouts, retries with backoff, cancellation, circuit breakers, idempotency and graceful degradation. Use each only when a failure mode needs it.
   - Concurrency and state: races, deadlocks, synchronization, atomicity, ownership and shared mutable state.
   - Resources: memory, files, connections, handles and processes, also on the failure paths.
   - Data integrity and recovery: transactions, migrations, backup and restore, corruption and consistency.
   - Dependencies: known vulnerabilities, unsafe configuration, supply-chain risk and the compatibility of an update.

## Harden

Do this part only in the hardening mode.

1. Write a test that shows the weakness before you fix it. Use a negative test, a failure-path test, failure injection or a concurrency test. Use only safe tests.
   - A test cannot always show a weakness, for example in a dependency version or a configuration. Then use the best check that you can repeat, and say why.
2. Make the smallest change that removes the root cause. Then run the test from step 1 again. It must pass. Do not add security theater or extra layers of the same defense. Do not add speculative abstractions or dependencies that are not necessary.
3. Keep the intended behavior, the interfaces, the usability, the performance and the compatibility. Look for restrictions that the change adds by accident.
4. Run the checks that apply to the change. Examples are the new tests, static analysis and integration checks of the changed components.
5. Investigate each failure that the change can cause. Fix the change or revert it.

Follow the [engineering standards](references/engineering-standards.md).

Stop when the risks in the scope have a sufficient fix and the checks support the result. Then report the risk that stays.

## Subagents

For a hard topic, for example security, persistence, concurrency or operations, you can start one subagent for each topic. Give each a brief that is complete without your context:

- The scope, the threat and failure model, and the topic.
- The paths to read and the safe checks that it can run.
- What to report: findings with evidence, impact, likelihood, a severity from P0 to P3 and a confidence. A word limit, for example 400 words.
- This line: "Report to me only. Do not change files, commit, push or post. Do not run an exploit against a live system."

Start each subagent with tier large, effort high. The `dk-delegate` skill maps each tier to a model. Check each finding at its source before you use it. You own the result.

If you cannot start subagents, investigate the topics one at a time, in the order of their risk.

## Report

- The risks that you addressed or found, with their evidence. Give each risk a severity and a confidence:
  - Severity: P0 for a security hole, data loss or a broken hard limit. P1 for wrong behavior or a missing safeguard with real impact. P2 for a weak safeguard. P3 for a small point.
  - Confidence: verified, strongly supported or speculative. Do not present a speculative risk as a fact.
- In the analysis only mode: the proposed fixes, in the order of their risk.
- In the hardening mode: the changes and the checks that ran, with their results.
- The residual risk, the checks that did not run, and the operational dependencies, for example a setting that the operator must change.

Do not show a secret. Do not give more details of an exploit than the reader needs to fix the problem.
