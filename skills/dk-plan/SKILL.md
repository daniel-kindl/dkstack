---
name: dk-plan
description: "Use when you plan a feature, a bug fix, a refactor, a migration, an integration or a milestone before you implement it. Writes a plan with the goal, the acceptance criteria, cohesive increments that put tests first, scoped verification, risks and approval gates. A plan does not authorize implementation. Not needed for a small change that one tested increment covers. Triggers: plan this, break this down, implementation plan."
---

# Plan work

Turn a goal into a plan that another agent can do without the original conversation. A plan does not authorize implementation or the creation of issues.

## Steps

1. Find the goal, the acceptance criteria, the non-goals and the constraints. If a requirement that changes the plan is not clear, ask. Do not invent a goal.
2. Read the code, the test setup and the work that is done. Do not plan done work again.
3. Divide the work into small increments. Each increment has a result that you can verify alone. Write full details only where the facts support them.
4. For each increment, give its dependencies, the first tests, the verification and each step that needs an OK.
5. Order the increments by real dependencies. Mark the ones that can run in parallel without edits to the same files.
6. Map each acceptance criterion to the evidence that proves it, at the boundary where it is observed. Name the technique when an example test is not enough, for example a property or an end-to-end test. Name each missing verification capability as an increment. For normal or high risk, the first increment commits the acceptance evidence as the oracle. Remove each item that adds scope that nobody asked for.
7. After each increment, change the later items when a new fact needs it. Keep the approved scope. Ask before a change with large consequences.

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

Put the plan where the task asks. Write it to an issue or a pull request only with an explicit OK. Do not invent a commit, a test result or a decision. A check that did not run is not a pass. If the specification is not approved, say so. Obey the hard limits of the project.
