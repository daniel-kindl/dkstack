# Verify a claim

A building block of the `dk-build`, `dk-deliver`, `dk-review` and `dk-pr` skills. Use it before you report a claim as true.

## Steps

Check the real artifact. A self-report, a summary or "it compiles" is not proof.

- Run the project's check script if you can.
- Read the state of each required check on the exact head SHA.
- If a check fails, read the log. Show with evidence if the change caused it or if it is a flake. A cancelled latest run of a required check blocks the merge until it runs again.
- If you cannot run a check, write NOT RUN, the reason and what covers it instead, for example a CI job and its run.

For each key claim, and for the one safety fact, go as far down this list as is practical. State the level that the claim reached.

1. Stated: someone says that it is true. This alone is not proof.
2. Located: a real `file:line` shows it.
3. Reasoned: you follow the failure path step by step and show that it cannot happen.
4. Run: a test or script runs the real code and fails if the claim is wrong.
5. Reproduced: you reproduce it in the running application.

A required behavior below level 4 is unproven. Mark it unproven. It is a P2 finding until a test or CI proves it, unless other evidence strongly supports it. Then state the limit.

## Subagents

Do not start subagents for this check. Reason: the proof must be your own. A report from a subagent is only level 1, Stated.

## Credit

The evidence levels come from the [prove-it-works](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-prove-it-works/SKILL.md) skill in pstack by Lauren Tan (MIT).
