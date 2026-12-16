---
name: dk-plan
description: "Plans a feature, a fix, a refactor, a migration or a milestone before implementation: the goal, the acceptance criteria, small increments that each give a verifiable result, their order and dependencies, how each is proved, the risks and the steps that need an OK. A plan does not authorize implementation. Not needed for a change that one tested increment covers. Triggers: plan this, break this down, implementation plan."
---

# Plan work

You own a plan that another agent can execute without the original conversation. A plan does not authorize implementation or the creation of issues.

## Steps

1. Find the goal, the acceptance criteria, the non-goals and the constraints. If a requirement that changes the plan is not clear, ask. Do not invent a goal.
2. Read the code, the test setup and the work that is done. Do not plan done work again.
3. Cut the work into increments. Each one gives a result that you can verify alone, through the system from end to end where possible. Avoid layers that prove nothing until the last one is done.
4. Order the increments by real dependencies. Mark the ones that can run in parallel without edits to the same files.
5. Map each acceptance criterion to the evidence that proves it, at the boundary where it is observed. Name the technique when an example test is not enough.
6. For normal or high risk, the first increment fixes the acceptance evidence as the oracle.
7. Name each missing verification capability as an increment. Remove each item that adds scope that nobody asked for.

Write full details only where the facts support them. After each increment, update the later ones when a new fact needs it. Keep the approved scope, and ask before a change with large consequences.

## Format

```markdown
# Plan: <name>
Issue: <reference or none>
## Goal
## Acceptance criteria
## Out of scope
## Risks and open questions
## Increments
### 1. <short outcome>
Depends on: none
Evidence first:
Work:
Verification:
Needs OK: <action, or none>
Done when: <observable result>
```

Put the plan where the task asks. Write it to an issue or a pull request only with an explicit OK. If the specification is not approved, say so. Do not invent a commit, a test result or a decision.
