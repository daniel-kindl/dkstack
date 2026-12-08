---
name: dk-audit
description: "Use when you assess the health and the systemic risks of an existing system: a whole repository, a subsystem or one topic, such as security or tests. Read-only. Gives prioritized findings with evidence, confidence and severity P0 to P3, and the coverage. It gives no approval verdict and plans no change. To harden the system, use dk-harden. Triggers: audit, assess this codebase, health check, risk review."
---

# Audit a system

Use when you assess an existing system, not one change. To review a change or a pull request, use the `dk-review` skill. An audit gives no approval verdict.

This skill works alone. It needs no other skill, no network and no earlier step.

## Rules

- The audit is read-only for the repository. Do not fix code. Do not commit, push or open a pull request. Do not create an issue or a task unless the person asks for it.
- You can run checks that change nothing, for example a test, a static check or a dependency report, within the permissions that you have.
- Do not run an expensive full suite, an invasive scan or a change to the environment without a reason. If it needs an OK, ask first.
- Keep what you saw apart from what you deduce. Do not present a guess as a fact.
- Never say that a check passed when it did not run.

## Steps

1. Agree on the scope: the whole repository, a subsystem or one topic. Write it down.
2. Learn the context before you judge. Read the structure, the stack, the project standards, the architecture and the known risks. Use the [engineering standards](references/engineering-standards.md) where the project has no rule.
3. Survey the scope to find the areas with risk. Select the dimensions that apply:
   - Architecture, correctness, security and reliability.
   - Performance, tests, maintainability, dependencies and documentation.
   Do not apply a dimension that does not matter for the scope.
4. Investigate the areas with the most likely and most serious risk first. Leave a style point for later.
5. Go deep only where the risk is material. Use the checks that the risk needs: a focused test, a static check, a dependency analysis or a reproduction.
6. When you cannot verify an area, look for other evidence. Record the area as a limit.
7. If an earlier audit exists, compare with it. Mark each finding as resolved, persistent, new or regressed. Check the old evidence again. Do not assume that it is still true.
8. Stop when the scope has enough evidence and more work cannot change a decision. State the uncertainty that stays.

## Findings

Give each finding:

- A severity, a confidence, the location and the evidence, for example a `file:line`, a test, a configuration or a log.
- The impact, and a practical fix or a recommendation.

When several problems have the same root cause, report one finding. Keep each different impact and its evidence.

Report technical debt only when it has a real impact that you can show.

### Severity

Give each finding the severity of its most serious credible impact. Think about the impact, the likelihood and the exposure.

| Severity | Examples |
| --- | --- |
| P0 | Security hole, data loss, a broken hard limit, or a path to a production deploy or a release without the owner's OK |
| P1 | Wrong behavior, a missing required behavior, no test for important behavior, a broken build, code that contradicts an accepted decision |
| P2 | A code smell, duplication, a weak test, a behavior that is not proven, wrong or missing docs |
| P3 | A small clarity, naming or wording point, or a smell with small impact |

These are the severity words of the `dk-review` skill. An audit uses them to rank risk, not to approve or block a change.

### Confidence

- Verified: you reproduced or showed the problem.
- Strongly supported: credible evidence and a clear way to fail.
- Speculative: the evidence is not sufficient. Write it as a question or a risk.

## Subagents

If you can start subagents and the scope is large, give a bounded investigation to a subagent. Examples are one subsystem or one dimension, such as security. Give each subagent a brief that is complete without your context:

- The scope of its investigation, and the paths to read.
- The [severity](#severity) table and the [confidence](#confidence) classes.
- What to report: findings in the [findings](#findings) form, and the areas that it did not examine. A word limit, for example 400 words.
- This line: "Report to me only. Do not change files, commit, push, post or create issues."

Start each subagent with tier medium, effort high. Use tier large, effort high for security or architecture. The `dk-delegate` skill maps each tier to a model.

Do not give one subagent the findings of another. A report from a subagent is a claim. Check each P0 to P2 finding at its source before you report it. You own the result.

If you cannot start subagents, investigate the areas one at a time, in the order of their risk.

## Report

Make the report as long as the result needs:

1. Summary: the scope, the overall state and the most important risks.
2. Findings, most severe first, in the [findings](#findings) form.
3. Recommendations, ranked by risk and value. Do not write an implementation plan, an issue or a pull request unless the person asks for it.
4. Coverage: the areas that you investigated, investigated in part, and did not examine. Do not suggest that the audit covered everything.
5. Verification: the checks that ran with their results, the checks that you skipped, and why.
6. Limits and the uncertainty that stays.
7. For a repeat audit: the resolved, persistent, new and regressed findings.
