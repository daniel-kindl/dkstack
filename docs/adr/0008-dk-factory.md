# ADR 0008: Verification environment and protected oracles

Note: the `evals/` folder and the eval scripts were removed after the tag `v3.3.0`. The eval paths in this record refer to that tag.

- Status: Proposed
- Affects: skills/dk-factory/**, skills/dk-build/**, skills/dk-review/**, skills/dk-deliver/**, skills/dk-debug/**, skills/dk-plan/**, skills/dk-spec/**, skills/dk/**, skills/dk-init/**, references/verification.md, sample-AGENTS.md
- Date: 2026-12-16
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session
- Amends: [ADR 0003](0003-v3-skill-catalog.md), [ADR 0006](0006-short-skills.md)

## Context

The skills told agents to write a focused test first. An agent could pass every test and still ship a broken feature. The tests did not exercise the real entry point, a UI or a sequence of actions. An agent could also make a check pass when it changed the check. No skill set up the commands that let an agent run and verify an unfamiliar project. Each agent found them again.

## Decision

1. Add one skill, `dk-factory`. It finds the existing commands first and closes only the gaps with a clear gain. It proves each command and each new check. It writes a `## Verification` section in `AGENTS.md`. A second run with no gap changes nothing. The section is plain Markdown, so a person without dkstack can use it.
2. Prove behavior at the boundary where a user or a caller observes it. Keep red, green, refactor. Unit tests stay for fast and precise feedback. The technique follows the behavior and the risk: property, state-machine, end-to-end, contract, fuzz, mutation or a model checker. There is no pyramid and no coverage quota.
3. The oracle is the evidence that decides correctness. It includes the files that select or run the checks. For normal and high risk, `dk-deliver` commits it before the implementation when commits are allowed. The implementer does not change or remove its existing expectations. New tests are allowed. A reviewer diffs the oracle paths from the base commit. The reviewer runs the trusted oracle on the head in a clean worktree. The reviewer runs the new tests on the base code.
4. One shared reference, `verification.md`, holds the details. Three skills have a copy. The `SKILL.md` files keep only the rules that change behavior.

## Options

1. Several new skills, for example one for tests, one for the oracle and one for UI. Rejected: more routing and overlap for the same rules.
2. A generated, client-specific verification skill in each project. Rejected: it ties the result to one client. `AGENTS.md` is read by each client and by people.
3. A sandbox, a permission engine or a custom CLI to enforce the oracle. Rejected: high cost, and not portable. Git and the code host are enough to find a manipulation.
4. The decision above.

## Consequences

- Git finds a manipulation of the oracle. It does not prevent it. Only the code host enforces it. Examples are a protected branch, required reviews, code owners and a CI job that runs the oracle from the base branch. Skills recommend these and never change them.
- A review of a normal or high-risk change runs more commands. A trivial change gets no new step.
- `dk-init` writes test commands once. When `AGENTS.md` has a `## Verification` section, they go there.

## Measurements

Mission 05 in `evals/EXPERIMENTS.md`. The holdout cases of the hard suite and the delivery cases show no regression. No case shows a gain, because the current models pass the new verification cases with no skill. The development case `verify-bare` regressed, because agents copied a concrete command from the map template. A changed template gave 4 of 6 in one sample. `dk-factory` converged on this repository in one test.
