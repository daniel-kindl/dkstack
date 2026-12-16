# ADR 0005: dk-deliver owns a task until it is ready to merge

- Status: Proposed
- Affects: skills/dk-deliver/**, skills/dk/SKILL.md, skills/dk-build/SKILL.md, skills/dk-pr/SKILL.md, skills/dk-delegate/SKILL.md, skills/dk-debug/SKILL.md, sample-AGENTS.md, scripts/check-catalog.mjs
- Date: 2026-12-11
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session
- Amends: [ADR 0003](0003-v3-skill-catalog.md), [ADR 0004](0004-proportional-rigor.md)

## Context

On 2026-12-11 the owner asked for a skill that owns an engineering task from the request to a verified, independently reviewed result. The owner gave the OK to implement it. The owner wants to give the intent and get back a finished result or a real blocker.

Before this decision, a request such as "fix this" allowed only local file changes (ADR 0004). Each commit, push and pull request needed a separate OK (ADR 0003). In the baseline run of the new case `deliver-local`, the agent fixed the bug correctly in 3 of 3 runs. In each run it stopped before the commit and asked whether to commit, push or open a pull request.

## Decision

- dkstack adds the skill `dk-deliver`. The catalog has 18 skills.
- A request for delivery is the explicit OK for each action in the authority list of `dk-deliver`. The list has commits to a task branch and a merge of the target branch into it. For GitHub delivery only, it also has a push of the task branch, its pull request and replies to its review comments.
- `dk` sends a request for a finished change to `dk-deliver` when it is installed. A question, an analysis, a review, `dk build` and a request with a limit such as "do not commit" keep their route.
- GitHub delivery needs a clear target remote on a GitHub host, an authenticated `gh` and push permission. Each other case is local delivery with no push.
- `dk-deliver` reports one state: READY_TO_MERGE, LOCAL_COMPLETE, AWAITING_REVIEW or BLOCKED. Each state is a set of facts about the final head SHA.

These parts do not change:

- The hard limits. `dk-deliver` never merges, never force-pushes and never pushes to the default branch. The owner asked for rebase and `--force-with-lease` on the task branch. The hard limit "Do not force-push" and the rule "merge `main` into the branch" stay. A squash merge makes a rebase unnecessary.
- An agent cannot approve its own change. Each delivery gets an independent review of the exact head, or ends in AWAITING_REVIEW.
- Each skill works alone. Without `dk-deliver`, `dk` routes as before.

## Options

### Option A: a stronger `dk` with no new skill

- Good: no new skill.
- Bad: `dk` is a router with no subagents. The delivery loop and its states would make it a second build skill.

### Option B: a new skill that orchestrates the existing skills (chosen)

- Good: `dk-build`, `dk-review`, `dk-delegate` and `dk-pr` keep their procedures. `dk-deliver` adds only the authority, the loop bounds, the remote rules and the states.
- Bad: "fix this" through `dk` now commits, and on GitHub it pushes and opens a pull request.

## Consequences

- A consumer that installs `dk-deliver` gets commits and pull requests from a request such as `/dk fix this`. The changelog has a consumer action. The release needs the bump `major`, or the owner decides that the new behavior is opt-in because the skill must be installed.
- A client with no subagents cannot give an independent review. Such a delivery ends in AWAITING_REVIEW.
- A client that cannot wait for events ends in BLOCKED while a required check is pending. The person continues the delivery with a new request.

## Measurements

See the section `delivery-2026-12-11` of `evals/README.md` at the tag `v3.3.0`. The evals were removed after v3.3.0.
