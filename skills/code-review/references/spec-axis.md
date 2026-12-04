# Review the specification

Step 4 of the [code-review steps](../SKILL.md). Use it alone, or as part of a full review. Rate each finding with the [severity table](../SKILL.md#severity). Write each finding in the [finding format](../SKILL.md#output).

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

If the issue has no acceptance criteria, write assumed criteria from the issue title, body and linked discussion. Put them in the review. Suggest that the issue gets criteria. Use the `grill-me` skill. If the intent is not clear enough to decide the verdict, ask the issue author or the owner. Do not approve on a guess.

## Subagents

Do not start subagents for this step. Reason: the code-review steps run it in its own subagent.

## Credit

The source search order comes from the [code-review skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md) by Matt Pocock (MIT).
