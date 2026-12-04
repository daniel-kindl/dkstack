# Review the blast radius

Step 6 of the [code-review steps](../SKILL.md). Use it alone, or as part of a full review. Rate each confirmed risk with the [severity table](../SKILL.md#severity). Grade the safety fact with [verify-claim](verify-claim.md).

## Steps

Look past the diff for what the change can break where a text search does not show it:

- Callers and other consumers of a changed function, type or API.
- Data formats, stored data and messages that other code or other programs read.
- Configuration, feature flags and the order in which code runs.
- The source and the pinned version of a library that the change calls.

Find the one fact that makes the change safe. Usually one fact decides if the change is safe. Prove that fact.

Report confirmed risks and cleared risks separately. For each risk, give how it breaks, the `file:line`, how likely it is and how bad it is. Cite real code. Do not report a caller or an API that you did not find in the code. If a search finds nothing, report that as a result.

## Subagents

Do not start subagents for this step. Reason: the code-review steps run it in its own subagent.

## Credit

The blast radius and the one safety fact come from the [blast-radius](https://github.com/cursor/plugins/blob/main/pstack/skills/blast-radius/SKILL.md) skill in pstack by Lauren Tan (MIT).
