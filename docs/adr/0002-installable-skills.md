# ADR 0002: dkstack is a set of installable skills

- Status: Accepted
- Affects: skills/**, README.md, AGENTS.md, sample-AGENTS.md, scripts/**, .github/workflows/**
- Date: 2026-12-04
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session
- Supersedes: [ADR 0001](0001-how-consumers-follow-versions.md)
- Amended by: [ADR 0003](0003-v3-skill-catalog.md)

## Context

Version 1 of dkstack was a set of rules and skills. Agents read them online from the `v1` branch. The rules had 108 pages and the repository had 40 skills.

Facts that led to this decision:

- The skills linked the rule pages with raw URLs on `v1`. An installed skill still needed the network.
- The links made one connected graph. An offline bundle of any one skill held the full repository: 168 files and about 86,000 words.
- Each merge to `main` reached every consumer. The checks and the owner rules grew to guard that risk. The owner found this ceremony too heavy.
- The owner used only a few skills every day: write-spec, plan-work, tdd-loop, code-review and write-pr.

The owner decided in a chat session on 2026-12-04. His words were "I think I want dkstack to be only skills, not some all-in-one wiki" and "i want the skills to be managed by npx skills command". He also chose this workflow: "Grill me - spec - plan - implement - review - docs - pr".

## Decision

dkstack is a set of skills that a project installs with the skills CLI. There are no rule pages outside the skills.

- The skills are `dk-grill`, `dk-spec`, `dk-plan`, `dk-build`, `dk-review`, `dk-docs` and `dk-pr`, in the order of the workflow. Two skills support them: `dk-plain` and `dk-delegate`.
- `dk-setup` sets up a project once. It writes `AGENTS.md`, and it applies the labels and the GitHub settings with the owner's OK. The owner asked for this skill to do the labels and the repository settings.
- Each skill name starts with `dk-`. The skills CLI installs a skill in a folder with the skill name, so a skill with the same name from another source overwrites it. The owner chose the prefix.
- Each skill works alone. The workflow is an order, not a gate. A skill uses the output of an earlier step when it exists, and continues without it. The owner asked for this, so that a project is not locked into one workflow.
- Each skill folder is complete. A file in a skill links only to its own folder or to a site outside dkstack. A skill names another skill in text.
- When two skills need the same reference, each skill has a copy. `check-skills` makes sure that the copies are the same.
- The hard limits are in `sample-AGENTS.md`. A project copies them into its own `AGENTS.md`, so the agent always reads them.
- A project installs with `npx skills add daniel-kindl/dkstack`, pins a release with a tag in a tree URL, and updates with `npx skills update`.
- The `v1` branch is frozen. The release workflow does not move it. A release makes a `vX.Y.Z` tag. A breaking change needs the bump `major`, which only the owner selects.
- The evaluation manifests, the offline bundle builder and the checks for removed content are removed. The coverage gate of 95% of lines and 90% of branches stays. The Agent Skills reference check stays, so that other agents can use the skills.

## Options

### Option A: keep version 1

- Good: no work.
- Bad: the ceremony, the size and the online reads stay.

### Option B: a Claude Code plugin

- Good: the plugin updates itself.
- Bad: other agents need another install path. The owner chose the skills CLI.

### Option C: skills installed with the skills CLI (chosen)

- Good: each skill works offline. One install path for many agents.
- Good: a merge to `main` reaches a project only when the project installs or updates.
- Bad: a copy of a shared reference can drift. The check stops that.
- Bad: installed skills do not update by themselves.

## Consequences

- The rule pages, 31 skills and the triage skill are removed from `main`. They stay readable on `v1`.
- A project that points to `v1` keeps working, with no more changes.
- The repository has about 27,000 words of skill text, with the copies.
- The release environment approval stays, because the secrets of the release app are in that environment.

## Migration

For a project that follows `v1`:

1. Run `npx skills add daniel-kindl/dkstack` in the project.
2. Use the `dk-setup` skill. It does the steps below.
3. Replace the dkstack line in the project's `AGENTS.md` with the content of `sample-AGENTS.md`.
4. Keep the project facts and the project exceptions in `AGENTS.md`.
5. Remove the raw URLs to the `v1` branch from the project.
6. Find the copies of the dkstack `v1` scripts and the CI steps that run them or clone the `v1` branch.
7. For each copy, the owner keeps it as a project script, replaces it, or removes it.
8. Remove a copy only with the owner's OK. A removed copy removes a quality gate, because the skills do not ship a replacement.
