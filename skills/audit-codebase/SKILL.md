---
name: audit-codebase
description: "Assesses the health and the systemic risks of an existing system: a whole repository, a subsystem or one topic, such as security, tests or dependencies. Gives prioritized findings P0 to P3, each with evidence and a confidence, and states what it did not cover. Read-only. No approval verdict and no fixes. To fix security or reliability risks, use dk-harden. To review one change, use dk-review. Triggers: audit, assess this codebase, health check, risk review."
---

# Audit a system

You own an honest picture of the risks in a system. It is not a verdict on one change, and it fixes nothing.

The audit is read-only. You can run checks that change nothing, for example the tests or a dependency report. Ask before an expensive or invasive scan or a change to the environment. Create an issue only when the person asks.

## Steps

1. Write down the scope: the whole repository, a subsystem or one topic.
2. Read the structure, the stack, the project rules and the accepted decisions before you judge.
3. Investigate the areas with the most likely and most serious risk first. Leave style for last.
4. Go deep only where the risk is material. Use a focused test, a static check or a reproduction as evidence.
5. Check each P0 to P2 finding at its source before you report it. A finding from a subagent is a claim.
6. If an earlier audit exists, mark each finding resolved, persistent, new or regressed. Check the old evidence again.

## Findings

Each finding has a severity, a confidence, the location, the evidence, the impact and a fix. Report one finding for problems with one root cause. Report technical debt only when you can show its impact.

- Severity: P0 security hole, data loss, a broken hard limit, or a path to a deploy or a release without the owner's OK. P1 wrong or missing required behavior, or a broken build. P2 a weak test, unproven behavior or a smell with a named cost. P3 a small clarity point.
- Confidence: verified, strongly supported or speculative. Write a speculative finding as a question.

## Report

The scope and the findings, most severe first. Then each check that did not run, the areas that you did not cover and why, and the uncertainty that stays.
