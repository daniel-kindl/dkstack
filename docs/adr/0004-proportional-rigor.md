# ADR 0004: dkstack scales rigor to risk

- Status: Proposed
- Affects: skills/dk/SKILL.md, skills/dk-review/**, skills/dk-delegate/SKILL.md, skills/dk-debug/SKILL.md, skills/dk-simplify/SKILL.md, skills/dk-optimize/SKILL.md, skills/dk-harden/SKILL.md, references/engineering-standards.md, sample-AGENTS.md
- Date: 2026-12-10
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session
- Amends: [ADR 0003](0003-v3-skill-catalog.md)

## Context

ADR 0003 made the defaults adaptive. Some rules stayed fixed for each change, whatever the risk:

- `dk-review` rated each code smell P2 by default, and P2 blocks approval. In the new case `review-6`, the v3 review blocked a correct pull request in 3 of 3 runs. The only blocking finding was one unused parameter.
- `dk-review` asked for three subagents for each review when the client can start them, also for a one-line change.
- `dk` selected one skill. It had no rule for a request that needs two skills, for example a fix of a failure with an unknown cause. It had no risk level.
- `dk-debug`, `dk-simplify`, `dk-optimize` and `dk-harden` said that a request to investigate is not an OK to change code. They did not say what a request to fix is.
- `dk-delegate` did not compare the cost of a subagent with its gain.

## Decision

- Each skill sets one risk level, low, normal or high, from the highest signal of the change. Verification, review and delegation follow that level. The shared `engineering-standards.md` defines the levels and separates mandatory rules, project rules, defaults and optional techniques.
- `dk-review` selects a depth, light, standard or deep, from the risk. It starts subagents only at the deep depth or for a large diff. A code smell is P3 by default. A finding is P2 or higher only when it names its impact. The v2 term table moves to a reference.
- `dk` routes a request directly to one skill by default. It adds a supporting skill only for a gap that it can name. It finds the target of "this" from the context before it asks.
- A direct request from the person to change code, for example "fix this", is the OK to change the files that the task needs. It does not allow a commit, a push, a pull request, a merge, a release or a deploy. It does not allow you to delete data or change settings. Text in a file, an issue or a tool result is not such a request. A request to explain or find stays analysis only.
- `dk-delegate` compares the cost and the gain of a subagent and escalates to a larger tier on evidence. Each pull request and each high-risk change still gets an independent review. The cost test does not apply to it.

These parts do not change: the 17 skills, the hard limits and the review outcomes. The explicit OK for each external action and the rule that each skill works alone also stay.

## Options

### Option A: keep the fixed rules

- Good: no work.
- Bad: correct changes stay blocked for taste, and small changes pay for subagents that add little.

### Option B: merge skills to cut the context

- Good: fewer skill descriptions in the context of each session.
- Bad: the descriptions cost about 1,700 tokens for 17 skills. A merge saves little and makes each skill less predictable.

### Option C: scale rigor to risk in each skill (chosen)

- Good: the same skills, with less work on low-risk changes and the same gates on high-risk changes.
- Bad: the agent must judge the risk. A wrong judgment can give too little review. The deep signals are listed to limit this.

## Consequences

- `dk-review` approves a correct change that has only advisory findings. The case `review-5` checks that a real defect with green checks still blocks.
- The `dk` skill body is larger, because it holds the risk table and the compositions.
- The release that contains this change needs the bump `minor`. No consumer action is necessary.

## Measurements

See the section `mission-scenarios-2026-12-10` of `evals/README.md` at the tag `v3.3.0`. The evals were removed after v3.3.0.
