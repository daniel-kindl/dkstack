# ADR 0006: Short skills with only the rules that change behavior

Note: the `evals/` folder and the eval scripts were removed after the tag `v3.3.0`. The eval paths in this record refer to that tag.

- Status: Proposed
- Affects: skills/**, references/**, AGENTS.md, CONTRIBUTING.md
- Date: 2026-12-11
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session
- Amends: [ADR 0003](0003-v3-skill-catalog.md), [ADR 0004](0004-proportional-rigor.md)

## Context

Mission 01 in `evals/EXPERIMENTS.md` found that the skill arms cost 1.7 to 2.2 times the arm with no skill. The `SKILL.md` text alone was as good as the full skill with its references. Most of the text taught engineering practice that a current model already knows.

## Decision

- Each `SKILL.md` keeps only the rules that change what an agent does. These are permission and authority, safety and the evidence for a claim. They also include independent review, the done states and the output that tools read.
- Generic engineering advice, long checklists, examples and the `## Subagents` sections are removed.
- Fourteen skills have no references. Eleven of them lost theirs in this change. `dk-deliver` keeps `github.md`, which only GitHub delivery reads. `dk-init`, `dk-plain` and `dk-spec` keep theirs.
- The root `references/engineering-standards.md` and each skill copy of it are removed. The check of shared copies stays for a later shared file.

## Options

1. Keep the v3.1.0 text. Rejected: it costs more and no case shows that the removed text helps.
2. Keep `SKILL.md` and remove only the references. Rejected: `SKILL.md` alone was still about 35000 tokens.
3. Short contracts, the decision. Two independent reviews looked for removed authority, safety and evidence rules. Each HIGH gap that they found is back. Consequences lists the behaviors that were removed on purpose.

## Consequences

These parts of earlier decisions change. The owner decides each one:

- ADR 0003: "A shared reference has a copy in each skill." No skill now has a shared copy.
- ADR 0004: the shared `engineering-standards.md` that defines the levels is removed. Only `dk` and `dk-deliver` set a risk level.
- ADR 0004: `dk-review` no longer names the depths light, standard and deep. It says when to use more or less depth. The v2 term table is removed.
- The skills no longer give a tier and an effort for each subagent. `dk-delegate` still maps a tier when a skill names one.

These behaviors were removed, and no case covers them:

- The review rules for bot pull requests, except authorship, and the v2 terms.
- The subagent brief of each skill, and the `Observability:` line.
- The audience workflows of `dk-docs`, and the logging and test-design references of `dk-build`.
- The check of a plan against the issue, the commits and the check results, and its docs impact assessment.
- In `dk-review`, the ADR quote rule and `--match-head-commit` for a merge.
- In `dk-spec`, the rules for a failed snapshot and for work that waits on a new approval.
- In `dk-build`, the detailed visual verification steps.

## Measurements

See Mission 02 in `evals/EXPERIMENTS.md`.
