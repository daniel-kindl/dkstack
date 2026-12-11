---
name: dk-audit
description: "Use when you assess the health and the systemic risks of an existing system: a whole repository, a subsystem or one topic, such as security or tests. Read-only. Gives prioritized findings with evidence, confidence and severity P0 to P3, and the coverage. It gives no approval verdict and plans no change. To harden the system, use dk-harden. Triggers: audit, assess this codebase, health check, risk review."
---

# Audit a system

Assess an existing system, not one change. An audit gives no approval verdict.

## Rules

- Read-only. Do not fix code, commit, push or open a pull request. Create an issue only when the person asks.
- You can run checks that change nothing, for example tests or a dependency report. Ask before an expensive or invasive scan, or a change to the environment.
- A finding from a subagent is a claim. Check each P0 to P2 finding at its source before you report it.
- Keep what you saw apart from what you deduce. Never say that a check passed when it did not run.

## Steps

1. Write down the scope: the whole repository, a subsystem or one topic.
2. Read the structure, the stack and the project rules before you judge.
3. Investigate the areas with the most likely and most serious risk first. Leave style for last.
4. Go deep only where the risk is material. Use a focused test, a static check or a reproduction as evidence.
5. If an earlier audit exists, mark each finding as resolved, persistent, new or regressed. Check the old evidence again.

## Findings

Each finding has a severity, a confidence, the location, the evidence, the impact and a fix. Report one finding for problems with one root cause. Report technical debt only when you can show its impact.

- Severity: P0 security hole, data loss, a broken hard limit, or a path to a deploy or a release without the owner's OK. P1 wrong or missing required behavior, or a broken build. P2 a weak test, unproven behavior or a smell with a named cost. P3 a small clarity point.
- Confidence: verified, strongly supported or speculative. Write a speculative finding as a question.

## Report

The scope and the findings, most severe first. Each check that did not run, the areas that you did not cover and why, and the uncertainty that stays.
