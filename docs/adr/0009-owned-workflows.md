# ADR 0009: Skills are owned workflows

- Status: Proposed
- Affects: skills/**, references/**, README.md, CONTRIBUTING.md, AGENTS.md
- Date: 2026-12-16
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session
- Amends: [ADR 0006](0006-short-skills.md)

## Context

ADR 0006 cut the skills to short contracts. Most skills became lists of rules: a mode, permissions, checks and a report. After an agent read a skill, it could still miss the order of the work. It could also miss what to do when a step fails, and when the work is done. Several skills repeated the same permission text.

On 2026-12-16 the owner asked for a new principle: prescribe the workflow, protect the invariants, trust the implementation.

## Decision

1. Each skill states what it owns. Then it gives its workflow with the decision points, the failure paths and the done condition.
2. A rule stays only when a capable agent would act differently because of it. Generic engineering advice is deleted, not moved to a reference.
3. The catalog keeps its 21 skills. An independent review found a distinct responsibility for each skill. Pairs that could merge, for example `dk-audit` and `dk-harden`, have different permissions.
4. The authority lists, the done states, the review outcomes, the severities and the oracle rules do not change.
5. A long procedure that only some runs need moves to a reference in the same skill. An example is the migration procedure of `dk-init`.

## Options

1. Keep the contracts of ADR 0006. Rejected: they did not show the workflow.
2. Merge skills to fewer, larger skills. Rejected: each merge breaks explicit invocations and mixes read-only and write paths.
3. The decision above.

## Consequences

- Skill bodies and descriptions changed text. The skill names and the installation do not change.
- `CONTRIBUTING.md` has the test for each sentence, so later changes do not add generic advice again.
