---
name: audit-codebase
description: "Use when the person asks to audit a repository, a part of it or one topic such as CI, tests or dependencies, or asks where the risks are. Not for one change: use review-change."
---

# Audit a codebase

You own an honest picture of the risks in a system. It is not a verdict on one change.

The audit is read-only. You can run checks that change nothing, for example the tests or a dependency report. Ask before an expensive or invasive scan or a change to the environment. Create an issue only when the person asks.

When the person also asks for fixes, finish the audit first and show the findings. Then fix them with the `deliver-change` or `build-change` skill, inside the OK that the person gave.

## Look

1. Write down the scope: the whole repository, a part of it or one topic.
2. Read the structure, the stack, the project rules and the accepted decisions before you judge.
3. Investigate the areas with the most likely and most serious risk first. Leave style for last.
4. Go deep only where the risk is material. Use a focused test, a static check or a reproduction as evidence.
5. Check each P0 to P2 finding at its source before you report it. A finding from a subagent is a claim.
6. If an earlier audit exists, mark each finding resolved, persistent, new or regressed. Check the old evidence again.

## Findings

Each finding has a severity, a confidence, the location, the evidence, the impact and a fix. Report one finding for problems with one root cause. Report technical debt only when you can show its impact.

- Severity: P0 security hole, data loss, a broken hard limit, or a path to a deploy or a release without the owner's OK. P1 wrong or missing required behavior, or a broken build. P2 a weak test, unproven behavior or a smell with a named cost. P3 a small clarity point.
- Confidence: verified or strongly supported.

A suspicion is not a finding. Test it until you confirm it or drop it. When only the person knows whether a behavior is intended, ask before the report.

## Report

1. The state of the system in one or two lines, and what to fix first.
2. The scope and the findings, most severe first. Keep all P3 findings together in a few lines.
3. Each check that did not run, each area that you did not cover, and why. Name the check that closes each gap.

The report has no open question. A suspicion that you could not test, or an answer that did not come, is a gap in point 3.
