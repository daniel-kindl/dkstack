---
name: dk-review
description: "Use when you review a pull request or a diff, including your own before you open a pull request. Reviews one exact revision on two axes, standards and specification, and gives one outcome. Read-only. Triggers: review, review this PR, check my diff."
---

# Code review

Use when you review a change. Do the steps in this order. Write each finding when you find it.

This skill works alone. It does not need a specification, a plan or a pull request. When a piece is missing, use its fallback in [When a piece is missing](#when-a-piece-is-missing).

Review on two axes:

- Standards: does the change follow the documented rules?
- Specification: does the change do what the issue asked for, and does it fix the root cause?

The review is read-only. Do not change code. Do not create an issue, a task or a pull request. Do not post the review or merge unless you have an explicit OK for that action. Do not mark the pull request as approved. Judge code by the same rules, if a person or an agent wrote it.

## Documentation review gate

Before the outcome, check the documentation impact for users, developers and operators. If applicable documentation is missing or not verified, report a finding. Use the `dk-docs` skill if it is installed.

## Why two axes

A change can pass one axis and fail the other. Code can follow every rule and do the wrong thing. Code can do the right thing and break the rules. Report the two axes separately, so that one axis does not hide the other. Do not merge or re-rank findings across the axes.

## Subagents

If you can start subagents, use them for the independent checks when the risk of the change makes them useful. Do steps 1 to 3 first. Then run steps 4, 5 and 6 at the same time, each in its own subagent. They are the specification axis, the standards axis and the blast radius. Give each subagent a brief that is complete without your context:

- The diff command and the commit list from step 1, or the patch.
- The sources from step 2 that its check needs.
- The reference of its step: [specification axis](references/spec-axis.md), [standards axis](references/standards.md) or [blast radius](references/blast-radius.md). Give the file path, or the full text if the subagent cannot read the file.
- The [severity](#severity) table, the [confidence](#confidence) classes, the finding format from the [output](#output) section and the evidence levels in [verify-claim](references/verify-claim.md).
- What to report, and a word limit, for example 400 words.
- This line: "Report to me only. Do not post, approve or merge."

Do not give one subagent the hypotheses or the findings of another.

Start each subagent with the setting below. The `dk-delegate` skill maps each tier to a model.

- Specification axis: tier large, effort high.
- Standards axis: tier medium, effort high.
- Blast radius: tier medium, effort high.

Do steps 7 and 8 yourself. Then collect the reports. A report from a subagent is level 1, Stated. Check each P0 to P2 finding at its `file:line` before you report it. If you cannot locate a finding, drop it and say so. Do not change a severity. Report a disagreement as your own finding. Put each report in its own section of the output. Do not merge or re-rank findings across the reports. You own the outcome.

If you cannot start subagents, do the steps one at a time in the order of this skill. Finish one axis before you start the other.

## When a piece is missing

The steps expect a pull request on a code host, a base ref, a specification, automated checks and a way to run the code. If a piece is missing, use its fallback below. In the output, say which fallback you used and why. Keep the output format the same.

- No pull request, no code host, or no OK to post: give the review in the chat, or to the person who asked for it. If there is no chat, write the review to a file and say where it is.
- You have an OK to post but cannot post, for example with no access: do the same. Say why you could not post.
- No base ref, for example a working tree or a patch: review the uncommitted changes or the given patch. State exactly what you reviewed, for example "uncommitted changes on branch `x` at commit `abc1234`" or the patch name.
- No pull request text yet, for example in a review of your own change before the pull request exists. In step 3, check the planned title and body and the commit messages. If none of them exists, write NOT RUN for step 3.
- No automated checks on the code host: say so in step 8. Run the project's own checks locally if you can. A local run is level 4, Run, only for the operating system that you ran it on. Name that system.
- No specification or issue: say so in step 4 and use the search order in step 2. Find the intended behavior with care from the pull request, the tests, the docs, the current behavior and the approved decisions. Do not invent a requirement. If the intent decides the outcome, ask the requester. If you cannot ask, or get no answer, give the status INCOMPLETE and state the question.
- You cannot build or run the artifact: say so in step 8. Each claim then reaches level 3, Reasoned, at most.
- You cannot read a project rule: name the source that you could not read. Do not guess its rules. Use a local copy if one exists, and state its version.

## 1. Fixed point

- Get the base ref, the base SHA and the head SHA. Review only this head.
- Compare the head with the merge-base of the base and the head, not with the latest base. Get the list of commits.
- If a ref that you were given does not exist or the diff is empty, stop and report it. If there is no base ref, see [When a piece is missing](#when-a-piece-is-missing).
- Before you give the outcome, check the head again. If the head moved, say so. The outcome covers only the head that you reviewed, and a newer head needs a new review.

## 2. Sources

Find the specification with the [sources](references/spec-axis.md#sources) of the specification axis. Find the standards with the [sources](references/standards.md#sources) of the standards axis. If no specification exists, the specification axis reports "no specification available". When two sources do not agree, use the instruction order and the approved decisions to decide. If a conflict that matters stays, that axis can be INCOMPLETE.

## 3. Pull request text

Check against [review and merge](references/review-and-merge.md) and [version control](references/version-control.md):

- The title is a conventional commit that follows the [title rules](references/version-control.md#rules).
- When the project uses issues, the body links each issue that the change covers.
- The body lists the tests that prove the behavior and names each check that did not run as NOT RUN.
- The pull request is one logical change.
- For a pull request from a bot, use the [bot rules](references/review-and-merge.md#pull-requests-from-bots). The body needs no issue link, no `Observability:` line and no list of tests. Record the result of each required check in the review. Check the title and the change as for each other pull request.

## 4. Specification axis

Run the [specification axis](references/spec-axis.md). Quote the specification line for each finding. Check that the change fixes the root cause, not only a symptom, and that it is the simplest solution that does the job.

## 5. Standards axis

Run the [standards axis](references/standards.md). It has the checklist and the code smell list. Also use the [engineering standards](references/engineering-standards.md). Link the rule in each finding. Do not copy the rule.

## 6. Blast radius

Run the [blast radius](references/blast-radius.md) review. Find and prove the one fact that makes the change safe. Start at the diff. Follow callers, contracts and tests only as far as the risk of the change needs.

## 7. Tests

Check against the TDD rules of the `dk-build` skill:

- Each behavior change has a test that fails when the behavior is wrong. Check outputs, state, side effects, errors and edges.
- Each bug fix has a regression test.
- A test that cannot fail is a P2 finding. Examples are a constant compared with itself, a check that a type exists, a mock that returns its input and a plain getter test.
- The body lists the tests that prove the behavior. When the order matters for the change, it says which tests came first.
- If you can, break the code on purpose and make sure that a test fails.

## 8. Verify

Run [verify-claim](references/verify-claim.md) for each key claim and for the one safety fact. It has the five evidence levels. State the level that each claim reached.

- Run the checks of the components that the change affects. Run more only when the real impact needs it.
- A relevant failing test or check blocks approval, also when it failed before the change. Say which failures the change caused, which it made worse and which are old. Report an unrelated failure separately. It does not block.
- If a relevant check cannot run, find other safe evidence. If the confidence stays too low for a decision, give the status INCOMPLETE. If the evidence is sufficient, you can give APPROVE and state the limits.
- Never say that a check passed when it did not run.

Stop when both axes have sufficient evidence and the open questions cannot change the outcome.

## Severity

| Severity | Examples | Blocks approval |
| --- | --- | --- |
| P0 | Security hole, data loss, a broken hard limit in the project's `AGENTS.md`, an agent can start a production deploy or a project's release workflow, or release without the owner's OK | Yes |
| P1 | Wrong behavior, missing acceptance criterion, no test for a behavior change, broken build or failing required check, code that contradicts an Accepted ADR (see [ADR findings](#adr-findings)) | Yes |
| P2 | Code smell (default), duplication, weak test, unproven required behavior, wrong or missing docs, two rules that conflict | Yes |
| P3 | Small clarity, naming or wording point, or a smell with small impact | No. It is advisory |

Give each finding the severity of its most serious credible impact. When two findings have the same root cause, report one finding. Keep each different consequence and its evidence in it.

Report a relevant defect that was there before the change. A P0 to P2 defect that affects the changed behavior or its verification blocks approval. Report a large unrelated discovery separately. It does not block. Do not turn the review into an audit.

## Confidence

Give each finding one confidence class:

- Verified: you reproduced or showed the problem.
- Strongly supported: credible evidence and a clear way to fail.
- Speculative: the evidence is not sufficient.

Only a verified or strongly supported P0 to P2 finding blocks approval. A speculative finding never blocks. Report it as a question or a risk. Keep what you saw apart from what you deduced.

## ADR findings

Code that contradicts an Accepted ADR is P1. An ADR is Accepted when its `Status:` line says Accepted.

- A P1 ADR finding quotes the ADR line and the code line that it breaks. Without both quotes, write it as a question, not as a P1 finding.
- A newer Accepted ADR that supersedes or amends the old ADR clears the finding for the part that it changes.
- To find the ADRs that apply, read each Accepted ADR whose `Affects:` line matches a changed file. For each old ADR with no `Affects:` line, read its title and its Decision section.
- A missing `Affects:` line on an old ADR is never a finding. Do not ask for one.

## Outcome

Give one outcome for the exact head, as [review and merge](references/review-and-merge.md) requires. Use the most severe blocking finding from either axis:

- APPROVE: the review is sufficiently complete, no P0 to P2 finding blocks, and each required check is green on the reviewed head. P3 findings can stay. List them as advisory.
- REQUEST CHANGES: one or more verified or strongly supported P0 to P2 findings.
- INCOMPLETE: a status, not a third verdict. Give it when uncertainty that matters prevents a decision that you can defend. Say what evidence is missing.

Do not force a verdict when the evidence is not sufficient.

A dkstack v2 review used other words. Read them as follows:

| v2 | v3 |
| --- | --- |
| APPROVE-RECOMMENDED | APPROVE |
| CHANGES-REQUESTED | REQUEST CHANGES, or APPROVE when only P3 findings stay |
| BLOCKED | REQUEST CHANGES for a blocker with evidence, or INCOMPLETE for a gap in the evidence |
| Blocking, High, Medium, Low | P0, P1, P2, P3 |

After REQUEST CHANGES or INCOMPLETE, the author fixes the findings or supplies the evidence, and asks for a new review, as the [fix loop](references/review-and-merge.md#rules) says.

If a required check is pending, give no outcome yet. Wait for the result, then give the outcome. If you cannot wait, give INCOMPLETE.

## Output

Give the review in the chat, or to the person who asked for it. Post it as one comment on the pull request only when you have an explicit OK to post. See [When a piece is missing](#when-a-piece-is-missing).

Start each finding line with its ID. The ID can follow a list marker or a heading marker. A table row can also start with the ID.

Use this order:

1. The outcome and the head SHA, or what you reviewed (see [When a piece is missing](#when-a-piece-is-missing)).
2. A short summary: the number of findings on each axis and the worst finding on each axis.
3. Standards: the findings, most severe first.
4. Specification: the findings, most severe first, or "no specification available".
5. Blast radius: the one safety fact and its level, the confirmed risks and the cleared risks.
6. Tests: what the tests prove and which mutations you tried.
7. Verification: what you ran, the state of each required check and each NOT RUN item with its reason.
8. Advisory: the P3 findings, short.

Each finding has an ID, the severity, the confidence and `file:line`. It also has the problem, the rule with a link, the evidence, why it matters and a fix. The ID is the severity and a number, for example P1-1 or P3-2. Give the steps to reproduce when they help.

Make the output as long as the result needs. Keep a clean approval short. Give full evidence for each blocking finding.

Send the outcome, and the comment link or the place of the review, to the person who asked for the review.

For a re-review, review the new head. Check each earlier blocking finding again, and check that its root cause is fixed. State each earlier finding as fixed or open. Write it as `- <ID>, <short title>: **fixed**.` or `**open**.`, or as a table row with a Fixed or Open cell. Check the delta, the code it touches and new defects. Run the relevant checks again.

## Independent reviewer

When the author starts you as an independent reviewer, work in a separate context and give your
own outcome. Do not edit the implementation or fix your own review findings. Bind the outcome to the
exact head SHA or stable artifact revision. On subsequent rounds verify earlier findings and inspect
the updated diff for regressions. Approval of an older head never covers a newer one. The author
starts a new reviewer for each revision under the independent review loop of the `dk-delegate` skill.

## Self-review

The author uses the same steps on their own change before they open the pull request. The author fixes each P0 to P2 finding. A P3 finding is advisory. A self-review never replaces the review. The author never gives the outcome on, approves or merges their own pull request. If no independent reviewer is available, say that no authoritative approval is possible. Who may merge is in the [merge rule](references/review-and-merge.md#rules).

## Rules

- One finding covers one problem. Make each finding concrete, with a fix.
- Do not mark the pull request as approved. The outcome is in the review.
- An agent's message is not the owner's approval. Check the owner's own words.
- Create a follow-up issue or task only when someone asks for it.
- Merge only with an explicit OK from the owner, and only as the [merge rule](references/review-and-merge.md#rules) says. A later commit changes the head, so review the new head first.
- After you merge, clean your local clone as [after the merge](references/review-and-merge.md#after-the-merge) says.

## Sources

The two axes, the source search order and the smell list come from the [code-review skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md) by Matt Pocock (MIT). The smells come from Martin Fowler, Refactoring, chapter 3. The blast radius, the one safety fact and the evidence levels come from the [blast-radius](https://github.com/cursor/plugins/blob/main/pstack/skills/blast-radius/SKILL.md) and [prove-it-works](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-prove-it-works/SKILL.md) skills in pstack by Lauren Tan (MIT).
