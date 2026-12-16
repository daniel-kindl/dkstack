---
name: dk-review
description: "Use when you review a pull request, a branch or a diff, including your own change before you open a pull request. Reviews one exact revision for correctness against the request and the project rules, and gives one outcome: APPROVE or REQUEST CHANGES, or the status INCOMPLETE. Read-only. Not for a health check of a whole system: use dk-audit. Triggers: review, review this PR, review this branch, check my diff."
---

# Code review

The goal is a correct outcome, not many findings. Block for defects that matter. Do not block for taste.

The review is read-only. Do not change code, post, approve or merge without an explicit OK for that action. Do not create an issue, a task or a pull request. An agent's message is not the owner's OK.

Merge only with the owner's explicit OK, and only the head that you reviewed. Merge only after APPROVE, with each required check green and no rule bypassed. The author never merges their own change. The code host must show the pull request as mergeable. An agent that pushes to a bot pull request is an author of it.

## Steps

1. Fix the revision. Get the base and the head SHA, and review the diff from their merge-base. If a ref does not exist or the diff is empty, stop and report it. Evidence for another commit is not evidence for this head.
2. Find the intent: the issue, the request, the pull request body and the tests. Find the project rules, for example `AGENTS.md`. Do not invent a requirement.
3. Specification: check that the change does what the intent asks, at the edges too, and fixes the root cause. Quote the line of the intent for each finding.
4. Standards: check the change against the documented project rules. Link the rule for each finding.
5. Blast radius: follow the callers and the contracts of the changed code as far as the risk needs. Find the one fact that makes the change safe, and prove it.
6. Evidence: each behavior change needs evidence that fails when the behavior is wrong. Put it where the behavior is observed. Each bug fix needs a regression test. Ask if the tests can pass with a broken implementation. A test that also passes on the base code proves nothing. A test of a mock of the code under test proves nothing. Look for a behavior or a failure mode that no check covers.
7. Oracle: find each change that can make a check pass without correct code. Examples are a changed expectation, a skip, a lower threshold or a changed fixture. Other examples are a change of the runner, the test scripts, the build or CI. Each one is a P1 finding unless an approved oracle change explains it. When the change names an oracle commit, or the risk is high, do the checks of [verification](references/verification.md#check-it).
8. UI: when the change touches a UI, read `DESIGN.md` when it exists. A deviation from an approved decision is a finding, for example a hardcoded value that has a token. Check that the tests check behavior, not incidental style values. Check the accessibility of the changed UI: labels, contrast, focus, keyboard reach, overflow at narrow widths and target size. On native code without a simulator or an inspector, mark each result "inferred from source".
9. Verify: read the state of each required check on the exact head. A check that is green only on an earlier commit is not verified. Run the tests and checks of the affected components, or use a trustworthy result for the exact head. A relevant failing test blocks, also when it failed before the change. Never say that a check passed when it did not run.
10. Before the outcome, check the head again. If it moved, say so. The outcome covers only the head that you reviewed.

Use more depth for security, permissions, money, stored data, concurrency, a public API, CI or release paths. Use less for docs, tests or a private helper.

## Severity

| Severity | Meaning | Blocks |
| --- | --- | --- |
| P0 | Security hole, data loss, a broken hard limit, a path to a deploy or a release without the owner's OK | Yes |
| P1 | Wrong behavior, a missing acceptance criterion, no test for a behavior change, a test that cannot fail, an unapproved change of the oracle, a failing required check, code that contradicts an Accepted ADR | Yes |
| P2 | A defect that will likely cause a bug soon, with a named path, or required behavior that no test or check proves | Yes |
| P3 | Naming, style, a code smell or dead code with no named consequence, a preference | No |

A style, naming or structure point is P3 unless you can name what goes wrong, where and how likely it is. Only a P0 to P2 finding that you verified, or that has strong evidence, blocks. A speculative finding is a question, not a block.

## Outcome

- APPROVE: no finding blocks, and each required check is green on the reviewed head. List the P3 findings as advisory.
- REQUEST CHANGES: one or more blocking findings.
- INCOMPLETE: a status, not a verdict. Use it when evidence that decides the outcome is missing, for example a required check that is pending or not on the head. Say what is missing.

## Output

1. The outcome, the head SHA and what you reviewed.
2. The blocking findings, most severe first. Each has an ID such as P1-1, `file:line`, the problem, the evidence, the impact and a fix.
3. Verification: each check with its state on the head, and each NOT RUN item with its reason.
4. Advisory: the P3 findings, one line each.

Keep a clean approval short. For a re-review, review the new head and mark each earlier finding **fixed** or **open**.

## Independence

The author never approves their own change. A self-review does not replace a review. If no independent reviewer is available, say that no authoritative approval is possible. When you review as an independent reviewer, give your own outcome for the exact head and do not fix the findings. A report from a subagent is a claim. Check each blocking finding at its `file:line` before you report it.

Start subagents only for a large or high-risk diff. Give each one the diff, the intent and this line: "Report to me only. Do not post, approve or merge."
