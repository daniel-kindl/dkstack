# ADR 0011: The skills deliver in thin vertical slices

- Status: Proposed
- Affects: skills/dk-plan/SKILL.md, skills/dk-deliver/SKILL.md, skills/dk-build/SKILL.md, skills/dk-spec/**, skills/dk-architect/SKILL.md, skills/dk-review/SKILL.md, skills/dk-delegate/SKILL.md, references/verification.md, README.md, sample-AGENTS.md
- Date: 2026-12-18
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session

## Context

`dk-plan` already asked for increments that work from end to end. The other skills did not say how to cut and order the work. In a baseline run, agents with the v3.5.0 skills often planned layers, for example a test suite alone. They split a one-line fix into several units. They asked for a review of each unit. The `dk-spec` examples showed a layered sequence: storage model first, then operations, then import.

On 2026-12-18 the owner asked for skills that think in capabilities, build in vertical slices and verify observable behavior. The change must add no new layer of process.

## Decision

1. A slice is one capability that works from end to end and that you can verify alone. `dk-plan` holds the full rule.
2. `dk-deliver` builds a request with more than one capability slice by slice. A slice needs no branch, pull request, review or approval of its own. The oracle commit stays before the code of each slice at normal and high risk. The authority list, the done states and the review loop do not change.
3. `dk-build` adds no structure that the current behavior does not use. A production path that ends at a stub or a mock is not done.
4. The shared `verification.md` says that a mock of a boundary proves only one side of it.
5. `dk-spec`, `dk-architect`, `dk-review` and `dk-delegate` get one short rule each. Vertical delivery needs no particular code layout.
6. No new skill, document, registry, state or approval gate. The oracle rules, the severities and the done states do not change.

## Options

1. A new `dk-slice` skill. Rejected: it adds a step and repeats what `dk-plan` owns.
2. A shared reference in each skill. Rejected: a copy in each skill costs tokens in each run.
3. The decision above.

## Consequences

- The term "increment" becomes "slice" in `dk-plan`, `README.md` and `sample-AGENTS.md`.
- A refactor, a migration or other work with no new user capability uses the smallest step that keeps the system working. The skills do not ask for an invented user story.

## Measurements

The owner's session on 2026-12-18 ran a small blind comparison and added no eval harness. Sonnet planned 13 scenarios twice with the v3.5.0 text and twice with the new text of six skills. Codex judged the four plans of each scenario without the labels. The pull request has the numbers. The sample is small, and one model judged it.
