# ADR 0013: A skill ends with no open question

- Status: Accepted
- Affects: skills/clarify-idea/**, skills/write-spec/**, skills/plan-slices/**, skills/choose-architecture/**, skills/audit-codebase/**, skills/build-change/**, skills/debug-failure/**, skills/simplify-code/**, skills/optimize-performance/**, skills/fix-risks/**, skills/set-up-checks/**, skills/design-ui/**, skills/review-ui/**, skills/review-change/**, skills/update-docs/**, skills/write-clearly/**, skills/write-pr/**, skills/pick-skill/**, skills/deliver-change/**, skills/delegate-work/**, skills/set-up-dkstack/**, skills/teach-me/**
- Date: 2027-01-01
- Deciders: Daniel Kindl (owner)
- Author: an agent, at the owner's request in a chat session

## Context

The skills that decide before a build gave their open questions as a part of the result. The next skill then started from a result that was not complete. In one real specification, the owner saw three choices of the agent only after a question about them.

## Decision

1. Each question ends as a fact, a decision, an assumption that is easy to reverse, or out of scope.
2. The skill asks before it hands over the result, each question with a recommendation.
3. When only a person can answer and no answer comes, the skill reports that the work is blocked. This is a stop, not a result.
4. An audit reports a suspicion that it could not test as a gap, with the check that closes it.
5. The skills that build, fix and design follow the same rule. What they could not prove has the next test or check.
6. `check-spec.mjs` accepts an open question only in a BLOCKED specification.

## Options

1. Keep a list of open questions in the result. Rejected by the owner.
2. Let the agent answer each open question itself. Rejected: an agent must not invent a decision of the person.
3. The decision above.

## Consequences

- The person gets more questions before the result, and none after it.
- An unattended run can stop earlier.
- The check finds only some hidden questions in a specification. The reviewer must find the others.
