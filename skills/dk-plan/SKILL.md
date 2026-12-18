---
name: dk-plan
description: "Plans a feature, a fix, a refactor, a migration or a milestone before implementation: the goal, the acceptance criteria, thin vertical slices that each add a working, verifiable capability, their order by risk and dependencies, how each is proved, the risks and the steps that need an OK. A plan does not authorize implementation. Not needed for a change that one tested slice covers. Triggers: plan this, break this down, implementation plan."
---

# Plan work

You own a plan that another agent can execute without the original conversation. A plan does not authorize implementation or the creation of issues.

## Steps

1. Find the goal, the acceptance criteria, the non-goals and the constraints. Keep the full scope in view. If a requirement that changes the plan is not clear, ask. Do not invent a goal.
2. Read the code, the test setup and the work that is done. Do not plan done work again.
3. Cut the work into vertical slices. Each slice is one capability that works from end to end and that you can verify alone.
4. If work stopped after a slice, what new thing could a user, a caller, an operator or a developer do?
5. For a new product or a large capability, start with a walking skeleton. It does one real thing through each boundary of the critical path.
6. Order the slices by risk, value and dependencies. Early, test the assumption that costs most to find wrong late. An external integration often is one.
7. When uncertainty decides the design, start with a time-boxed experiment that answers one question. Then discard its code.
8. Mark the slices that can run in parallel without edits to the same files.
9. Map each acceptance criterion to the evidence that proves it, at the boundary where it is observed. Name the technique when an example test is not enough.
10. For normal or high risk, each slice starts with its acceptance evidence as the oracle. A later slice adds to the oracle and does not change it.
11. Name each missing verification capability as a slice or as part of one. Remove each item that adds scope that nobody asked for.

Detail only the next slice. Write each later slice as one line. After each slice, change the later ones only when the slice gave a new fact. Keep the approved scope, and ask before a change with large consequences.

These are not slices. Fix them:

- A layer that gives nothing usable alone, for example a schema that no feature uses yet. Put it into the first slice that needs it.
- A skeleton or first slice that builds for later slices: a framework, a generic abstraction or infrastructure that the first capability does not use.
- A slice too large to review as one change, or one too small to prove anything alone.
- A slice whose production path ends at a stub or a mock.
- A late phase for tests, failure handling, security or accessibility. Each slice meets the quality bar of its own scope.

For a refactor, a migration, an upgrade, hardening or an investigation, a slice is the smallest meaningful step that you can verify alone. The system works after it. Do not invent a user story or a UI change.

## Format

```markdown
# Plan: <name>
Issue: <reference or none>
## Goal
## Acceptance criteria
## Out of scope
## Risks and open questions
## Slices
### 1. <what someone can do after it>
Depends on: none
Evidence first:
Work:
Verification: <the real path that proves it>
Needs OK: <action, or none>
Done when: <observable result>
### 2. <what someone can do after it>
<One line until it is next.>
```

Put the plan where the task asks. Write it to an issue or a pull request only with an explicit OK. If the specification is not approved, say so. Do not invent a commit, a test result or a decision.
