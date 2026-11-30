---
name: review-spec
description: "Use when a review must check if a change does what its issue or specification asked for. One building block of code-review. Finds the specification and reports missing, unasked-for and wrong work."
user-invocable: false
---

# Review the specification

A building block of [code-review](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/code-review/SKILL.md). Use it alone, or as step 4 of code-review. Rate each finding with the [severity table](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/code-review/SKILL.md#severity). Write each finding in the [finding format](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/code-review/SKILL.md#output).

## Specification authoring review

When [write-spec](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/write-spec/SKILL.md) requests review **before owner approval**, check the persisted draft itself, not an implementation diff. Compare the eight mandatory sections with confirmed owner intent and source evidence. Check scope, consistency, measurable acceptance criteria, unique requirement IDs, trace links, domain rules, contracts, adverse cases, technical feasibility and truthful source citations. Require zero open questions and blockers for readiness; confirm version and draft isolation. Report exact findings and a verdict **READY FOR OWNER APPROVAL** or **BLOCKED** with sources. The reviewer must be independent of the author. Never self-review, treat review as owner approval or change a draft to approved. If no independent agent is available, report NOT RUN and BLOCKED. The existing code-review usage below is unchanged.

## Sources

Find the specification in this order:

1. Issue references in the pull request and the commits, for example `Closes #12`.
2. A specification path that the requester gives.
3. A specification file in the project docs that matches the branch or the feature.
4. If you find none, ask the requester. If no specification exists, the specification axis reports "no specification available".

## Findings

Report three types of findings. Quote the specification line for each finding.

- Missing or partial: the specification asks for it, and the change does not do it fully.
- Not asked for: the change does something that the specification does not ask for.
- Wrong: the change does it, but the result looks wrong.

If the issue has no acceptance criteria, write assumed criteria from the issue title, body and linked discussion. Put them in the review. Suggest that the issue gets criteria. See [clarify-intent](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/skills/clarify-intent/SKILL.md). If the intent is not clear enough to decide the verdict, ask the issue author or the owner. Do not approve on a guess.

## Subagents

Do not start subagents for this skill. Reason: this is one building block. code-review runs it in its own subagent. See the [subagent guide](https://raw.githubusercontent.com/daniel-kindl/dkstack/v1/workflow/subagents.md).

## Credit

The source search order comes from the [code-review skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md) by Matt Pocock (MIT).
