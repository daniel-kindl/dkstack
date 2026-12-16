# ADR 0007: dk-write replaces dk-plain

Note: the `evals/` folder and the eval scripts were removed after the tag `v3.3.0`. The eval paths in this record refer to that tag.

- Status: Proposed
- Affects: skills/dk-write/**, skills/dk-plain/**, sample-AGENTS.md, AGENTS.md, evals/writing/**
- Date: 2026-12-11
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session
- Amends: [ADR 0006](0006-short-skills.md)

## Context

`dk-plain` taught ASD-STE100 for all text. On the writing holdout, the judges did not prefer its text over text with no guidance. With no guidance, a judge found about 2.2 claims in each text that the request does not support. This judge is a rough signal.

## Decision

- The `dk-write` skill replaces `dk-plain`. It tells the agent to write for one reader, lead with the point, keep each risk and cut the rest. It also has rules to edit, shorten and review a text, and to keep a good text unchanged.
- The strict ASD-STE100 profile stays as `references/ste100.md`. An agent uses it only when a project rule requires ASD-STE100. dkstack requires it in `AGENTS.md`.
- `sample-AGENTS.md` gets a short `## Writing` section that is always on. A project gets the main effect without the skill.
- The skill does not ask for a second edit pass on a draft.

## Options

1. Keep `dk-plain`. Rejected: the judges preferred `dk-write` over it, and `dk-plain` did not beat no guidance.
2. Only the always-on section. Rejected: the skill also covers edit, review and voice tasks, and it costs nothing until it loads.
3. A skill with a second edit pass. Rejected: it cost 2 to 3 times more and was worse on Haiku.
4. A skill from another project. Rejected: none was significant on Haiku, and they do not keep the dkstack rules. In a test after the holdout, the judges preferred `dk-write` over the two edit skills. `ashwin` and `dk-write` were equal.
5. `dk-write` and the always-on section, the decision.

## Consequences

- Breaking: a project that names `dk-plain` must change to `dk-write`.
- dkstack text still follows ASD-STE100, through the strict profile.
- The rules for user-facing copy in `dk-plain` are removed. No case covered them.

## Measurements

See `evals/writing/README.md`. The holdout decision rule was committed before the run. The safety rule failed with the first scorer. Most of the failure was a scorer bug on one good-text task. The fix came after the run, and the README reports both results. With the fix, the always-on text still misses the safety limit on Sonnet with tools.
