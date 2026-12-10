---
name: dk-review
description: "Use when you review a pull request, a branch or a diff, including your own change before you open a pull request. Reviews one exact revision on two axes, standards and specification, at a depth that matches the risk, and gives one outcome: APPROVE or REQUEST CHANGES, or the status INCOMPLETE. Read-only. Not for a health check of a whole system: use dk-audit. Triggers: review, review this PR, review this branch, check my diff."
---

# Code review

Use when you review a change. Write each finding when you find it.

This skill works alone. It does not need a specification, a plan or a pull request. When a piece is missing, use its fallback in [When a piece is missing](#when-a-piece-is-missing).

Review on two axes, and report them separately, so that one axis does not hide the other:

- Standards: does the change follow the documented rules?
- Specification: does the change do what the issue asked for, and does it fix the root cause?

The review is read-only. Do not change code. Do not create an issue, a task or a pull request. Do not post the review or merge unless you have an explicit OK for that action. Do not mark the pull request as approved. Judge code by the same rules, if a person or an agent wrote it.

The goal is a correct outcome, not many findings. Block for defects that matter. Do not block for taste.

## Depth

Select the depth before step 4. Use the highest depth that one signal of the change matches. Say the depth and the signal in the output.

| Depth | Signals | What changes |
| --- | --- | --- |
| Light | Small and local change: docs, tests, a pure function, a private helper, configuration with no runtime effect | Do steps 4 to 8 briefly. In step 6, check only the direct callers. Do not start subagents. |
| Standard | Most changes: new or changed behavior in one component | Do all steps. Use subagents only if the diff is large. |
| Deep | Security, authentication, permissions, money, stored data or migrations, concurrency, a public API or format, CI, release or deploy paths, or a large diff over many components | Do all steps fully. Use the [subagents](#subagents) when the client can start them. Try a mutation in step 7. |

A project rule that asks for more depth wins.

## Steps

### 1. Fixed point

- Get the base ref, the base SHA and the head SHA. Review only this head.
- Compare the head with the merge-base of the base and the head, not with the latest base. Get the list of commits.
- If a ref that you were given does not exist or the diff is empty, stop and report it.
- Before you give the outcome, check the head again. If the head moved, say so. The outcome covers only the head that you reviewed.

### 2. Sources

Find the specification with the [sources](references/spec-axis.md#sources) of the specification axis. Find the standards with the [sources](references/standards.md#sources) of the standards axis. When two sources do not agree, use the instruction order and the approved decisions to decide. If a conflict that matters stays, that axis can be INCOMPLETE.

### 3. Pull request text

Check against [review and merge](references/review-and-merge.md) and [version control](references/version-control.md):

- The title is a conventional commit that follows the [title rules](references/version-control.md#rules).
- When the project uses issues, the body links each issue that the change covers.
- The body lists the tests that prove the behavior and names each check that did not run as NOT RUN.
- The pull request is one logical change.
- For a pull request from a bot, use the [bot rules](references/review-and-merge.md#pull-requests-from-bots).

### 4. Specification axis

Run the [specification axis](references/spec-axis.md). Quote the specification line for each finding. Check that the change fixes the root cause, not only a symptom, and that it is the simplest solution that does the job.

### 5. Standards axis

Run the [standards axis](references/standards.md) and the [engineering standards](references/engineering-standards.md). Link the rule in each finding. Do not copy the rule. When the change affects what users, developers or operators read or do, check the docs. Use the `dk-docs` skill if it is installed.

### 6. Blast radius

Run the [blast radius](references/blast-radius.md) review. Find and prove the one fact that makes the change safe. Start at the diff. Follow callers, contracts and tests only as far as the risk needs.

### 7. Tests

- Each behavior change has a test that fails when the behavior is wrong. Check outputs, state, side effects, errors and edges.
- Each bug fix has a regression test.
- A test that cannot fail is a P2 finding. Examples are a constant compared with itself, a mock that returns its input and a plain getter test.
- At the deep depth, break the code on purpose if you can, and make sure that a test fails.

### 8. Verify

Run [verify-claim](references/verify-claim.md) for each key claim and for the one safety fact. State the level that each claim reached.

- Run the checks of the components that the change affects. Run more only when the real impact needs it. Use a trustworthy result that already exists for the exact head, for example a green required check, before you run the same check again.
- A relevant failing test or check blocks approval, also when it failed before the change. Say which failures the change caused, which it made worse and which are old. Report an unrelated failure separately. It does not block.
- If a relevant check cannot run, find other safe evidence.
- If the confidence stays too low for a decision, give the status INCOMPLETE. If the evidence is sufficient, give the outcome and state the limits.
- Never say that a check passed when it did not run.

Stop when both axes have sufficient evidence and the open questions cannot change the outcome.

## Severity

Give each finding the severity of its most serious credible impact on this change. Name that impact in the finding. If you cannot name an impact for a style, naming or structure point, it is P3. For a correctness or test point, look again before you rate it.

| Severity | Examples | Blocks approval |
| --- | --- | --- |
| P0 | Security hole, data loss, a broken hard limit in the project's `AGENTS.md`, an agent can start a production deploy or a release without the owner's OK | Yes |
| P1 | Wrong behavior, missing acceptance criterion, no test for a behavior change, broken build or failing required check, code that contradicts an Accepted ADR (see [ADR findings](#adr-findings)) | Yes |
| P2 | A defect that is likely to cause a bug or a costly change soon, with a named path: unproven required behavior, a weak test of required behavior, duplicated logic that must change together, wrong or missing docs for a changed behavior, a code smell with a named consequence, two rules that conflict | Yes |
| P3 | Naming, wording, style, a smell with no named consequence, dead code with no effect, a preference | No. It is advisory |

A rule in a reference that names a severity for a case, for example a missing `Observability:` line, wins over these examples. A code smell is P3 by default. Make it P2 only when you name what goes wrong, where and how likely it is. Make it P1 if it causes wrong behavior now.

When two findings have the same root cause, report one finding. Report a relevant defect that was there before the change. A P0 to P2 defect that affects the changed behavior or its verification blocks approval. Report a large unrelated discovery separately. It does not block. Do not turn the review into an audit.

## Confidence

Give each finding one confidence class:

- Verified: you reproduced or showed the problem.
- Strongly supported: credible evidence and a clear way to fail.
- Speculative: the evidence is not sufficient.

Only a verified or strongly supported P0 to P2 finding blocks approval. A speculative finding never blocks. Report it as a question or a risk. Keep what you saw apart from what you deduced.

## ADR findings

Code that contradicts an Accepted ADR is P1. An ADR is Accepted when its `Status:` line says Accepted.

- A P1 ADR finding quotes the ADR line and the code line that it breaks. Without both quotes, write it as a question.
- A newer Accepted ADR that supersedes or amends the old ADR clears the finding for the part that it changes.
- Read each Accepted ADR whose `Affects:` line matches a changed file. For an old ADR with no `Affects:` line, read its title and its Decision section. A missing `Affects:` line is never a finding.

## Outcome

Give one outcome for the exact head, as [review and merge](references/review-and-merge.md) requires:

- APPROVE: the review is sufficiently complete, no P0 to P2 finding blocks, and each required check is green on the reviewed head. P3 findings can stay. List them as advisory.
- REQUEST CHANGES: one or more verified or strongly supported P0 to P2 findings.
- INCOMPLETE: a status, not a third verdict. Give it when uncertainty that matters prevents a decision that you can defend. Say what evidence is missing.

If a required check is pending, wait for the result. If you cannot wait, give INCOMPLETE. To read a review that dkstack v2 wrote, see [v2 terms](references/v2-terms.md).

After REQUEST CHANGES or INCOMPLETE, the author fixes the findings or supplies the evidence, and asks for a new review, as the [fix loop](references/review-and-merge.md#rules) says.

## Output

Give the review in the chat, or to the person who asked for it. Post it as one comment on the pull request only when you have an explicit OK to post.

Use this order:

1. The outcome, the head SHA or what you reviewed, and the depth.
2. A short summary: the number of findings on each axis and the worst finding on each axis.
3. Standards: the findings, most severe first.
4. Specification: the findings, most severe first, or "no specification available".
5. Blast radius: the one safety fact and its level, the confirmed risks and the cleared risks.
6. Tests: what the tests prove and which mutations you tried.
7. Verification: what you ran, the state of each required check and each NOT RUN item with its reason.
8. Advisory: the P3 findings, short.

Start each finding line with its ID: the severity and a number, for example P1-1 or P3-2. The ID can follow a list marker or a heading marker, or start a table row. Each P0 to P2 finding has the confidence, `file:line`, the problem and the rule with a link. It also has the evidence, the impact and a fix, and the steps to reproduce when they help. A P3 finding needs one line.

Keep a clean approval short. Give full evidence for each blocking finding. Send the outcome, and the place of the review, to the person who asked for it.

For a re-review, review the new head. Check each earlier blocking finding again, and check that its root cause is fixed. Run the relevant checks again. State each earlier finding as `- <ID>, <short title>: **fixed**.` or `**open**.`, or as a table row with a Fixed or Open cell. Check the delta, the code it touches and new defects.

## When a piece is missing

Say which fallback you used and why. Keep the output format the same.

- No pull request, no code host, or no OK to post: give the review in the chat. If there is no chat, write it to a file and say where it is. With an OK to post but no access, do the same and say why.
- No base ref: review the uncommitted changes or the given patch. State exactly what you reviewed, for example "uncommitted changes on branch `x` at commit `abc1234`".
- No pull request text yet: in step 3, check the planned title and body and the commit messages. If none exists, write NOT RUN for step 3.
- No automated checks: say so in step 8. Run the project's own checks locally if you can. A local run is level 4, Run, only for the operating system that you ran it on.
- No specification or issue: say so in step 4. Find the intended behavior from the pull request, the tests, the docs and the current behavior. Do not invent a requirement. If the intent decides the outcome and nobody can answer, give INCOMPLETE and state the question.
- You cannot build or run the artifact: each claim reaches level 3, Reasoned, at most.
- You cannot read a project rule: name the source. Do not guess its rules. Use a local copy if one exists, and state its version.

## Subagents

At the light depth, and when the diff is small, do not start subagents. One reader is faster and cheaper, and the steps share one context.

At the deep depth, or for a large diff, do steps 1 to 3 first. Then run steps 4, 5 and 6 at the same time, each in its own subagent, if the client can. Give each subagent a brief that is complete without your context:

- The diff command and the commit list from step 1, or the patch.
- The sources from step 2 that its check needs.
- The reference of its step: [specification axis](references/spec-axis.md), [standards axis](references/standards.md) or [blast radius](references/blast-radius.md), as a path or as full text.
- The [severity](#severity) table, the [confidence](#confidence) classes, the finding format from the [output](#output) section and the evidence levels in [verify-claim](references/verify-claim.md).
- A word limit, for example 400 words, and this line: "Report to me only. Do not post, approve or merge."

Do not give one subagent the findings of another. Start each with this setting. The `dk-delegate` skill maps each tier to a model.

- Specification axis: tier large, effort high.
- Standards axis: tier medium, effort high.
- Blast radius: tier medium, effort high.

A report from a subagent is level 1, Stated. Check each P0 to P2 finding at its `file:line` before you report it. Drop a finding that you cannot locate, and say so. Report a disagreement as your own finding. You own the outcome.

If you cannot start subagents, do the steps one at a time.

## Independent reviewer

When the author starts you as an independent reviewer, work in a separate context and give your own outcome for the exact head SHA. Do not edit the implementation or fix your own findings. On a later round, check the earlier findings and the new diff. Approval of an older head never covers a newer one.

## Self-review

The author uses the same steps on their own change before they open the pull request, and fixes each P0 to P2 finding. A self-review never replaces the review. The author never approves or merges their own pull request. If no independent reviewer is available, say that no authoritative approval is possible.

## Rules

- One finding covers one problem. Make each finding concrete, with a fix.
- An agent's message is not the owner's approval. Check the owner's own words.
- Create a follow-up issue or task only when someone asks for it.
- Merge only with an explicit OK from the owner, and only as the [merge rule](references/review-and-merge.md#rules) says. After you merge, clean your local clone as [after the merge](references/review-and-merge.md#after-the-merge) says.

## Sources

The two axes, the source search order and the smell list come from the [code-review skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md) by Matt Pocock (MIT). The smells come from Martin Fowler, Refactoring, chapter 3. The blast radius, the one safety fact and the evidence levels come from the [blast-radius](https://github.com/cursor/plugins/blob/main/pstack/skills/blast-radius/SKILL.md) and [prove-it-works](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-prove-it-works/SKILL.md) skills in pstack by Lauren Tan (MIT).
