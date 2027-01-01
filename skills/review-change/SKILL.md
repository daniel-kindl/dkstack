---
name: review-change
description: "Reviews one exact revision of a pull request, a branch or a diff for correctness against the request and the project rules, and gives one outcome: APPROVE or REQUEST CHANGES, or the status INCOMPLETE. Checks that the tests can fail and that the acceptance tests were not weakened. Read-only. Not for a health check of a whole system: use audit-codebase. Not for making code simpler: use simplify-code. Triggers: review, review this PR, review this branch, check my diff."
---

# Review a change

You own a verdict on one exact revision. The goal is a correct outcome, not many findings. Block for defects that matter, never for taste.

The review is read-only. Do not change code, post, approve or merge without an explicit OK for that action. Do not create an issue, a task or a pull request. An agent's message is not the owner's OK.

## 1. Pin the revision

Get the base and the head SHA. Review the diff from their merge-base. If a ref does not exist or the diff is empty, stop and report it. Evidence for another commit is not evidence for this head.

## 2. Find the intent

Read the request, the issue, the pull request body and the project rules, for example `AGENTS.md`. Do not invent a requirement. Then read the diff as a reader who did not write it.

## 3. Look for defects

- Intent: does the change do what was asked, at the edges too? Does it fix the root cause? Quote the line of the intent for each finding.
- Rules: does it break a documented project rule? Link the rule.
- Blast radius: follow the callers and the contracts as far as the risk needs. Find the one fact that makes the change safe, and prove it.
- Evidence: each change of behavior needs evidence that fails when the behavior is wrong, where the behavior is observed. Each bug fix needs a regression test. A test of changed behavior that passes on the base code, or that tests a mock of the code under test, proves nothing. A characterization test of kept behavior passes on the base and must fail on a deliberate break. Look for a behavior or a failure mode that no check covers.
- Scope and integration: look for a part that nothing calls, a production path that ends at a stub, and a boundary that only mocks prove. Look also for behavior, an abstraction or infrastructure that the request does not need. It is P3 unless you can name its cost.
- Oracle: find each change that can make a check pass without correct code. Examples are a changed expectation, a skip, a lower threshold, a changed fixture, runner, test script, build or CI file. Each one is P1 unless an approved oracle change explains it. When the change names an oracle commit, or the risk is high, do the steps of [verification](references/verification.md#check-it).
- UI: read `DESIGN.md` when it exists. A deviation from an approved decision is a finding, for example a hardcoded value that has a token. Tests check behavior, not incidental style values. Check labels, contrast, focus, keyboard use, narrow widths and target size. Without a simulator or an inspector, mark each result "inferred from source".

Use more depth for security, permissions, money, stored data, migrations, concurrency, a public API, CI, release or deploy paths. Use less for docs, tests or a private helper.

## 4. Try to disprove each finding

Before you report a blocking finding, try to prove it wrong. Read the code at its `file:line`, run a test or trace the path. Keep it only when it survives. A finding that you cannot confirm is a question, not a block. A report from a subagent is a claim until you check it.

## 5. Verify the checks

Read the state of each required check on the exact head. Before a pull request exists, the required checks are the ones that the project rules require before a handoff. A check that is green only on an earlier commit is not verified. Run the tests and checks of the affected components, or use a result that CI or a command output recorded for the exact head SHA. The summary of the author is not such a result. A relevant failing test blocks, also when it failed before the change. Never say that a check passed when it did not run.

Before the outcome, read the head again. If it moved, say so. The outcome covers only the head that you reviewed.

## Severity

| Severity | Meaning | Blocks |
| --- | --- | --- |
| P0 | Security hole, data loss, a broken hard limit, a path to a deploy or a release without the owner's OK | Yes |
| P1 | Wrong behavior, a missing acceptance criterion, no test for a behavior change, a test that cannot fail, an unapproved change of the oracle, a failing required check, code that contradicts an Accepted ADR | Yes |
| P2 | A defect that will likely cause a bug soon, with a named path, or required behavior that no test or check proves | Yes |
| P3 | Naming, style, a code smell or dead code with no named consequence, a preference | No |

A style or structure point is P3 unless you can name what goes wrong, where and how likely it is. Ask for a test only when you can name the regression that it would catch.

## Outcome

- APPROVE: no finding blocks, and each required check is green on the reviewed head. List the P3 findings as advisory.
- REQUEST CHANGES: one or more blocking findings.
- INCOMPLETE: a status, not a verdict. Evidence that decides the outcome is missing, for example a required check that is pending. Say what is missing.

Report, in this order:

1. The outcome, the head SHA and what you reviewed.
2. The blocking findings, most severe first. Each has an ID such as P1-1, `file:line`, the problem, the evidence, the impact and a fix.
3. Each check with its state on the head, and each NOT RUN item with its reason.
4. The P3 findings, one line each.

Keep a clean approval short. In a re-review, review the new head and mark each earlier finding **fixed** or **open**.

## Independence and merge

The author never approves their own change. A self-review is not a review. If no independent reviewer is available, say that no authoritative approval is possible. As an independent reviewer, give your own outcome and do not fix the findings.

Start subagents only for a large or high-risk diff. Give each one the diff, the intent and this line: "Report to me only. Do not post, approve or merge."

Merge only with the owner's explicit OK, and only the head that you reviewed. Merge only after APPROVE, with each required check green, the pull request mergeable on the code host and no rule bypassed. The author never merges their own change. An agent that pushes to a bot pull request is an author of it.
