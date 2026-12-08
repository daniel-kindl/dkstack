# ADR 0003: dkstack v3 has 17 skills and adaptive defaults

- Status: Accepted
- Affects: skills/**, README.md, AGENTS.md, sample-AGENTS.md, CONTRIBUTING.md, scripts/**
- Date: 2026-12-08
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session
- Amends: [ADR 0002](0002-installable-skills.md)

## Context

ADR 0002 made dkstack a set of 10 installable skills. The owner then did research for a version 3 in issues #434 to #459. On 2026-12-07 the owner approved the consolidated v3 specification in issue #460. The owner also approved the compatibility decisions C1 to C8 in issue #459, with no change.

Facts that led to this decision:

- ADR 0002 names each skill and requires the prefix `dk-` on each skill name.
- The v2 skills have strict defaults. `dk-build` always writes the test first and does not use subagents. `dk-review` blocks on a low finding and posts a comment by default. `dk-plain` applies ASD-STE100 to all text.
- `dk-delegate` is not user-invocable, and it maps clients to fixed models. These maps become out of date.
- `dk-setup` changes GitHub settings and ends with a commit and a pull request.
- The research found 17 skill names. An earlier count of 18 was an arithmetic mistake (#458).

On 2026-12-08 the owner gave the OK in a chat session to implement v3 on a `v3` branch.

## Decision

dkstack v3 has these 17 skills. Each skill works alone, offline, with no runtime or service.

| Role | Skills |
| --- | --- |
| Unified interface | `dk` |
| Engineering | `dk-audit`, `dk-debug`, `dk-architect`, `dk-simplify`, `dk-harden`, `dk-optimize` |
| Workflow | `dk-grill`, `dk-spec`, `dk-plan`, `dk-build`, `dk-review`, `dk-docs`, `dk-pr` |
| Supporting | `dk-delegate`, `dk-plain` |
| Initialization | `dk-init` |

This ADR changes these parts of ADR 0002 and adds these decisions:

- The catalog above replaces the list of skills in ADR 0002.
- `dk-init` replaces `dk-setup`. v3 has no `dk-setup` alias. `dk-init` finds a v2 setup and explains the migration (C2).
- The skill `dk` is the only exception to the `dk-` prefix. It routes a request to a skill through the native skill discovery of the client. Each other skill name keeps the prefix.
- A client that supports slash commands can show `/dk`. dkstack does not promise `/dk` on other clients (C4).
- The defaults are adaptive. Test first is the default for testable behavior. The writing rules are a default. A stricter rule of a project stays, unless the owner of that project changes it (C3).
- `dk-review` gives `APPROVE` or `REQUEST CHANGES`. `INCOMPLETE` is a status when the evidence is not sufficient. It is not a third verdict.
- An external action or a destructive change needs an explicit OK for that action (C5, C6, S-23). Examples are a push, a pull request, a merge, a release and a production deploy. Other examples are a published review, a published comment and a GitHub settings change. The `dk-pr` skill never merges a pull request.
- An approved design, spec or plan does not give the OK to implement it.
- The workflow is not mandatory. A user can use each skill alone, in any order, or in a chain with other skills. The owner decided this on 2026-12-08.

These parts of ADR 0002 do not change:

- Each skill folder is complete. A shared reference has a copy in each skill, and `check-skills` makes sure that the copies are the same.
- The install path is `npx skills add daniel-kindl/dkstack`. A tag pins a release.
- One version applies to all skills. A breaking change needs the bump `major`, and only the owner releases.
- The `v1` branch stays frozen.

## Options

### Option A: keep v2

- Good: no work.
- Bad: the strict defaults, the old model maps and the automatic pull request step stay.

### Option B: change ADR 0002 in place

- Good: one ADR holds the full decision.
- Bad: the history of an Accepted decision is lost (C8).

### Option C: a new ADR that amends ADR 0002 (chosen)

- Good: the v2 decision and its migration notes stay readable.
- Bad: a reader must read two ADRs to know the full decision.

## Consequences

- v3 is a breaking change. Its release needs the bump `major`.
- The v3 work goes into the `v3` branch. `main` stays v2 until the owner merges `v3`.
- A project that installed v2 keeps its rules, its labels and its rulesets (C5).
- A user who changed an installed skill keeps a copy of the change before an update (C7). The skills CLI does the update, and dkstack cannot stop it from replacing a changed file.

## Migration

For a project that uses v2:

1. If you changed an installed dkstack skill, commit or copy the change first. An update replaces the skill files.
2. Install the v3 skills with `npx skills add daniel-kindl/dkstack --skill '*'`, or with `npx skills update --discover --prune`. A plain `npx skills update` does not install the new skills.
3. Use the `dk-init` skill. It finds the v2 setup and shows the changes before it applies them.
4. Keep the project facts and the project rules in `AGENTS.md`.
5. With the owner's OK, remove the `dk-setup` skill with `npx skills remove dk-setup`, if it is still installed. Add `-g` for a global installation.

The migration from `v1` in ADR 0002 stays valid, with one change: in step 2, use the `dk-init` skill in place of `dk-setup`.
