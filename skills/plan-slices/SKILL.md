---
name: plan-slices
description: "Use when the person says 'plan this', 'break this down' or 'in what order', wants to plan a feature or a milestone, or when agreed work is too large for one change."
---

# Plan slices

You own a plan that another agent can execute without the original conversation. A slice is one capability that works from end to end and that you can verify alone. A plan does not authorize implementation.

## Questions first

1. Find the goal, the acceptance criteria, the non-goals and the constraints. Do not invent a goal.
2. Read the code, the test setup and the work that is done. Do not plan done work again.
3. Find what must exist before the first slice, for example the repository, CI, an account or a key.
4. Ask the person each decision that changes the plan, with your recommendation, before you hand over the plan.

Each question ends as a fact that you found, a decision of the person, an assumption that is easy to reverse, or out of scope. When only the person can answer and no answer comes, stop. Report that the plan is blocked, and ask again.

When only an experiment can answer, make it the first slice. Give it one question, a time limit, and the next step for each possible result. Then discard its code.

## Slices

1. Start a new product or a large capability with a walking skeleton. It does one real thing through each boundary of the critical path.
2. Order the slices by risk, value and dependencies. Early, test the assumption that costs most to find wrong late.
3. Give each acceptance criterion to a slice, with the evidence that proves it at the boundary where it is observed.
4. For normal or high risk, the first slice fixes the acceptance evidence as the oracle.
5. Put missing setup or verification into the first slice that needs it. Remove what nobody asked for.
6. Mark the slices that can run in parallel without edits to the same files.

Detail only the next slice. Write each later slice as one line. After each slice, change the later ones only when the slice gave a new fact. Ask before a change of the approved scope.

These are not slices. Fix them:

- A layer or a framework that nothing uses yet.
- A slice too large to review as one change, or too small to prove anything.
- A slice whose production path ends at a stub or a mock.
- A late phase for tests, failure handling, security or accessibility. Each slice includes its own.

For a refactor, a migration or an upgrade, a slice is the smallest step that you can verify alone. The system works after it.

## Output

```markdown
# Plan: <name>
Issue: <reference or none>
## Goal
## Acceptance criteria
## Out of scope
## Decisions and assumptions
## Risks
## Slices
### 1. <what someone can do after it>
Depends on: none
Proves: <acceptance criteria>
Evidence first:
Work:
Verification: <the real path that proves it>
Needs OK: <action, or none>
Done when: <observable result>
### 2. <what someone can do after it>
Proves: <acceptance criteria>
```

The plan has no open question. Do not invent a commit, a test result or a decision. Put it where the task asks. Write it to an issue or a pull request only with an explicit OK. If the specification is not approved, say so.

A plan needs no review. For high risk, get one independent review, fix the findings, and ask the person to decide the ones that stay.
